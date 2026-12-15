import type { LevelDefinition, Subject, SubjectId } from "./types";

/**
 * Global, editable assessment rules. Nothing else in the app hard-codes these
 * numbers — always read them from here (or a blueprint override).
 */
export const ASSESSMENT_RULES = {
  /** Default passing threshold for formal level completion (0–1). */
  passingThreshold: 0.8,
  /** Default minimum accuracy on every blueprint topic for completion. */
  topicMinimum: 0.5,
  /** Formal attempts (Level Challenge + Mastery Challenge) allowed per subject/grade per day. */
  maxFormalAttemptsPerDay: 3,
  /** Questions in an untimed Explore session. */
  exploreQuestionCount: 8,
  /** Questions in a Practice Again session. */
  practiceQuestionCount: 10,
  /** Questions in a Learning Lab mastery check. */
  masteryCheckCount: 5,
  /** Mastery check pass mark (4 of 5). */
  masteryCheckThreshold: 0.8,
} as const;

/**
 * Explainable skill-classification rules used by the analysis engine.
 * See src/lib/analysis.ts for how they are applied.
 */
export const SKILL_RULES = {
  /** Attempt-level label thresholds. */
  strongAt: 0.8,
  developingAt: 0.5,
  /** Fewer than this many questions in an attempt → "not enough evidence". */
  minQuestionsForLabel: 2,
  /** Long-term mastery needs at least this much evidence… */
  masteryMinEvidence: 6,
  /** …from at least this many separate sessions… */
  masteryMinSessions: 2,
  /** …with at least this accuracy over the most recent evidence. */
  masteryAccuracy: 0.8,
  /** How many of the most recent answers per skill to consider. */
  evidenceWindow: 15,
} as const;

export const SUBJECTS: Subject[] = [
  { id: "math", name: "Mathematics", shortName: "Math", category: "core", tagline: "Numbers, shapes & clever problem-solving", color: "grape", icon: "calculator" },
  { id: "ela", name: "English Language Arts", shortName: "English", category: "core", tagline: "Reading, writing & word power", color: "coral", icon: "book" },
  { id: "science", name: "Science", shortName: "Science", category: "core", tagline: "Experiments, nature & how things work", color: "mint", icon: "flask" },
  { id: "social-studies", name: "Social Studies", shortName: "Social Studies", category: "core", tagline: "Communities, civics & the world", color: "sky", icon: "globe" },
  { id: "computer-science", name: "Computer Science", shortName: "Computer Sci", category: "additional", tagline: "Algorithms, logic & coding ideas", color: "ocean", icon: "chip" },
  { id: "digital-literacy", name: "Technology & Digital Literacy", shortName: "Digital", category: "additional", tagline: "Safe, smart & kind online", color: "berry", icon: "wifi" },
  { id: "financial-literacy", name: "Financial Literacy", shortName: "Money", category: "additional", tagline: "Saving, spending & smart choices", color: "leaf", icon: "coin" },
  { id: "geography", name: "Geography", shortName: "Geography", category: "additional", tagline: "Maps, places & planet Earth", color: "amber", icon: "map" },
  { id: "history", name: "History", shortName: "History", category: "additional", tagline: "Stories of people & the past", color: "sun", icon: "scroll" },
  { id: "critical-thinking", name: "Critical Thinking & Logical Reasoning", shortName: "Logic", category: "additional", tagline: "Patterns, puzzles & reasoning", color: "slate", icon: "puzzle" },
];

export function getSubject(id: string): Subject | undefined {
  return SUBJECTS.find((s) => s.id === id);
}

export function isSubjectId(id: string): id is SubjectId {
  return SUBJECTS.some((s) => s.id === id);
}

const gradeLabel = (g: number) => `Grade ${g}`;

export const LEVELS: LevelDefinition[] = Array.from({ length: 12 }, (_, i) => {
  const grade = i + 1;
  const young = grade <= 3;
  return {
    level: grade,
    grade,
    gradeLabel: gradeLabel(grade),
    questionCount: young ? 35 : 50,
    timeLimitMinutes: young ? 90 : 120,
    sectionSize: young ? 7 : 10,
  };
});

export function getLevel(grade: number): LevelDefinition | undefined {
  return LEVELS.find((l) => l.grade === grade);
}

export const ACCOMMODATIONS = {
  /** Extended-time multipliers a grown-up can enable in the Grown-ups area. */
  timeMultipliers: [1, 1.5, 2] as const,
};
