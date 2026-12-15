import { ASSESSMENT_RULES } from "@/content/catalog";
import { getSkill } from "@/content/skills";
import { randomId } from "./random";
import { localDateKey } from "./dates";
import { isFormal, type Attempt, type Certificate } from "./types";

export type CompletionStatus = "not-started" | "in-progress" | "completed";

export function completionStatus(attempts: Attempt[], subject: string, grade: number): CompletionStatus {
  const mine = attempts.filter((a) => a.subject === subject && a.grade === grade && isFormal(a.mode));
  if (mine.some((a) => a.status === "submitted" && a.result?.levelCompleted)) return "completed";
  if (attempts.some((a) => a.subject === subject && a.grade === grade && a.mode !== "skill-check")) return "in-progress";
  return "not-started";
}

export function bestFormal(attempts: Attempt[], subject: string, grade: number): Attempt | undefined {
  return attempts
    .filter((a) => a.subject === subject && a.grade === grade && isFormal(a.mode) && a.status === "submitted" && a.result)
    .sort((a, b) => (b.result!.percentage - a.result!.percentage) || ((b.submittedAt ?? 0) - (a.submittedAt ?? 0)))[0];
}

export interface RetakeDecision {
  allowed: boolean;
  /** Which formal mode the next attempt will use. */
  mode: "challenge" | "mastery";
  remainingToday: number;
  reason?: string;
}

/**
 * Retake rules: the first formal attempt is a Level Challenge; later ones are
 * Mastery Challenges (fresh questions preferred). A configurable daily cap
 * encourages practicing between attempts instead of guessing repeatedly.
 */
export function retakeDecision(attempts: Attempt[], subject: string, grade: number, now: number): RetakeDecision {
  const formal = attempts.filter((a) => a.subject === subject && a.grade === grade && isFormal(a.mode));
  const today = localDateKey(new Date(now));
  const todayCount = formal.filter((a) => localDateKey(new Date(a.startedAt)) === today).length;
  const remainingToday = Math.max(0, ASSESSMENT_RULES.maxFormalAttemptsPerDay - todayCount);
  const mode = formal.some((a) => a.status === "submitted") ? "mastery" : "challenge";
  if (remainingToday === 0) {
    return { allowed: false, mode, remainingToday, reason: `You've taken ${ASSESSMENT_RULES.maxFormalAttemptsPerDay} challenges for this level today. Your brain grows while you rest — practice in the Learning Lab and come back tomorrow!` };
  }
  return { allowed: true, mode, remainingToday };
}

const SUBJECT_CODES: Record<string, string> = {
  math: "MTH", ela: "ELA", science: "SCI", "social-studies": "SOC", "computer-science": "CSC",
  "digital-literacy": "DIG", "financial-literacy": "FIN", geography: "GEO", history: "HIS", "critical-thinking": "LOG",
};

export function makeCertificateId(subject: string, grade: number, existing: Set<string> = new Set()): string {
  for (;;) {
    const id = `AVY-${SUBJECT_CODES[subject] ?? "GEN"}-L${String(grade).padStart(2, "0")}-${randomId(6)}`;
    if (!existing.has(id)) return id;
  }
}

/**
 * Issue a certificate only when the completion criteria are met by a formal,
 * submitted attempt. One certificate per subject + level: the first earned.
 */
export function certificateFor(attempt: Attempt, displayName: string, existing: Certificate[], now: number): Certificate | null {
  if (attempt.status !== "submitted" || !attempt.result?.levelCompleted || !isFormal(attempt.mode) || !attempt.blueprintId) return null;
  if (existing.some((c) => c.subject === attempt.subject && c.grade === attempt.grade)) return null;
  const iso = new Date(attempt.submittedAt ?? now).toISOString();
  return {
    id: makeCertificateId(attempt.subject, attempt.grade, new Set(existing.map((c) => c.id))),
    attemptId: attempt.id,
    subject: attempt.subject,
    grade: attempt.grade,
    level: attempt.level,
    displayName: displayName.trim() || "Quest Explorer",
    scorePercent: Math.round(attempt.result.percentage),
    completedAt: iso,
    blueprintId: attempt.blueprintId,
    issuedAt: new Date(now).toISOString(),
  };
}

export function skillName(id: string) {
  return getSkill(id)?.name ?? id;
}
