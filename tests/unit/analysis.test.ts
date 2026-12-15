import { describe, expect, it } from "vitest";
import { collectEvidence, masteryFor, recommendationsFor, type Evidence } from "@/lib/analysis";
import { certificateFor, completionStatus, retakeDecision } from "@/lib/progression";
import { scoreAttempt, encouragement } from "@/lib/scoring";
import { getBlueprint } from "@/content/skills";
import { correctResponse, makeAttempt, wrongResponse } from "./helpers";

const ev = (skill: string, correct: boolean, attemptId: string, difficulty = 2, at = 0): Evidence => ({ skill, correct, attemptId, difficulty, at });

describe("mastery rules", () => {
  it("never marks a skill mastered from one lucky answer", () => {
    const m = masteryFor("g1.add", [ev("g1.add", true, "a1")]);
    expect(m.status).toBe("almost-mastered");
    expect(m.reason).toMatch(/more answers/);
  });
  it("needs evidence from at least two sessions", () => {
    const one = Array.from({ length: 8 }, () => ev("g1.add", true, "a1"));
    expect(masteryFor("g1.add", one).status).toBe("almost-mastered");
    const two = [...one, ev("g1.add", true, "a2")];
    expect(masteryFor("g1.add", two).status).toBe("mastered");
  });
  it("needs a correct answer on a non-easy question", () => {
    const easy = [...Array.from({ length: 4 }, () => ev("g1.add", true, "a1", 1)), ...Array.from({ length: 4 }, () => ev("g1.add", true, "a2", 1))];
    expect(masteryFor("g1.add", easy).status).toBe("almost-mastered");
  });
  it("classifies low accuracy as needing practice, with an explanation", () => {
    const e = [ev("g1.sub", false, "a1"), ev("g1.sub", false, "a1"), ev("g1.sub", true, "a1"), ev("g1.sub", false, "a2")];
    const m = masteryFor("g1.sub", e);
    expect(m.status).toBe("needs-practice");
    expect(m.reason).toContain("1 of 4");
  });
  it("only looks at recent evidence so improvement is recognised", () => {
    const old = Array.from({ length: 10 }, (_, i) => ev("g1.sub", false, "old", 2, i));
    const recent = Array.from({ length: 15 }, (_, i) => ev("g1.sub", true, i < 8 ? "r1" : "r2", 2, 100 + i));
    expect(masteryFor("g1.sub", [...old, ...recent]).status).toBe("mastered");
  });
});

describe("evidence collection", () => {
  it("ignores explore mode and unchecked practice answers", () => {
    const { attempt, qm } = makeAttempt("math", 1, "explore");
    attempt.status = "submitted";
    for (const id of attempt.questionIds) attempt.responses[id] = correctResponse(qm.get(id)!);
    expect(collectEvidence([attempt], (id) => qm.get(id))).toHaveLength(0);
    const practice = { ...attempt, id: "p", mode: "practice" as const, checked: { [attempt.questionIds[0]]: true } };
    expect(collectEvidence([practice], (id) => qm.get(id))).toHaveLength(1);
  });
});

describe("recommendations", () => {
  it("builds a learn → practice → check plan for weak skills and suggests a Mastery Challenge", () => {
    const { attempt, qm } = makeAttempt("math", 3);
    for (const id of attempt.questionIds) {
      const q = qm.get(id)!;
      attempt.responses[id] = q.skill === "g3.fractions" ? wrongResponse(q) : correctResponse(q);
    }
    const result = scoreAttempt(attempt, qm, getBlueprint("math", 3), 1000);
    const { plan, next } = recommendationsFor(attempt, result);
    expect(plan[0].skill).toBe("g3.fractions");
    expect(plan[0].steps.map((s) => s.kind)).toEqual(["lesson", "practice", "skill-check"]);
    expect(next.label).toBe("Mastery Challenge");
    expect(encouragement(result)).toMatch(/Great effort!.*understanding fractions/i);
  });
  it("suggests the next available level after completion when a bank exists", () => {
    const { attempt, qm } = makeAttempt("math", 1);
    for (const id of attempt.questionIds) attempt.responses[id] = correctResponse(qm.get(id)!);
    const result = scoreAttempt(attempt, qm, getBlueprint("math", 1), 1000);
    expect(recommendationsFor(attempt, result).next.href).toContain("grade=3");
  });
});

