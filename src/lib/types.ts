import type { SubjectId } from "@/content/types";

/** A learner's response to one question. Numeric answers are kept as typed text. */
export type Response =
  | { kind: "option"; optionId: string }
  | { kind: "options"; optionIds: string[] }
  | { kind: "boolean"; value: boolean }
  | { kind: "text"; value: string }
  | { kind: "number"; value: string }
  | { kind: "matching"; pairs: Record<string, string> }
  | { kind: "ordering"; order: string[] };

export type AttemptMode =
  /** Untimed, instant feedback, never counts toward completion. */
  | "explore"
  /** Formal timed assessment. */
  | "challenge"
  /** Targeted practice for missed skills; instant feedback. */
  | "practice"
  /** A fresh formal assessment after practice; prefers unseen questions. */
  | "mastery"
  /** Learning Lab 5-question mastery check for one skill. */
  | "skill-check"
  /** Today's Challenge: a short daily mixed practice. */
  | "daily";

export const FORMAL_MODES: AttemptMode[] = ["challenge", "mastery"];
export const isFormal = (m: AttemptMode) => FORMAL_MODES.includes(m);
/** Modes where answers + explanations are revealed after each question. */
export const isInstantFeedback = (m: AttemptMode) => m === "explore" || m === "practice" || m === "daily";

export type AttemptStatus = "in-progress" | "submitted";

export interface SkillOutcome {
  skill: string;
  total: number;
  correct: number;
  accuracy: number;
  label: "strong" | "developing" | "needs-practice" | "not-enough-evidence";
  reason: string;
}

export interface TopicOutcome {
  topic: string;
  total: number;
  correct: number;
  accuracy: number;
}

export interface AttemptResult {
  total: number;
  correct: number;
  incorrect: number;
  unanswered: number;
  percentage: number;
  timeTakenMs: number;
  threshold: number;
  topicMinimum: number;
  passedThreshold: boolean;
  /** Formal level completion (formal mode + threshold + every topic minimum). */
  levelCompleted: boolean;
  completionReasons: string[];
  perSkill: SkillOutcome[];
  perTopic: TopicOutcome[];
  outcomes: Record<string, "correct" | "incorrect" | "unanswered">;
  endedBy: "learner" | "time";
}

export interface Attempt {
  id: string;
  mode: AttemptMode;
  subject: SubjectId;
  grade: number;
  level: number;
  blueprintId?: string;
  bankVersion: string;
  seed: number;
  questionIds: string[];
  /** Display order of option ids per question. */
  optionOrder: Record<string, string[]>;
  /** Initial (shuffled) order for ordering questions. */
  itemOrder: Record<string, string[]>;
  responses: Record<string, Response>;
  /** In instant-feedback modes: questions whose answer has been checked. */
  checked: Record<string, boolean>;
  hintsUsed: Record<string, boolean>;
  flagged: string[];
  currentIndex: number;
  timeLimitMs: number | null;
  startedAt: number;
  pausedMs: number;
  pausedAt: number | null;
  breaksTaken: number;
  status: AttemptStatus;
  submittedAt?: number;
  result?: AttemptResult;
  skillFocus?: string[];
  updatedAt: number;
}

export interface Certificate {
  id: string;
  attemptId: string;
  subject: SubjectId;
  grade: number;
  level: number;
  displayName: string;
  scorePercent: number;
  completedAt: string;
  blueprintId: string;
  issuedAt: string;
}

export const DIARY_MOODS = ["amazing", "happy", "calm", "okay", "tired", "worried", "sad", "frustrated"] as const;
export type DiaryMood = (typeof DIARY_MOODS)[number];

export interface DiaryEntry {
  id: string;
  /** Local calendar date, YYYY-MM-DD. */
  date: string;
  templateId: string;
  fields: Record<string, string>;
  mood?: DiaryMood;
  freeWrite: string;
  tags: string[];
  stickers: string[];
  /** PNG data URL of the optional drawing. */
  drawing?: string;
  createdAt: number;
  updatedAt: number;
}

export interface BrainGymResult {
  id: string;
  activity: string;
  date: string;
  score: number;
  total: number;
  durationMs: number;
  createdAt: number;
}

export interface Profile {
  displayName: string;
  /** Extended-time accommodation multiplier set by a grown-up. */
  timeMultiplier: 1 | 1.5 | 2;
  /** Grade the learner is usually working at (for Today's Challenge). */
  homeGrade: number;
  dailyPlan: { subject: string; minutes: number }[];
  showHints: boolean;
  createdAt: number;
}

export const DEFAULT_PROFILE: Profile = {
  displayName: "",
  timeMultiplier: 1,
  homeGrade: 3,
  dailyPlan: [
    { subject: "math", minutes: 10 },
    { subject: "ela", minutes: 10 },
    { subject: "science", minutes: 10 },
    { subject: "powers", minutes: 5 },
    { subject: "brain-gym", minutes: 5 },
    { subject: "diary", minutes: 3 },
  ],
  showHints: true,
  createdAt: 0,
};
