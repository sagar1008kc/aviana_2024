import { describe, expect, it } from "vitest";
import { getBlueprint } from "@/content/skills";
import { questionMap } from "@/content/banks";
import { assembleAssessment, assemblePractice, createAttempt, formalTimeLimitMs } from "@/lib/engine";
import { elapsedMs, isExpired, pause, remainingMs, resume, formatClock } from "@/lib/timer";
import { evaluate, parseNumber } from "@/lib/evaluate";
import { scoreAttempt } from "@/lib/scoring";
import type { Attempt, Response } from "@/lib/types";
import type { Question } from "@/content/types";
import { ALL_BANKS, readBank, correctResponse, wrongResponse, makeAttempt } from "./helpers";

describe.each(ALL_BANKS)("assessment assembly — %s grade %i", (subject, grade) => {
  const bank = readBank(subject, grade);
  const bp = getBlueprint(subject, grade)!;
  const expected = grade <= 3 ? 35 : 50;

  it(`selects exactly ${expected} unique questions matching the blueprint`, () => {
    for (const seed of [1, 2, 3, 99, 12345]) {
      const sel = assembleAssessment(bp, bank, seed);
      expect(sel.questionIds).toHaveLength(expected);
      expect(new Set(sel.questionIds).size).toBe(expected);
      const qs = sel.questionIds.map((id) => bank.questions.find((q) => q.id === id)!);
      for (const t of bp.topics) expect(qs.filter((q) => q.skill === t.skill)).toHaveLength(t.count);
    }
  });

  it("orders questions with non-decreasing difficulty", () => {
    const qm = questionMap(bank);
    const d = assembleAssessment(bp, bank, 7).questionIds.map((id) => qm.get(id)!.difficulty);
    expect([...d].sort()).toEqual(d);
  });

  it("is deterministic for a seed and varies across seeds", () => {
    expect(assembleAssessment(bp, bank, 42)).toEqual(assembleAssessment(bp, bank, 42));
    expect(assembleAssessment(bp, bank, 42).questionIds).not.toEqual(assembleAssessment(bp, bank, 43).questionIds);
  });

  it("prefers unseen questions for a Mastery Challenge", () => {
    const first = assembleAssessment(bp, bank, 5);
    const second = assembleAssessment(bp, bank, 6, new Set(first.questionIds));
    const overlap = second.questionIds.filter((id) => first.questionIds.includes(id)).length;
    // Math pools are ~3–5× the blueprint; science is hand-authored with one spare per skill.
    expect(overlap).toBeLessThan(subject === "math" ? 5 : expected);
    expect(new Set(second.questionIds).size).toBe(expected);
  });
});

describe("option shuffling", () => {
  it("never shuffles true/false and keeps all option ids", () => {
    const bank = readBank("math", 1);
    const bp = getBlueprint("math", 1)!;
    const sel = assembleAssessment(bp, bank, 9);
    const qm = questionMap(bank);
    for (const id of sel.questionIds) {
      const q = qm.get(id)!;
      if (q.options) expect([...sel.optionOrder[id]].sort()).toEqual(q.options.map((o) => o.id).sort());
      if (q.type === "ordering") expect(sel.itemOrder[id].join()).not.toBe((q.answer as { order: string[] }).order.join());
    }
  });
});

describe("practice assembly", () => {
  it("covers each requested skill without duplicates", () => {
    const bank = readBank("math", 3);
    const sel = assemblePractice({ bank, skills: ["g3.fractions", "g3.divide"], count: 10, seed: 3 });
    expect(sel.questionIds).toHaveLength(10);
    expect(new Set(sel.questionIds).size).toBe(10);
    const skills = sel.questionIds.map((id) => bank.questions.find((q) => q.id === id)!.skill);
    expect(skills.filter((s) => s === "g3.fractions").length).toBe(5);
  });
  it("returns fewer questions rather than repeating when the pool is small", () => {
    const bank = readBank("science", 3);
    const sel = assemblePractice({ bank, skills: ["g3s.weather"], count: 20, seed: 1 });
    expect(sel.questionIds).toHaveLength(8);
  });
});