describe("progression & certificates", () => {
  const passed = () => {
    const { attempt, qm } = makeAttempt("math", 1);
    for (const id of attempt.questionIds) attempt.responses[id] = correctResponse(qm.get(id)!);
    attempt.status = "submitted";
    attempt.submittedAt = Date.UTC(2026, 11, 15);
    attempt.result = scoreAttempt(attempt, qm, getBlueprint("math", 1), 1000);
    return attempt;
  };

  it("issues a certificate only for a completed formal attempt, once per level", () => {
    const a = passed();
    const cert = certificateFor(a, "  Aviana ", [], Date.now());
    expect(cert).not.toBeNull();
    expect(cert!.displayName).toBe("Aviana");
    expect(cert!.scorePercent).toBe(100);
    expect(cert!.id).toMatch(/^AVY-MTH-L01-[A-Z2-9]{6}$/);
    expect(certificateFor(a, "Aviana", [cert!], Date.now())).toBeNull();
  });

  it("does not issue certificates for practice or failed attempts", () => {
    const a = passed();
    expect(certificateFor({ ...a, mode: "explore" }, "x", [], 0)).toBeNull();
    expect(certificateFor({ ...a, result: { ...a.result!, levelCompleted: false } }, "x", [], 0)).toBeNull();
    expect(certificateFor({ ...a, status: "in-progress" }, "x", [], 0)).toBeNull();
  });

  it("uses a friendly default name", () => {
    expect(certificateFor(passed(), "", [], 0)!.displayName).toBe("Quest Explorer");
  });

  it("tracks completion status", () => {
    expect(completionStatus([], "math", 1)).toBe("not-started");
    const a = passed();
    expect(completionStatus([a], "math", 1)).toBe("completed");
    expect(completionStatus([{ ...a, result: { ...a.result!, levelCompleted: false } }], "math", 1)).toBe("in-progress");
  });

  it("enforces the daily formal-attempt limit and switches to Mastery Challenge", () => {
    const now = new Date(2026, 11, 15, 12).getTime();
    expect(retakeDecision([], "math", 1, now)).toMatchObject({ allowed: true, mode: "challenge", remainingToday: 3 });
    const a = { ...passed(), startedAt: now - 1000 };
    expect(retakeDecision([a], "math", 1, now)).toMatchObject({ allowed: true, mode: "mastery", remainingToday: 2 });
    const three = [a, { ...a, id: "b" }, { ...a, id: "c" }];
    expect(retakeDecision(three, "math", 1, now).allowed).toBe(false);
    // Tomorrow the limit resets.
    expect(retakeDecision(three, "math", 1, now + 24 * 3600_000).allowed).toBe(true);
  });
});

describe("practice-mode skill labels", () => {
  it("ignore questions the learner skipped without checking", () => {
    const { attempt, qm } = makeAttempt("math", 3);
    const practice = { ...attempt, mode: "practice" as const };
    const [first, second] = practice.questionIds;
    practice.responses[first] = correctResponse(qm.get(first)!);
    practice.responses[second] = correctResponse(qm.get(second)!);
    practice.checked = { [first]: true, [second]: true };
    const r = scoreAttempt(practice, qm, getBlueprint("math", 3), 1000);
    expect(r.perSkill.reduce((n, s) => n + s.total, 0)).toBe(2);
    expect(r.unanswered).toBe(33);
  });
});

describe("small evidence", () => {
  it("doesn't label a skill 'needs practice' from one or two wrong answers", () => {
    expect(masteryFor("g1.add", [ev("g1.add", false, "a1")]).status).toBe("developing");
    expect(masteryFor("g1.add", [ev("g1.add", false, "a1"), ev("g1.add", false, "a1")]).status).toBe("developing");
  });
});
