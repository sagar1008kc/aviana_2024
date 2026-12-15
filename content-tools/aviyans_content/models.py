"""Pydantic schemas mirroring src/content/types.ts.

These are the contract for any content entering Aviyans question banks —
hand-authored, template-generated, or AI-drafted. Formal assessments only ever
use questions whose status is "approved"; anything produced by the AI drafting
pipeline is written as status="draft" and must be reviewed by a person.
"""
from __future__ import annotations

from typing import Annotated, Literal, Optional, Union

from pydantic import BaseModel, ConfigDict, Field, model_validator

SubjectId = Literal[
    "math", "ela", "science", "social-studies", "computer-science",
    "digital-literacy", "financial-literacy", "geography", "history", "critical-thinking",
]
QuestionType = Literal["multiple-choice", "multiple-select", "true-false", "fill-blank", "numeric", "matching", "ordering"]
QuestionStyle = Literal[
    "standard", "word-problem", "reading-comprehension", "diagram", "image",
    "interactive-math", "logic-puzzle", "scenario", "code-sequencing",
]
Status = Literal["draft", "in-review", "approved", "retired"]


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Option(Strict):
    id: str = Field(min_length=1, max_length=4)
    text: str = Field(min_length=1, max_length=300)


class MatchPair(Strict):
    left: str
    right: str


class OptionAnswer(Strict):
    kind: Literal["option"]
    optionId: str


class OptionsAnswer(Strict):
    kind: Literal["options"]
    optionIds: list[str] = Field(min_length=1)


class BooleanAnswer(Strict):
    kind: Literal["boolean"]
    value: bool


class TextAnswer(Strict):
    kind: Literal["text"]
    accepted: list[str] = Field(min_length=1)


class NumberAnswer(Strict):
    kind: Literal["number"]
    value: float
    tolerance: Optional[float] = None


class MatchingAnswer(Strict):
    kind: Literal["matching"]
    pairs: list[MatchPair] = Field(min_length=2)


class OrderingAnswer(Strict):
    kind: Literal["ordering"]
    order: list[str] = Field(min_length=2)


Answer = Annotated[
    Union[OptionAnswer, OptionsAnswer, BooleanAnswer, TextAnswer, NumberAnswer, MatchingAnswer, OrderingAnswer],
    Field(discriminator="kind"),
]

_ANSWER_FOR_TYPE = {
    "multiple-choice": "option", "multiple-select": "options", "true-false": "boolean",
    "fill-blank": "text", "numeric": "number", "matching": "matching", "ordering": "ordering",
}


class Question(Strict):
    model_config = ConfigDict(extra="allow")  # media/passage/unit are validated in the TS app

    id: str
    subject: SubjectId
    grade: int = Field(ge=1, le=12)
    topic: str
    objective: str
    skill: str
    difficulty: Literal[1, 2, 3]
    type: QuestionType
    style: QuestionStyle = "standard"
    prompt: str = Field(min_length=3, max_length=600)
    options: Optional[list[Option]] = None
    items: Optional[list[str]] = None
    answer: Answer
    explanation: str = Field(min_length=3)
    hint: str = Field(min_length=3)
    estimatedSeconds: int = Field(gt=0, le=900)
    standards: list[str] = Field(min_length=1)
    version: str
    status: Status

    @model_validator(mode="after")
    def _answer_matches(self) -> "Question":
        if self.answer.kind != _ANSWER_FOR_TYPE[self.type]:
            raise ValueError(f"{self.type} questions need a '{_ANSWER_FOR_TYPE[self.type]}' answer")
        ids = [o.id for o in self.options or []]
        if self.type in ("multiple-choice", "multiple-select"):
            if len(ids) < 2 or len(set(ids)) != len(ids):
                raise ValueError("choice questions need 2+ uniquely-identified options")
            texts = [o.text.strip().lower() for o in self.options or []]
            if len(set(texts)) != len(texts):
                raise ValueError("duplicate option text")
        if isinstance(self.answer, OptionAnswer) and self.answer.optionId not in ids:
            raise ValueError("answer option is not one of the options")
        if isinstance(self.answer, OptionsAnswer) and not set(self.answer.optionIds) <= set(ids):
            raise ValueError("answer options are not all in the options")
        if isinstance(self.answer, OrderingAnswer) and sorted(self.items or []) != sorted(self.answer.order):
            raise ValueError("ordering items must match the answer order")
        return self


class QuestionBank(Strict):
    subject: SubjectId
    grade: int = Field(ge=1, le=12)
    version: str
    generatedAt: str
    review: dict
    questions: list[Question]

    @model_validator(mode="after")
    def _unique(self) -> "QuestionBank":
        ids = [q.id for q in self.questions]
        if len(set(ids)) != len(ids):
            raise ValueError("duplicate question ids in bank")
        for q in self.questions:
            if q.subject != self.subject or q.grade != self.grade:
                raise ValueError(f"{q.id} does not belong to this bank")
        return self


# ── Structured output for AI drafting ─────────────────────────────────────
class DraftChoiceQuestion(Strict):
    """What the model is asked to return: a single multiple-choice question."""

    prompt: str = Field(min_length=5, max_length=400)
    options: list[str] = Field(min_length=3, max_length=4)
    correct_index: int = Field(ge=0, le=3)
    explanation: str = Field(min_length=10, max_length=500)
    hint: str = Field(min_length=5, max_length=200)
    difficulty: Literal[1, 2, 3]

    @model_validator(mode="after")
    def _valid(self) -> "DraftChoiceQuestion":
        if self.correct_index >= len(self.options):
            raise ValueError("correct_index out of range")
        if len({o.strip().lower() for o in self.options}) != len(self.options):
            raise ValueError("duplicate options")
        return self


class DraftBatch(Strict):
    questions: list[DraftChoiceQuestion] = Field(min_length=1, max_length=20)
