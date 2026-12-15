/** Validate every registered bank against its blueprint: `npm run content:validate`. */
import fs from "node:fs";
import path from "node:path";
import type { QuestionBank } from "../src/content/types";
import { BLUEPRINTS } from "../src/content/skills";
import { LESSONS } from "../src/content/lessons";
import { checkAvailability, validateBank } from "../src/lib/content-validation";

let failed = false;
for (const bp of BLUEPRINTS) {
  const file = path.resolve(__dirname, `../src/content/banks/${bp.subject}-grade-${bp.grade}.json`);
  if (!fs.existsSync(file)) { console.error(`✗ ${bp.id}: bank file missing`); failed = true; continue; }
  const bank: QuestionBank = JSON.parse(fs.readFileSync(file, "utf8"));
  const issues = validateBank(bank);
  const a = checkAvailability(bp, bank);
  const missingLessons = bp.topics.filter((t) => !LESSONS[t.skill]).map((t) => t.skill);
  if (issues.length || !a.available || missingLessons.length) {
    failed = true;
    console.error(`✗ ${bp.id}`, { issues: issues.slice(0, 5), reason: a.reason, shortfalls: a.shortfalls, missingLessons });
  } else console.log(`✓ ${bp.id}: ${bank.questions.length} approved questions, blueprint satisfied`);
}
process.exit(failed ? 1 : 0);
