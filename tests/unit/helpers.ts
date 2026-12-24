import fs from "node:fs";
import path from "node:path";
import type { Question, QuestionBank } from "@/content/types";
import type { Attempt, Response } from "@/lib/types";
import { getBlueprint } from "@/content/skills";
import { questionMap } from "@/content/banks";
import { assembleAssessment, createAttempt, formalTimeLimitMs } from "@/lib/engine";

export function readBank(subject: string, grade: number): QuestionBank {
  const file = path.resolve(__dirname, `../../src/content/banks/${subject}-grade-${grade}.json`);
  return JSON.parse(fs.readFileSync(file, "utf8"));
}
export const ALL_BANKS = [["math", 1], ["math", 2], ["math", 3], ["math", 4], ["math", 5], ["ela", 1], ["ela", 2], ["ela", 3], ["science", 1], ["science", 2], ["science", 3], ["science", 4]] as const;

export function correctResponse(q: Question): Response {
  const a = q.answer;
  switch (a.kind) {
    case "option": return { kind: "option", optionId: a.optionId };
    case "options": return { kind: "options", optionIds: a.optionIds };
    case "boolean": return { kind: "boolean", value: a.value };
    case "text": return { kind: "text", value: a.accepted[0] };
    case "number": return { kind: "number", value: String(a.value) };
    case "ordering": return { kind: "ordering", order: a.order };
    case "matching": return { kind: "matching", pairs: Object.fromEntries(a.pairs.map((p) => [p.left, p.right])) };
  }
}
export function wrongResponse(q: Question): Response {
  if (q.type === "true-false" && q.answer.kind === "boolean") return { kind: "boolean", value: !q.answer.value };
  if (q.answer.kind === "option") return { kind: "option", optionId: q.options!.find((o) => o.id !== (q.answer as { optionId: string }).optionId)!.id };
  if (q.answer.kind === "ordering") return { kind: "ordering", order: [...q.answer.order].reverse() };
  if (q.answer.kind === "options") return { kind: "options", optionIds: [] .concat(q.options!.filter((o) => !(q.answer as { optionIds: string[] }).optionIds.includes(o.id)).map((o) => o.id) as never) };
  return { kind: "text", value: "999999" };
}

export function makeAttempt(subject: string, grade: number, mode: "challenge" | "explore" = "challenge", seed = 11): { attempt: Attempt; qm: Map<string, Question> } {
  const bank = readBank(subject, grade);
  const bp = getBlueprint(subject, grade)!;
  const sel = assembleAssessment(bp, bank, seed);
  const attempt = createAttempt({ mode, bank, selection: sel, seed, blueprintId: bp.id, timeLimitMs: formalTimeLimitMs(grade), now: 0 });
  return { attempt, qm: questionMap(bank) };
}

