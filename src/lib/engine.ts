import type { AssessmentBlueprint, Difficulty, Question, QuestionBank } from "@/content/types";
import { ASSESSMENT_RULES, getLevel } from "@/content/catalog";
import { checkAvailability } from "./content-validation";
import { mulberry32, randomId, shuffle } from "./random";
import type { Attempt, AttemptMode } from "./types";

export interface Selection {
  questionIds: string[];
  optionOrder: Record<string, string[]>;
  itemOrder: Record<string, string[]>;
}

/** Shuffle presentation order where appropriate; never shuffles true/false. */
function presentation(rng: () => number, questions: Question[]): Pick<Selection, "optionOrder" | "itemOrder"> {
  const optionOrder: Record<string, string[]> = {};
  const itemOrder: Record<string, string[]> = {};
  for (const q of questions) {
    if (q.options) {
      const ids = q.options.map((o) => o.id);
      optionOrder[q.id] = q.shuffleOptions === false ? ids : shuffle(rng, ids);
    }
    if (q.type === "ordering" && q.items && q.answer.kind === "ordering") {
      let order = shuffle(rng, q.items);
      const target = q.answer.order.join("|");
      // Make sure the puzzle doesn't start already solved.
      for (let i = 0; i < 10 && order.join("|") === target; i++) order = shuffle(rng, q.items);
      itemOrder[q.id] = order;
    }
  }
  return { optionOrder, itemOrder };
}

/** Prefer questions the learner has not seen; break ties randomly. */
function rankPool(rng: () => number, pool: Question[], seen: Set<string>): Question[] {
  const fresh = shuffle(rng, pool.filter((q) => !seen.has(q.id)));
  const old = shuffle(rng, pool.filter((q) => seen.has(q.id)));
  return [...fresh, ...old];
}

/**
 * Assemble a formal assessment from its blueprint. Throws if the bank can't
 * satisfy the blueprint — callers must check availability first, and we never
 * pad an assessment with repeated questions.
 */
export function assembleAssessment(blueprint: AssessmentBlueprint, bank: QuestionBank, seed: number, seen: Set<string> = new Set()): Selection {
  const availability = checkAvailability(blueprint, bank);
  if (!availability.available) throw new Error(availability.reason ?? "Assessment not available");
  const rng = mulberry32(seed);
  const approved = bank.questions.filter((q) => q.status === "approved");
  const chosen: Question[] = [];
  const used = new Set<string>();

  for (const topic of blueprint.topics) {
    const pool = approved.filter((q) => q.skill === topic.skill && !used.has(q.id));
    const take = (candidates: Question[], n: number) => {
      for (const q of rankPool(rng, candidates, seen)) {
        if (n <= 0) break;
        if (used.has(q.id)) continue;
        chosen.push(q);
        used.add(q.id);
        n--;
      }
      return n;
    };
    if (topic.difficultyMix) {
      for (const [d, n] of Object.entries(topic.difficultyMix)) {
        const left = take(pool.filter((q) => q.difficulty === (Number(d) as Difficulty)), n ?? 0);
        if (left > 0) throw new Error(`Not enough difficulty-${d} questions for ${topic.skill}`);
      }
    } else {
      const left = take(pool, topic.count);
      if (left > 0) throw new Error(`Not enough questions for ${topic.skill}`);
    }
  }

  const level = getLevel(blueprint.grade)!;
  if (chosen.length !== level.questionCount || new Set(chosen.map((q) => q.id)).size !== chosen.length) {
    throw new Error("Assessment assembly produced the wrong number of unique questions");
  }

  // Difficulty progression: easier first, shuffled within each difficulty band.
  const ordered = ([1, 2, 3] as Difficulty[]).flatMap((d) => shuffle(rng, chosen.filter((q) => q.difficulty === d)));
  return { questionIds: ordered.map((q) => q.id), ...presentation(rng, ordered) };
}

/**
 * Smaller sets for Explore, Practice Again, skill checks and Today's Challenge.
 * Questions are spread across the requested skills, easiest first.
 */
export function assemblePractice(opts: {
  bank: QuestionBank;
  skills: string[];
  count: number;
  seed: number;
  seen?: Set<string>;
  maxDifficulty?: Difficulty;
}): Selection {
  const rng = mulberry32(opts.seed);
  const seen = opts.seen ?? new Set<string>();
  const pools = opts.skills.map((skill) =>
    rankPool(rng, opts.bank.questions.filter((q) => q.status === "approved" && q.skill === skill && q.difficulty <= (opts.maxDifficulty ?? 3)), seen),
  );
  const chosen: Question[] = [];
  const used = new Set<string>();
  // Round-robin so every skill is represented, cycling difficulty 1→2→3.
  let progressed = true;
  for (let round = 0; chosen.length < opts.count && progressed; round++) {
    progressed = false;
    for (const pool of pools) {
      if (chosen.length >= opts.count) break;
      const wantD = (round % 3) + 1;
      const q = pool.find((x) => !used.has(x.id) && x.difficulty === wantD) ?? pool.find((x) => !used.has(x.id));
      if (q) {
        chosen.push(q);
        used.add(q.id);
        progressed = true;
      }
    }
  }
  const ordered = [...chosen].sort((a, b) => a.difficulty - b.difficulty);
  return { questionIds: ordered.map((q) => q.id), ...presentation(rng, ordered) };
}

export function newSeed(): number {
  const buf = new Uint32Array(1);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) crypto.getRandomValues(buf);
  else buf[0] = Math.floor(Math.random() * 2 ** 32);
  return buf[0];
}

export function createAttempt(params: {
  mode: AttemptMode;
  bank: QuestionBank;
  selection: Selection;
  seed: number;
  blueprintId?: string;
  timeLimitMs: number | null;
  skillFocus?: string[];
  now: number;
}): Attempt {
  const level = getLevel(params.bank.grade);
  return {
    id: `att_${randomId(12)}`,
    mode: params.mode,
    subject: params.bank.subject,
    grade: params.bank.grade,
    level: level?.level ?? params.bank.grade,
    blueprintId: params.blueprintId,
    bankVersion: params.bank.version,
    seed: params.seed,
    questionIds: params.selection.questionIds,
    optionOrder: params.selection.optionOrder,
    itemOrder: params.selection.itemOrder,
    responses: {},
    checked: {},
    hintsUsed: {},
    flagged: [],
    currentIndex: 0,
    timeLimitMs: params.timeLimitMs,
    startedAt: params.now,
    pausedMs: 0,
    pausedAt: null,
    breaksTaken: 0,
    status: "in-progress",
    skillFocus: params.skillFocus,
    updatedAt: params.now,
  };
}

/** Time limit for a formal attempt, including any extended-time accommodation. */
export function formalTimeLimitMs(grade: number, multiplier = 1): number {
  const level = getLevel(grade);
  if (!level) throw new Error(`Unknown grade ${grade}`);
  return Math.round(level.timeLimitMinutes * multiplier * 60_000);
}

export const sessionSizes = {
  explore: ASSESSMENT_RULES.exploreQuestionCount,
  practice: ASSESSMENT_RULES.practiceQuestionCount,
  skillCheck: ASSESSMENT_RULES.masteryCheckCount,
  daily: 5,
};
