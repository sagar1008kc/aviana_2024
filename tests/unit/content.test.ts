import { describe, expect, it } from "vitest";
import { BLUEPRINTS, getBlueprint, SKILLS } from "@/content/skills";
import { LEVELS } from "@/content/catalog";
import { checkAvailability, validateBank } from "@/lib/content-validation";
import { evaluate } from "@/lib/evaluate";
import { LESSONS } from "@/content/lessons";
import { ALL_BANKS, readBank } from "./helpers";

describe("levels", () => {
  it("defines 12 levels with the specified question counts and time limits", () => {
    expect(LEVELS).toHaveLength(12);
    for (const l of LEVELS) {
      expect(l.level).toBe(l.grade);
      if (l.grade <= 3) { expect(l.questionCount).toBe(35); expect(l.timeLimitMinutes).toBe(90); }
      else { expect(l.questionCount).toBe(50); expect(l.timeLimitMinutes).toBe(120); }
    }
  });
});

describe("blueprints", () => {
  it("each blueprint totals exactly the level's question count", () => {
    for (const b of BLUEPRINTS) {
      const total = b.topics.reduce((s, t) => s + t.count, 0);
      expect(total, b.id).toBe(LEVELS[b.grade - 1].questionCount);
      for (const t of b.topics) {
        if (t.difficultyMix) expect(Object.values(t.difficultyMix).reduce((s, n) => s + (n ?? 0), 0), `${b.id}/${t.skill}`).toBe(t.count);
        expect(SKILLS.find((s) => s.id === t.skill), t.skill).toBeTruthy();
      }
    }
  });
});

describe.each(ALL_BANKS)("question bank %s grade %i", (subject, grade) => {
  const bank = readBank(subject, grade);
  it("passes structural validation", () => {
    expect(validateBank(bank)).toEqual([]);
  });
  it("has enough approved questions for its blueprint", () => {
    const a = checkAvailability(getBlueprint(subject, grade), bank);
    expect(a.shortfalls).toEqual([]);
    expect(a.available).toBe(true);
  });
  it("every question's own answer key evaluates as correct", () => {
    for (const q of bank.questions) {
      const a = q.answer;
      const r =
        a.kind === "option" ? { kind: "option" as const, optionId: a.optionId } :
        a.kind === "options" ? { kind: "options" as const, optionIds: a.optionIds } :
        a.kind === "boolean" ? { kind: "boolean" as const, value: a.value } :
        a.kind === "text" ? { kind: "text" as const, value: a.accepted[0] } :
        a.kind === "number" ? { kind: "number" as const, value: String(a.value) } :
        a.kind === "ordering" ? { kind: "ordering" as const, order: a.order } :
        { kind: "matching" as const, pairs: Object.fromEntries(a.pairs.map((p) => [p.left, p.right])) };
      expect(evaluate(q, r), q.id).toBe(true);
    }
  });
  it("has a lesson for every skill in the bank", () => {
    for (const skill of new Set(bank.questions.map((q) => q.skill))) {
      expect(LESSONS[skill], skill).toBeTruthy();
    }
  });
});

describe("availability gate", () => {
  it("reports a missing bank as unavailable instead of padding", () => {
    expect(checkAvailability(getBlueprint("math", 1), undefined).available).toBe(false);
    expect(checkAvailability(undefined, undefined).available).toBe(false);
  });
  it("blocks a bank that is short of approved questions", () => {
    const bank = readBank("science", 3);
    const thin = { ...bank, questions: bank.questions.map((q, i) => (i < 5 ? { ...q, status: "draft" as const } : q)) };
    const a = checkAvailability(getBlueprint("science", 3), thin);
    expect(a.available).toBe(false);
    expect(a.shortfalls.length).toBeGreaterThan(0);
  });
});
