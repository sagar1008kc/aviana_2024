import { getBlueprint, skillsFor } from "@/content/skills";
import { hasBank, loadBank, questionMap, registeredBanks } from "@/content/banks";
import { ASSESSMENT_RULES, isSubjectId } from "@/content/catalog";
import type { QuestionBank } from "@/content/types";
import { checkAvailability } from "./content-validation";
import { track } from "./analytics";
import { assembleAssessment, assemblePractice, createAttempt, formalTimeLimitMs, newSeed, sessionSizes } from "./engine";
import { getProfile, listAttempts, listAttemptsFor, listCertificates, putAttempt, putCertificate } from "./db";
import { certificateFor, retakeDecision } from "./progression";
import { scoreAttempt } from "./scoring";
import { hashString } from "./random";
import { localDateKey } from "./dates";
import { isFormal, type Attempt, type AttemptMode, type Certificate } from "./types";

export class QuestError extends Error {}

export function seenIds(attempts: Attempt[]): Set<string> {
  return new Set(attempts.flatMap((a) => a.questionIds));
}

/** Weak skills from the most recent submitted formal attempt. */
export function weakSkillsFrom(attempts: Attempt[]): string[] {
  const last = attempts.find((a) => isFormal(a.mode) && a.status === "submitted" && a.result);
  return last?.result?.perSkill.filter((s) => s.label === "needs-practice" || s.label === "developing").map((s) => s.skill) ?? [];
}

export async function startAttempt(opts: { mode: AttemptMode; subject: string; grade: number; skills?: string[]; now?: number }): Promise<Attempt> {
  const now = opts.now ?? Date.now();
  if (!isSubjectId(opts.subject)) throw new QuestError("Unknown subject.");
  const bank = await loadBank(opts.subject, opts.grade);
  const blueprint = getBlueprint(opts.subject, opts.grade);
  const availability = checkAvailability(blueprint, bank);
  if (!bank || !blueprint || !availability.available) throw new QuestError(availability.reason ?? "This level isn't available yet.");
  const previous = await listAttemptsFor(opts.subject, opts.grade);
  const seed = newSeed();
  const seen = seenIds(previous);

  if (opts.mode === "challenge" || opts.mode === "mastery") {
    const decision = retakeDecision(previous, opts.subject, opts.grade, now);
    if (!decision.allowed) throw new QuestError(decision.reason ?? "Not available right now.");
    const profile = await getProfile();
    // Only a Mastery Challenge prefers unseen questions; the first challenge draws from the full bank.
    const selection = assembleAssessment(blueprint, bank, seed, decision.mode === "mastery" ? seen : new Set());
    const a = createAttempt({ mode: decision.mode, bank, selection, seed, blueprintId: blueprint.id, timeLimitMs: formalTimeLimitMs(opts.grade, profile.timeMultiplier), now });
    await putAttempt(a);
    track("quest_start", { subject: opts.subject, level: opts.grade, mode: decision.mode });
    return a;
  }

  const blueprintSkills = blueprint.topics.map((t) => t.skill);
  let skills = (opts.skills ?? []).filter((s) => blueprintSkills.includes(s));
  let count: number = sessionSizes.practice;
  let maxDifficulty: 1 | 2 | 3 | undefined;
  switch (opts.mode) {
    case "explore": skills = blueprintSkills; count = sessionSizes.explore; maxDifficulty = 2; break;
    case "skill-check": if (skills.length !== 1) throw new QuestError("Pick one skill to check."); count = sessionSizes.skillCheck; break;
    case "daily": skills = blueprintSkills; count = sessionSizes.daily; break;
    case "practice": if (!skills.length) skills = weakSkillsFrom(previous); if (!skills.length) skills = blueprintSkills; break;
  }
  const dailySeed = opts.mode === "daily" ? hashString(`${localDateKey(new Date(now))}:${opts.subject}:${opts.grade}`) : seed;
  const selection = assemblePractice({ bank, skills, count, seed: dailySeed, seen, maxDifficulty });
  if (!selection.questionIds.length) throw new QuestError("No practice questions are available for this skill yet.");
  const a = createAttempt({ mode: opts.mode, bank, selection, seed: dailySeed, blueprintId: blueprint.id, timeLimitMs: null, skillFocus: skills, now });
  await putAttempt(a);
  track("quest_start", { subject: opts.subject, level: opts.grade, mode: opts.mode });
  return a;
}

export async function submitAttempt(attempt: Attempt, bank: QuestionBank, endedBy: "learner" | "time", now = Date.now()): Promise<{ attempt: Attempt; certificate: Certificate | null }> {
  if (attempt.status === "submitted") return { attempt, certificate: null };
  // If submitted during a break, stop the clock at the break start.
  const frozen = attempt.pausedAt !== null ? { ...attempt, pausedMs: attempt.pausedMs + (now - attempt.pausedAt), pausedAt: null } : attempt;
  const result = scoreAttempt(frozen, questionMap(bank), getBlueprint(attempt.subject, attempt.grade), now, endedBy);
  const done: Attempt = { ...frozen, status: "submitted", submittedAt: now, result };
  await putAttempt(done);
  track("quest_finish", { subject: attempt.subject, level: attempt.grade, mode: attempt.mode, percent: Math.round(result.percentage), completed: result.levelCompleted, endedBy });
  let certificate: Certificate | null = null;
  if (result.levelCompleted) {
    const [profile, certs] = await Promise.all([getProfile(), listCertificates()]);
    certificate = certificateFor(done, profile.displayName, certs, now);
    if (certificate) await putCertificate(certificate);
  }
  return { attempt: done, certificate };
}

/** Pick the bank for Today's Challenge: the home grade's math, else the closest available bank. */
export function dailyChallengeTarget(homeGrade: number): { subject: string; grade: number } | null {
  const banks = registeredBanks();
  if (!banks.length) return null;
  if (hasBank("math", homeGrade)) return { subject: "math", grade: homeGrade };
  const sameGrade = banks.find((b) => b.grade === homeGrade);
  if (sameGrade) return sameGrade;
  return [...banks].sort((a, b) => Math.abs(a.grade - homeGrade) - Math.abs(b.grade - homeGrade) || (a.subject === "math" ? -1 : 1))[0];
}

export async function inProgressAttempts(): Promise<Attempt[]> {
  return (await listAttempts()).filter((a) => a.status === "in-progress");
}

export function modeLabel(mode: AttemptMode): string {
  return { explore: "Explore Mode", challenge: "Level Challenge", practice: "Practice Again", mastery: "Mastery Challenge", "skill-check": "Mastery Check", daily: "Today's Challenge" }[mode];
}

export function availableSkills(subject: string, grade: number) {
  return skillsFor(subject, grade);
}

export const RULES = ASSESSMENT_RULES;
