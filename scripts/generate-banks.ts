/**
 * Builds the versioned question banks in src/content/banks/*.json.
 *
 *   npm run content:generate
 *
 * Math banks are produced from templates with answers computed by code (so
 * the key is always arithmetically correct). Science is hand-authored. Every
 * bank is validated before it is written; generation fails loudly otherwise.
 */
import { writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import type { Question, QuestionBank, SubjectId } from "../src/content/types";
import { validateBank, checkAvailability } from "../src/lib/content-validation";
import { getBlueprint } from "../src/content/skills";
import { CONTENT_VERSION, mulberry32 } from "./lib/builders";
import { generateMathGrade1 } from "./generators/math-grade1";
import { generateMathGrade2 } from "./generators/math-grade2";
import { generateMathGrade3 } from "./generators/math-grade3";
import { generateMathGrade4 } from "./generators/math-grade4";
import { generateMathGrade5 } from "./generators/math-grade5";
import { authoredScienceGrade1 } from "./authored/science-grade1";
import { authoredScienceGrade2 } from "./authored/science-grade2";
import { authoredScienceGrade3 } from "./authored/science-grade3";
import { authoredScienceGrade4 } from "./authored/science-grade4";
import { authoredElaGrade1 } from "./authored/ela-grade1";
import { authoredElaGrade2 } from "./authored/ela-grade2";
import { authoredElaGrade3 } from "./authored/ela-grade3";

const OUT = path.resolve(__dirname, "../src/content/banks");
mkdirSync(OUT, { recursive: true });

const plans: { subject: SubjectId; grade: number; make: () => Question[]; method: string; notes: string }[] = [
  { subject: "math", grade: 1, make: () => generateMathGrade1(mulberry32(101)), method: "template-generated, answers computed and validated", notes: "Recommend educator review of wording before wide release." },
  { subject: "math", grade: 2, make: () => generateMathGrade2(mulberry32(202)), method: "template-generated, answers computed and validated", notes: "Recommend educator review of wording before wide release." },
  { subject: "math", grade: 3, make: () => generateMathGrade3(mulberry32(303)), method: "template-generated, answers computed and validated", notes: "Recommend educator review of wording before wide release." },
  { subject: "math", grade: 4, make: () => generateMathGrade4(mulberry32(404)), method: "template-generated, answers computed and validated", notes: "Recommend educator review of wording before wide release." },
  { subject: "math", grade: 5, make: () => generateMathGrade5(mulberry32(505)), method: "template-generated, answers computed and validated", notes: "Recommend educator review of wording before wide release." },
  { subject: "ela", grade: 1, make: authoredElaGrade1, method: "hand-authored, structurally validated", notes: "Recommend literacy-educator review before wide release." },
  { subject: "ela", grade: 2, make: authoredElaGrade2, method: "hand-authored, structurally validated", notes: "Recommend literacy-educator review before wide release." },
  { subject: "ela", grade: 3, make: authoredElaGrade3, method: "hand-authored, structurally validated", notes: "Recommend literacy-educator review before wide release." },
  { subject: "science", grade: 1, make: authoredScienceGrade1, method: "hand-authored, structurally validated", notes: "Recommend science-educator review before wide release." },
  { subject: "science", grade: 2, make: authoredScienceGrade2, method: "hand-authored, structurally validated", notes: "Recommend science-educator review before wide release." },
  { subject: "science", grade: 3, make: authoredScienceGrade3, method: "hand-authored, structurally validated", notes: "Recommend science-educator review before wide release." },
  { subject: "science", grade: 4, make: authoredScienceGrade4, method: "hand-authored, structurally validated", notes: "Recommend science-educator review before wide release." },
];

let failed = false;
for (const p of plans) {
  const bank: QuestionBank = {
    subject: p.subject,
    grade: p.grade,
    version: CONTENT_VERSION,
    generatedAt: "2026-12-15",
    review: { method: p.method, notes: p.notes },
    questions: p.make(),
  };
  const issues = validateBank(bank);
  const availability = checkAvailability(getBlueprint(p.subject, p.grade), bank);
  const file = path.join(OUT, `${p.subject}-grade-${p.grade}.json`);
  if (issues.length || !availability.available) {
    failed = true;
    console.error(`✗ ${p.subject} grade ${p.grade}:`, issues.slice(0, 10), availability);
    continue;
  }
  writeFileSync(file, JSON.stringify(bank, null, 1) + "\n");
  const bySkill = new Map<string, number>();
  for (const q of bank.questions) bySkill.set(q.skill, (bySkill.get(q.skill) ?? 0) + 1);
  console.log(`✓ ${p.subject} grade ${p.grade}: ${bank.questions.length} questions →`, Object.fromEntries(bySkill));
}
if (failed) process.exit(1);
