/**
 * Clue Club voices, step 1: prints every line to record, with its voice and the file it goes to.
 *   npx vite-node little-learners/tools/clue/print-script.ts > WORK/clue.json
 */
import { LEVELS } from "../../src/clue/levels";
import { CASES, COMMON, clip } from "../../src/clue/story";
import { castLevel, CHIEF_VOICE } from "./cast";

const clips: { file: string; voice: string; speed: number; pitch?: number; text: string }[] = [];
const add = (file: string, v: { voice: string; speed: number; pitch?: number }, text: string) => clips.push({ file, ...v, text });

for (const [k, text] of Object.entries(COMMON)) add(clip.common(k as keyof typeof COMMON), CHIEF_VOICE, text);
for (const l of LEVELS) {
  const c = CASES[l.id];
  const cast = castLevel(l);
  const voiceOf = (who: string) => (who === "chief" ? CHIEF_VOICE : cast[who]);
  c.brief.forEach((line, i) => add(clip.brief(l.id, i), voiceOf(line.who), line.text));
  add(clip.reply(l.id), voiceOf(c.reply.who), c.reply.text);
  add(clip.hint(l.id), CHIEF_VOICE, l.hint);
  add(clip.explain(l.id), CHIEF_VOICE, l.explain);
  for (const [id, text] of Object.entries(l.wrong)) add(clip.wrong(l.id, id), CHIEF_VOICE, text);
}
process.stdout.write(JSON.stringify({ clips }, null, 1));
