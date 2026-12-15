import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from aviyans_content.drafting import RateLimiter, UsageLedger, check_draft, draft_questions  # noqa: E402
from aviyans_content.models import DraftChoiceQuestion, Question, QuestionBank  # noqa: E402

BANKS = Path(__file__).resolve().parents[2] / "src" / "content" / "banks"


@pytest.mark.parametrize("path", sorted(BANKS.glob("*.json")), ids=lambda p: p.name)
def test_banks_match_schema(path):
    bank = QuestionBank.model_validate(json.loads(path.read_text()))
    assert bank.questions


def test_schema_rejects_bad_answer_key():
    q = json.loads((BANKS / "science-grade-3.json").read_text())["questions"][1]
    q["answer"] = {"kind": "option", "optionId": "z"}
    with pytest.raises(Exception):
        Question.model_validate(q)


GOOD = {"questions": [
    {"prompt": "What is 6 + 7?", "options": ["13", "12", "14"], "correct_index": 0, "explanation": "6 + 7 = 13 because 6 + 4 = 10 and 3 more is 13.", "hint": "Make a ten.", "difficulty": 1},
    {"prompt": "What is 9 + 5?", "options": ["13", "14", "15"], "correct_index": 0, "explanation": "This key is wrong on purpose for testing.", "hint": "Make a ten.", "difficulty": 1},
    {"prompt": "Which animal hops and croaks?", "options": ["frog", "cat", "fish"], "correct_index": 0, "explanation": "Frogs hop and croak near ponds.", "hint": "It lives near ponds.", "difficulty": 1},
]}


def fake_complete(calls):
    def complete(system, user):
        calls.append(user)
        return json.dumps(GOOD), 500, 300
    return complete


def test_drafting_validates_checks_caches_and_tracks_cost(tmp_path):
    calls = []
    ledger = UsageLedger()
    limiter = RateLimiter(min_interval_s=0)
    kwargs = dict(subject="math", grade=1, skill="g1.add", skill_name="Addition within 20", objective="Add within 20.", standards=["CCSS.MATH.1.OA.C.6"], complete=fake_complete(calls), cache_dir=tmp_path, limiter=limiter, ledger=ledger)
    r = draft_questions(**kwargs)
    assert len(r.accepted) == 2 and len(r.rejected) == 1
    assert "arithmetic key is wrong" in r.rejected[0][1][0]
    assert all(q["status"] == "draft" for q in r.accepted)  # never auto-approved
    for q in r.accepted:
        Question.model_validate(q)
    assert ledger.calls == 1 and ledger.cost_usd > 0
    r2 = draft_questions(**kwargs)
    assert r2.used_cache and len(calls) == 1 and ledger.cache_hits == 1


def test_graceful_fallback_without_a_model(tmp_path):
    r = draft_questions(subject="math", grade=1, skill="g1.add", skill_name="Add", objective="Add.", standards=["x"], complete=None, cache_dir=tmp_path)
    assert r.accepted == [] and r.rejected == []


def test_invalid_structured_output_is_rejected(tmp_path):
    r = draft_questions(subject="math", grade=1, skill="g1.add", skill_name="Add", objective="Add.", standards=["x"], complete=lambda s, u: ("not json", 1, 1), cache_dir=tmp_path, limiter=RateLimiter(min_interval_s=0))
    assert r.accepted == [] and "structured output invalid" in r.rejected[0][1][0]


def test_safety_and_age_checks():
    unsafe = DraftChoiceQuestion(prompt="How many cigarettes are in the box?", options=["1", "2", "3"], correct_index=0, explanation="Counting things in a box.", hint="Count.", difficulty=1)
    assert any("safety" in p for p in check_draft(unsafe, 3))
    wordy = DraftChoiceQuestion(prompt=" ".join(["word"] * 30), options=["a", "b", "c"], correct_index=0, explanation="A long prompt for testing.", hint="Read it.", difficulty=1)
    assert any("age level" in p for p in check_draft(wordy, 1))


def test_rate_limiter_waits():
    slept = []
    t = [100.0]
    rl = RateLimiter(min_interval_s=1.0, sleep=lambda s: slept.append(s), clock=lambda: t[0])
    rl.wait()
    rl.wait()
    assert slept and slept[-1] == pytest.approx(1.0)