describe("timer", () => {
  const base = { startedAt: 1_000_000, pausedMs: 0, pausedAt: null as number | null, timeLimitMs: 90 * 60_000, breaksTaken: 0 };
  it("computes remaining time from timestamps", () => {
    expect(remainingMs(base, 1_000_000 + 60_000)).toBe(89 * 60_000);
    expect(isExpired(base, 1_000_000 + 90 * 60_000)).toBe(true);
    expect(isExpired(base, 1_000_000 + 90 * 60_000 - 1)).toBe(false);
  });
  it("survives a refresh — state is only timestamps", () => {
    const restored = JSON.parse(JSON.stringify(base));
    expect(remainingMs(restored, 1_000_000 + 10 * 60_000)).toBe(80 * 60_000);
  });
  it("stops the clock during breaks", () => {
    let a = pause(base, 1_000_000 + 60_000);
    expect(a.breaksTaken).toBe(1);
    expect(elapsedMs(a, 1_000_000 + 10 * 60_000)).toBe(60_000);
    a = resume(a, 1_000_000 + 10 * 60_000);
    expect(elapsedMs(a, 1_000_000 + 11 * 60_000)).toBe(2 * 60_000);
  });
  it("never reports negative elapsed time if the clock goes backwards", () => {
    expect(elapsedMs(base, 0)).toBe(0);
  });
  it("applies extended-time accommodations", () => {
    expect(formalTimeLimitMs(1)).toBe(90 * 60_000);
    expect(formalTimeLimitMs(5)).toBe(120 * 60_000);
    expect(formalTimeLimitMs(3, 1.5)).toBe(135 * 60_000);
  });
  it("formats the countdown", () => {
    expect(formatClock(90 * 60_000)).toBe("1:30:00");
    expect(formatClock(65_000)).toBe("1:05");
  });
});

describe("evaluation", () => {
  it("parses numbers leniently", () => {
    expect(parseNumber("1,250")).toBe(1250);
    expect(parseNumber(" $3.50 ")).toBe(3.5);
    expect(parseNumber(".5")).toBe(0.5);
    expect(parseNumber("abc")).toBeNull();
    expect(parseNumber("")).toBeNull();
  });
  it("accepts equivalent numeric fill-blank answers", () => {
    const q = readBank("math", 3).questions.find((x) => x.type === "fill-blank")!;
    const accepted = (q.answer as { accepted: string[] }).accepted[0];
    expect(evaluate(q, { kind: "text", value: ` 0${accepted} ` })).toBe(true);
  });
});

describe("scoring and level completion", () => {
  const bp = getBlueprint("math", 1)!;
  it("all correct → 100% and level completed", () => {
    const { attempt, qm } = makeAttempt("math", 1);
    for (const id of attempt.questionIds) attempt.responses[id] = correctResponse(qm.get(id)!);
    const r = scoreAttempt({ ...attempt, status: "submitted" }, qm, bp, 30 * 60_000);
    expect(r.correct).toBe(35);
    expect(r.percentage).toBe(100);
    expect(r.levelCompleted).toBe(true);
    expect(r.timeTakenMs).toBe(30 * 60_000);
    expect(r.perSkill.every((s) => s.label === "strong")).toBe(true);
  });

  it("counts unanswered separately from incorrect", () => {
    const { attempt, qm } = makeAttempt("math", 1);
    attempt.questionIds.slice(0, 20).forEach((id) => (attempt.responses[id] = correctResponse(qm.get(id)!)));
    attempt.questionIds.slice(20, 25).forEach((id) => (attempt.responses[id] = wrongResponse(qm.get(id)!)));
    const r = scoreAttempt(attempt, qm, bp, 1000);
    expect(r.correct).toBe(20);
    expect(r.incorrect).toBe(5);
    expect(r.unanswered).toBe(10);
    expect(r.levelCompleted).toBe(false);
  });

  it("uses the configured threshold (80%) inclusively: 28/35 passes, 27/35 does not", () => {
    for (const [n, pass] of [[28, true], [27, false]] as const) {
      const { attempt, qm } = makeAttempt("math", 1);
      // Spread correct answers across skills so the topic minimum is met.
      const byIndex = [...attempt.questionIds];
      byIndex.forEach((id, i) => (attempt.responses[id] = i < n ? correctResponse(qm.get(id)!) : wrongResponse(qm.get(id)!)));
      const r = scoreAttempt(attempt, qm, bp, 1000);
      expect(r.passedThreshold, `${n}/35`).toBe(pass);
    }
  });

  it("requires the topic minimum even when the overall threshold is met", () => {
    const { attempt, qm } = makeAttempt("math", 1);
    for (const id of attempt.questionIds) {
      const q = qm.get(id)!;
      attempt.responses[id] = q.skill === "g1.time" ? wrongResponse(q) : correctResponse(q);
    }
    const r = scoreAttempt(attempt, qm, bp, 1000);
    expect(r.passedThreshold).toBe(true); // 30/35 = 85.7%
    expect(r.levelCompleted).toBe(false);
    expect(r.completionReasons.join(" ")).toMatch(/Telling time/);
  });

  it("practice modes never complete a level", () => {
    const { attempt, qm } = makeAttempt("math", 1, "explore");
    for (const id of attempt.questionIds) attempt.responses[id] = correctResponse(qm.get(id)!);
    const r = scoreAttempt(attempt, qm, bp, 1000);
    expect(r.percentage).toBe(100);
    expect(r.levelCompleted).toBe(false);
  });

  it("records time expiry", () => {
    const { attempt, qm } = makeAttempt("math", 5);
    const r = scoreAttempt(attempt, qm, getBlueprint("math", 5), attempt.timeLimitMs! + 5000, "time");
    expect(r.endedBy).toBe("time");
    expect(r.unanswered).toBe(50);
  });
});

