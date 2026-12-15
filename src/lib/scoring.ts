import type { AssessmentBlueprint, Question } from "@/content/types";
import { ASSESSMENT_RULES, SKILL_RULES } from "@/content/catalog";
import { getSkill } from "@/content/skills";
import { evaluate, isAnswered } from "./evaluate";
import { elapsedMs } from "./timer";
import { isFormal, isInstantFeedback, type Attempt, type AttemptResult, type SkillOutcome } from "./types";

export function labelFor(correct: number, total: number): Pick<SkillOutcome, "label" | "reason"> {
  if (total < SKILL_RULES.minQuestionsForLabel) {
    return { label: "not-enough-evidence", reason: `Only ${total} question${total === 1 ? "" : "s"} — not enough to judge yet.` };
  }
  const acc = correct / total;
  const frac = `${correct} of ${total} correct`;
  if (acc >= SKILL_RULES.strongAt) return { label: "strong", reason: `${frac} (${Math.round(SKILL_RULES.strongAt * 100)}%+ is strong).` };
  if (acc >= SKILL_RULES.developingAt) return { label: "developing", reason: `${frac} — getting there!` };
  return { label: "needs-practice", reason: `${frac} — a little practice will help.` };
}

/** Score an attempt. Pure and deterministic — no AI involved. */
export function scoreAttempt(attempt: Attempt, questions: Map<string, Question>, blueprint: AssessmentBlueprint | undefined, now: number, endedBy: "learner" | "time" = "learner"): AttemptResult {
  const outcomes: AttemptResult["outcomes"] = {};
  const skillTally = new Map<string, { total: number; correct: number }>();
  const topicTally = new Map<string, { total: number; correct: number }>();
  let correct = 0, unanswered = 0;

  for (const id of attempt.questionIds) {
    const q = questions.get(id);
    if (!q) throw new Error(`Question ${id} missing from bank`);
    const r = attempt.responses[id];
    let outcome: "correct" | "incorrect" | "unanswered";
    if (!isAnswered(r)) { outcome = "unanswered"; unanswered++; }
    else if (evaluate(q, r)) { outcome = "correct"; correct++; }
    else outcome = "incorrect";
    outcomes[id] = outcome;
    // In practice modes, skipped (never-checked) questions say nothing about a skill.
    if (isInstantFeedback(attempt.mode) && !attempt.checked[id]) continue;
    const s = skillTally.get(q.skill) ?? { total: 0, correct: 0 };
    s.total++; if (outcome === "correct") s.correct++;
    skillTally.set(q.skill, s);
    const t = topicTally.get(q.topic) ?? { total: 0, correct: 0 };
    t.total++; if (outcome === "correct") t.correct++;
    topicTally.set(q.topic, t);
  }

  const total = attempt.questionIds.length;
  const percentage = total ? Math.round((correct / total) * 1000) / 10 : 0;
  const threshold = blueprint?.passingThreshold ?? ASSESSMENT_RULES.passingThreshold;
  const topicMinimum = blueprint?.topicMinimum ?? ASSESSMENT_RULES.topicMinimum;
  const passedThreshold = total > 0 && correct / total >= threshold;

  const perSkill: SkillOutcome[] = [...skillTally.entries()].map(([skill, t]) => ({
    skill, total: t.total, correct: t.correct, accuracy: t.total ? t.correct / t.total : 0, ...labelFor(t.correct, t.total),
  }));
  perSkill.sort((a, b) => a.accuracy - b.accuracy);

  const completionReasons: string[] = [];
  const formal = isFormal(attempt.mode);
  if (!formal) completionReasons.push("Practice sessions don't count toward level completion.");
  if (!passedThreshold) completionReasons.push(`Score at least ${Math.round(threshold * 100)}% to complete the level.`);
  for (const s of perSkill) {
    if (s.accuracy < topicMinimum) completionReasons.push(`Get at least ${Math.round(topicMinimum * 100)}% on ${getSkill(s.skill)?.name ?? s.skill}.`);
  }
  const levelCompleted = formal && passedThreshold && perSkill.every((s) => s.accuracy >= topicMinimum);

  return {
    total, correct, incorrect: total - correct - unanswered, unanswered, percentage,
    timeTakenMs: elapsedMs(attempt, now), threshold, topicMinimum, passedThreshold, levelCompleted,
    completionReasons: levelCompleted ? [] : completionReasons,
    perSkill,
    perTopic: [...topicTally.entries()].map(([topic, t]) => ({ topic, total: t.total, correct: t.correct, accuracy: t.total ? t.correct / t.total : 0 })),
    outcomes, endedBy,
  };
}

/** Friendly, never-shaming summary line. */
export function encouragement(result: AttemptResult): string {
  const strong = result.perSkill.filter((s) => s.label === "strong").map((s) => getSkill(s.skill)?.name.toLowerCase());
  const grow = result.perSkill.filter((s) => s.label === "needs-practice" || s.label === "developing").map((s) => getSkill(s.skill)?.name.toLowerCase());
  if (result.levelCompleted) return "Amazing work — you completed this level! Your hard thinking paid off.";
  if (strong.length && grow.length) return `Great effort! You're strong in ${strong.slice(0, 2).join(" and ")}, and a little more practice with ${grow[0]} will help you level up.`;
  if (strong.length) return `Great effort! You're strong in ${strong.slice(0, 2).join(" and ")}. Keep going!`;
  if (grow.length) return `Great effort! Every question teaches your brain something. Let's practice ${grow[0]} together.`;
  return "Great effort! Let's keep exploring.";
}
