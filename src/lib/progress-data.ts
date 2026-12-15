import { loadBank } from "@/content/banks";
import type { Question } from "@/content/types";
import { collectEvidence, type Evidence } from "./analysis";
import { listAttempts } from "./db";
import type { Attempt } from "./types";

/** Load every attempt plus the banks needed to grade them into evidence. */
export async function loadEvidence(): Promise<{ attempts: Attempt[]; evidence: Evidence[]; lookup: (id: string) => Question | undefined }> {
  const attempts = await listAttempts();
  const keys = [...new Set(attempts.map((a) => `${a.subject}|${a.grade}`))];
  const map = new Map<string, Question>();
  for (const k of keys) {
    const [s, g] = k.split("|");
    const bank = await loadBank(s, Number(g));
    bank?.questions.forEach((q) => map.set(q.id, q));
  }
  const lookup = (id: string) => map.get(id);
  return { attempts, evidence: collectEvidence(attempts, lookup), lookup };
}
