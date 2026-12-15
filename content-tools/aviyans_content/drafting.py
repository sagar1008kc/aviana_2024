"""Offline, review-gated AI drafting of question *drafts*.

Children never talk to an AI and no AI runs while they learn. This module is an
authoring aid only: it asks a model for candidate questions, validates them
with Pydantic, applies safety / age-level / answer checks, and writes the
survivors as status="draft" for a human reviewer. Formal assessments only use
"approved" questions, so nothing here can reach a child without review.

Features: structured output, prompt versioning, on-disk caching, a simple rate
limit, cost tracking and graceful fallback (no API key → nothing happens).
"""
from __future__ import annotations

import hashlib
import json
import os
import re
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Callable, Optional

from pydantic import ValidationError

from .models import DraftBatch, DraftChoiceQuestion

PROMPT_VERSION = "draft-mcq@2026-12-15.1"

SYSTEM_PROMPT = (
    "You write accurate, kind, age-appropriate multiple-choice practice questions for American "
    "school children. Use plain language suited to the grade. Exactly one option must be correct. "
    "Never include personal data, violence, brands, or unsafe activities. Return JSON only."
)

# Words that should never appear in children's practice content.
BLOCKLIST = re.compile(r"\b(kill\w*|blood\w*|guns?|weapons?|drugs?|alcohol|beers?|wines?|cigarettes?|vap(?:e|es|ing)|gambl\w*|sexy|hate|stupid|dumb)\b", re.I)

# Rough reading-level guard: longest prompt (words) allowed per grade band.
MAX_PROMPT_WORDS = {1: 18, 2: 22, 3: 28, 4: 34, 5: 40}

# USD per 1K tokens — configure for the model you use.
DEFAULT_PRICES = {"input": 0.00015, "output": 0.0006}


@dataclass
class UsageLedger:
    input_tokens: int = 0
    output_tokens: int = 0
    calls: int = 0
    cache_hits: int = 0
    prices: dict = field(default_factory=lambda: dict(DEFAULT_PRICES))

    @property
    def cost_usd(self) -> float:
        return round(self.input_tokens / 1000 * self.prices["input"] + self.output_tokens / 1000 * self.prices["output"], 6)


@dataclass
class RateLimiter:
    min_interval_s: float = 1.0
    _last: float = 0.0
    sleep: Callable[[float], None] = time.sleep
    clock: Callable[[], float] = time.monotonic

    def wait(self) -> None:
        delta = self.clock() - self._last
        if delta < self.min_interval_s:
            self.sleep(self.min_interval_s - delta)
        self._last = self.clock()


# A completion function returns (json_text, input_tokens, output_tokens).
CompletionFn = Callable[[str, str], tuple[str, int, int]]


def openai_completion(model: str = "gpt-4o-mini") -> Optional[CompletionFn]:
    """Return a completion fn using the OpenAI SDK, or None if unavailable (graceful fallback)."""
    if not os.environ.get("OPENAI_API_KEY"):
        return None
    try:
        from openai import OpenAI  # type: ignore
    except ImportError:
        return None
    client = OpenAI()

    def complete(system: str, user: str) -> tuple[str, int, int]:
        resp = client.chat.completions.create(
            model=model,
            messages=[{"role": "system", "content": system}, {"role": "user", "content": user}],
            response_format={"type": "json_object"},
            temperature=0.4,
        )
        u = resp.usage
        return resp.choices[0].message.content or "{}", u.prompt_tokens if u else 0, u.completion_tokens if u else 0

    return complete


def build_user_prompt(grade: int, subject: str, skill_name: str, objective: str, count: int) -> str:
    return (
        f"Grade {grade} {subject}. Skill: {skill_name}. Learning objective: {objective}.\n"
        f"Write {count} multiple-choice questions with 3-4 options each, mixed difficulty 1-3.\n"
        'Respond as {"questions":[{"prompt":str,"options":[str],"correct_index":int,'
        '"explanation":str,"hint":str,"difficulty":1|2|3}]}'
    )


