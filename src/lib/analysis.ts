import type { Question } from "@/content/types";
import { ASSESSMENT_RULES, SKILL_RULES } from "@/content/catalog";
import { getSkill, skillsFor } from "@/content/skills";
import { hasBank } from "@/content/banks";
import { evaluate } from "./evaluate";
import { isFormal, type Attempt, type AttemptResult } from "./types";

/** One graded answer, the unit of evidence for mastery decisions. */
export interface Evidence {
  skill: string;
  correct: boolean;
  difficulty: number;
  at: number;
  attemptId: string;
}

export type MasteryStatus = "not-started" | "needs-practice" | "developing" | "almost-mastered" | "mastered";

export interface SkillMastery {
  skill: string;
  status: MasteryStatus;
  evidence: number;
  correct: number;
  sessions: number;
  accuracy: number;
  /** Plain-language explanation of exactly why this status was given. */
  reason: string;
}

/**
 * Collect evidence from submitted attempts. Explore mode is excluded because
 * it's for getting familiar with question styles; hinted answers in practice
 * still count (hints are learning), but formal attempts never show hints.
 */
export function collectEvidence(attempts: Attempt[], questions: (id: string) => Question | undefined): Evidence[] {
  const out: Evidence[] = [];
  for (const a of attempts) {
    if (a.status !== "submitted" || a.mode === "explore") continue;
    const at = a.submittedAt ?? a.updatedAt;
    for (const id of a.questionIds) {
      const q = questions(id);
      if (!q) continue;
      const r = a.responses[id];
      // In instant-feedback modes only checked questions are evidence.
      if ((a.mode === "practice" || a.mode === "daily") && !a.checked[id]) continue;
      out.push({ skill: q.skill, correct: evaluate(q, r), difficulty: q.difficulty, at, attemptId: a.id });
    }
  }
  return out.sort((x, y) => x.at - y.at);
}

/**
 * Explainable mastery rule. A skill is "mastered" only with enough evidence
 * (≥ masteryMinEvidence answers), from ≥ masteryMinSessions separate sessions,
 * at ≥ masteryAccuracy, including at least one correct non-easy question.
 * One lucky answer can never produce mastery.
 */
export function masteryFor(skill: string, evidence: Evidence[]): SkillMastery {
  const window = evidence.filter((e) => e.skill === skill).slice(-SKILL_RULES.evidenceWindow);
  const n = window.length;
  const correct = window.filter((e) => e.correct).length;
  const sessions = new Set(window.map((e) => e.attemptId)).size;
  const accuracy = n ? correct / n : 0;
  const pct = Math.round(accuracy * 100);
  const base = { skill, evidence: n, correct, sessions, accuracy };
  if (n === 0) return { ...base, status: "not-started", reason: "No answers yet." };
  const summary = `${correct} of ${n} recent answers correct (${pct}%) across ${sessions} session${sessions === 1 ? "" : "s"}`;
  const hardCorrect = window.some((e) => e.correct && e.difficulty >= 2);
  if (accuracy >= SKILL_RULES.masteryAccuracy) {
    if (n >= SKILL_RULES.masteryMinEvidence && sessions >= SKILL_RULES.masteryMinSessions && hardCorrect) {
      return { ...base, status: "mastered", reason: `${summary}. That's strong, repeated evidence.` };
    }
    const needs: string[] = [];
    if (n < SKILL_RULES.masteryMinEvidence) needs.push(`${SKILL_RULES.masteryMinEvidence - n} more answer${SKILL_RULES.masteryMinEvidence - n === 1 ? "" : "s"}`);
    if (sessions < SKILL_RULES.masteryMinSessions) needs.push("another session on a different try");
    if (!hardCorrect) needs.push("a correct answer on a harder question");
    return { ...base, status: "almost-mastered", reason: `${summary}. To confirm mastery: ${needs.join(", ")}.` };
  }
  if (n < SKILL_RULES.minQuestionsForLabel + 1) return { ...base, status: "developing", reason: `${summary}. Just getting started — a few more answers will tell us more.` };
  if (accuracy >= SKILL_RULES.developingAt) return { ...base, status: "developing", reason: `${summary}. Keep practicing!` };
  return { ...base, status: "needs-practice", reason: `${summary}. The Learning Lab can help.` };
}

export interface RecommendationStep {
  kind: "lesson" | "practice" | "skill-check" | "assessment";
  label: string;
  href: string;
}

export interface Recommendation {
  skill: string;
  skillName: string;
  priority: number;
  steps: RecommendationStep[];
}

export interface NextAssessment {
  label: string;
  href: string;
  reason: string;
}

/** Deterministic recommendations derived from an attempt result. */
export function recommendationsFor(attempt: Attempt, result: AttemptResult): { plan: Recommendation[]; next: NextAssessment } {
  const weak = result.perSkill.filter((s) => s.label === "needs-practice" || s.label === "developing");
  const plan: Recommendation[] = weak.map((s, i) => {
    const name = getSkill(s.skill)?.name ?? s.skill;
    return {
      skill: s.skill,
      skillName: name,
      priority: i + 1,
      steps: [
        { kind: "lesson", label: `Learn: ${name}`, href: `/learn/skill/?id=${encodeURIComponent(s.skill)}` },
        { kind: "practice", label: `Practice ${name.toLowerCase()}`, href: `/quest/play/?new=practice&subject=${attempt.subject}&grade=${attempt.grade}&skills=${encodeURIComponent(s.skill)}` },
        { kind: "skill-check", label: `${ASSESSMENT_RULES.masteryCheckCount}-question mastery check`, href: `/quest/play/?new=skill-check&subject=${attempt.subject}&grade=${attempt.grade}&skills=${encodeURIComponent(s.skill)}` },
      ],
    };
  });

  let next: NextAssessment;
  if (result.levelCompleted) {
    const nextGrade = Array.from({ length: 12 - attempt.grade }, (_, i) => attempt.grade + 1 + i).find((g) => hasBank(attempt.subject, g));
    next = nextGrade
      ? { label: `Try Level ${nextGrade}`, href: `/quest/briefing/?subject=${attempt.subject}&grade=${nextGrade}`, reason: "You completed this level — ready for the next adventure?" }
      : { label: "Explore another subject", href: "/quest/", reason: "You completed this level! The next level for this subject is still being built." };
  } else if (isFormal(attempt.mode)) {
    next = { label: "Mastery Challenge", href: `/quest/briefing/?subject=${attempt.subject}&grade=${attempt.grade}`, reason: weak.length ? "After practicing your focus skills, take a fresh set of questions to show your progress." : "Take a fresh set of questions whenever you're ready." };
  } else {
    next = { label: "Level Challenge", href: `/quest/briefing/?subject=${attempt.subject}&grade=${attempt.grade}`, reason: "When you feel ready, take the formal challenge." };
  }
  return { plan, next };
}

/** Skills for a subject/grade with their current mastery, weakest first. */
export function masteryOverview(subject: string, grade: number, evidence: Evidence[]): SkillMastery[] {
  const order: Record<MasteryStatus, number> = { "needs-practice": 0, developing: 1, "almost-mastered": 2, "not-started": 3, mastered: 4 };
  return skillsFor(subject, grade)
    .map((s) => masteryFor(s.id, evidence))
    .sort((a, b) => order[a.status] - order[b.status]);
}
