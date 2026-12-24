import type { Question, QuestionBank, SubjectId } from "../types";

/**
 * Registry of question banks. Banks are code-split: each JSON file is only
 * downloaded when a learner opens that subject/grade. To add a bank, generate
 * or author the JSON, add a blueprint in skills.ts, and register it here.
 */
const loaders: Record<string, () => Promise<{ default: unknown }>> = {
  "math-1": () => import("./math-grade-1.json"),
  "math-2": () => import("./math-grade-2.json"),
  "math-3": () => import("./math-grade-3.json"),
  "math-4": () => import("./math-grade-4.json"),
  "math-5": () => import("./math-grade-5.json"),
  "ela-1": () => import("./ela-grade-1.json"),
  "ela-2": () => import("./ela-grade-2.json"),
  "ela-3": () => import("./ela-grade-3.json"),
  "science-1": () => import("./science-grade-1.json"),
  "science-2": () => import("./science-grade-2.json"),
  "science-3": () => import("./science-grade-3.json"),
  "science-4": () => import("./science-grade-4.json"),
};

export const bankKey = (subject: string, grade: number) => `${subject}-${grade}`;

export function hasBank(subject: string, grade: number): boolean {
  return bankKey(subject, grade) in loaders;
}

export function registeredBanks(): { subject: SubjectId; grade: number }[] {
  return Object.keys(loaders).map((k) => {
    const i = k.lastIndexOf("-");
    return { subject: k.slice(0, i) as SubjectId, grade: Number(k.slice(i + 1)) };
  });
}

const cache = new Map<string, QuestionBank>();

export async function loadBank(subject: string, grade: number): Promise<QuestionBank | undefined> {
  const key = bankKey(subject, grade);
  if (cache.has(key)) return cache.get(key);
  const loader = loaders[key];
  if (!loader) return undefined;
  const mod = await loader();
  const bank = mod.default as QuestionBank;
  cache.set(key, bank);
  return bank;
}

export function questionMap(bank: QuestionBank): Map<string, Question> {
  return new Map(bank.questions.map((q) => [q.id, q]));
}