def check_draft(q: DraftChoiceQuestion, grade: int) -> list[str]:
    """Safety, age-level and answer-key checks. Returns a list of problems."""
    problems: list[str] = []
    text = " ".join([q.prompt, q.explanation, q.hint, *q.options])
    if BLOCKLIST.search(text):
        problems.append("content safety: blocked word")
    limit = MAX_PROMPT_WORDS.get(grade, 60)
    if len(q.prompt.split()) > limit:
        problems.append(f"age level: prompt longer than {limit} words for grade {grade}")
    if re.search(r"\b(all|none) of the above\b", text, re.I):
        problems.append("style: avoid 'all/none of the above'")
    # Arithmetic answer check: if the prompt is a bare a op b, verify the key.
    m = re.fullmatch(r"\s*(?:what is\s+)?(\d+)\s*([+\-×x*÷/])\s*(\d+)\s*\??\s*=?\s*\??\s*", q.prompt, re.I)
    if m:
        a, op, b = int(m.group(1)), m.group(2), int(m.group(3))
        expected = {"+": a + b, "-": a - b, "×": a * b, "x": a * b, "*": a * b, "÷": a / b if b else None, "/": a / b if b else None}[op]
        try:
            if expected is None or float(q.options[q.correct_index].replace(",", "")) != float(expected):
                problems.append("answer validation: arithmetic key is wrong")
        except ValueError:
            problems.append("answer validation: non-numeric key for arithmetic prompt")
    return problems


@dataclass
class DraftResult:
    accepted: list[dict]
    rejected: list[tuple[dict, list[str]]]
    ledger: UsageLedger
    used_cache: bool


def draft_questions(
    *, subject: str, grade: int, skill: str, skill_name: str, objective: str, standards: list[str],
    count: int = 5, complete: Optional[CompletionFn] = None, cache_dir: Path = Path(".cache"),
    limiter: Optional[RateLimiter] = None, ledger: Optional[UsageLedger] = None,
) -> DraftResult:
    ledger = ledger or UsageLedger()
    user = build_user_prompt(grade, subject, skill_name, objective, count)
    key = hashlib.sha256(f"{PROMPT_VERSION}\n{SYSTEM_PROMPT}\n{user}".encode()).hexdigest()[:24]
    cache_file = cache_dir / f"{key}.json"
    used_cache = False

    if cache_file.exists():
        raw = cache_file.read_text()
        used_cache = True
        ledger.cache_hits += 1
    else:
        if complete is None:
            # Graceful fallback: no model configured → no drafts, no errors.
            return DraftResult([], [], ledger, False)
        (limiter or RateLimiter()).wait()
        raw, tin, tout = complete(SYSTEM_PROMPT, user)
        ledger.calls += 1
        ledger.input_tokens += tin
        ledger.output_tokens += tout
        cache_dir.mkdir(parents=True, exist_ok=True)
        cache_file.write_text(raw)

    try:
        batch = DraftBatch.model_validate(json.loads(raw))
    except (json.JSONDecodeError, ValidationError) as e:
        return DraftResult([], [({"raw": raw[:200]}, [f"structured output invalid: {e.__class__.__name__}"])], ledger, used_cache)

    accepted, rejected = [], []
    short = skill.split(".")[-1]
    for i, d in enumerate(batch.questions, start=1):
        option_ids = ["a", "b", "c", "d"][: len(d.options)]
        record = {
            "id": f"{subject}-g{grade}-{short}-draft-{key[:6]}-{i:02d}",
            "subject": subject, "grade": grade, "topic": skill_name, "objective": objective, "skill": skill,
            "difficulty": d.difficulty, "type": "multiple-choice", "style": "standard", "prompt": d.prompt,
            "options": [{"id": oid, "text": t} for oid, t in zip(option_ids, d.options)],
            "answer": {"kind": "option", "optionId": option_ids[d.correct_index]},
            "explanation": d.explanation, "hint": d.hint, "estimatedSeconds": 45 + 15 * d.difficulty,
            "standards": standards, "version": "0.0.0", "status": "draft",
            "provenance": {"promptVersion": PROMPT_VERSION, "cacheKey": key},
        }
        problems = check_draft(d, grade)
        (rejected.append((record, problems)) if problems else accepted.append(record))
    return DraftResult(accepted, rejected, ledger, used_cache)
