/**
 * Avianaa content model.
 *
 * Content (subjects, skills, lessons, questions, blueprints) is data, never
 * hard-coded inside React components. Question banks live in /content/banks
 * as versioned JSON and are validated by `npm run content:validate` and the
 * unit tests before they can be used in a formal assessment.
 */

export type SubjectId =
  | "math"
  | "ela"
  | "science"
  | "social-studies"
  | "computer-science"
  | "digital-literacy"
  | "financial-literacy"
  | "geography"
  | "history"
  | "critical-thinking";

export interface Subject {
  id: SubjectId;
  name: string;
  shortName: string;
  category: "core" | "additional";
  tagline: string;
  /** Tailwind color token name used for accents (see tailwind.config). */
  color: "grape" | "coral" | "mint" | "sky" | "sun" | "berry" | "leaf" | "ocean" | "amber" | "slate";
  icon: IconName;
}

export type IconName =
  | "calculator"
  | "book"
  | "flask"
  | "globe"
  | "chip"
  | "wifi"
  | "coin"
  | "map"
  | "scroll"
  | "puzzle";

export interface LevelDefinition {
  level: number;
  grade: number;
  gradeLabel: string;
  questionCount: number;
  timeLimitMinutes: number;
  /** Questions per section; younger grades get shorter sections with break prompts. */
  sectionSize: number;
}

export type Difficulty = 1 | 2 | 3;

export type QuestionType =
  | "multiple-choice"
  | "multiple-select"
  | "true-false"
  | "fill-blank"
  | "numeric"
  | "matching"
  | "ordering";

/**
 * Presentation flavour layered on top of the interaction type. These map to
 * the spec's richer list (word problem, reading comprehension, diagram
 * interpretation, image-based, interactive math, logic puzzle, scenario,
 * code sequencing) without multiplying answer-evaluation logic.
 */
export type QuestionStyle =
  | "standard"
  | "word-problem"
  | "reading-comprehension"
  | "diagram"
  | "image"
  | "interactive-math"
  | "logic-puzzle"
  | "scenario"
  | "code-sequencing";

/** Declarative illustrations rendered as accessible inline SVG. */
export type Media =
  | { kind: "clock"; hour: number; minute: number; alt: string }
  | { kind: "fraction-bar"; parts: number; shaded: number; alt: string }
  | { kind: "fraction-circle"; parts: number; shaded: number; alt: string }
  | { kind: "shape"; shape: "triangle" | "square" | "rectangle" | "circle" | "pentagon" | "hexagon" | "rhombus" | "trapezoid"; alt: string }
  | { kind: "base-ten"; tens: number; ones: number; hundreds?: number; alt: string }
  | { kind: "array"; rows: number; cols: number; alt: string }
  | { kind: "grid-rect"; width: number; height: number; alt: string }
  | { kind: "prism"; length: number; width: number; height: number; alt: string }
  | { kind: "coordinate"; points: { label: string; x: number; y: number }[]; size: number; alt: string }
  | { kind: "objects"; emoji: string; count: number; alt: string }
  | { kind: "scene"; scene: SceneName; alt: string };

export type SceneName =
  | "plant-life-cycle"
  | "frog-life-cycle"
  | "magnet"
  | "push-pull"
  | "thermometer"
  | "rain-gauge"
  | "desert"
  | "arctic"
  | "pond"
  | "ramp";

export interface Option {
  id: string;
  text: string;
}

export interface MatchPair {
  left: string;
  right: string;
}

export type Answer =
  | { kind: "option"; optionId: string }
  | { kind: "options"; optionIds: string[] }
  | { kind: "boolean"; value: boolean }
  | { kind: "text"; accepted: string[] }
  | { kind: "number"; value: number; tolerance?: number }
  | { kind: "matching"; pairs: MatchPair[] }
  | { kind: "ordering"; order: string[] };

export type PublicationStatus = "draft" | "in-review" | "approved" | "retired";

export interface Question {
  id: string;
  subject: SubjectId;
  grade: number;
  topic: string;
  objective: string;
  skill: string;
  difficulty: Difficulty;
  type: QuestionType;
  style: QuestionStyle;
  prompt: string;
  /** Optional reading passage shown above the prompt. */
  passage?: string;
  media?: Media;
  options?: Option[];
  /** For ordering questions: the items to arrange (shown shuffled). */
  items?: string[];
  /** For matching questions: right-hand choices are taken from answer pairs. */
  answer: Answer;
  explanation: string;
  hint: string;
  estimatedSeconds: number;
  standards: string[];
  /** Whether option order may be shuffled (false for e.g. "All of the above"). */
  shuffleOptions?: boolean;
  /** Unit shown beside numeric inputs, e.g. "cm²". */
  unit?: string;
  version: string;
  status: PublicationStatus;
}

export interface QuestionBank {
  subject: SubjectId;
  grade: number;
  version: string;
  generatedAt: string;
  review: {
    method: string;
    notes: string;
  };
  questions: Question[];
}

export interface BlueprintTopic {
  skill: string;
  /** Exact number of questions drawn for this skill. */
  count: number;
  /** Optional mix of difficulties, e.g. {1: 2, 2: 3, 3: 1}. Must sum to count. */
  difficultyMix?: Partial<Record<Difficulty, number>>;
}

export interface AssessmentBlueprint {
  id: string;
  subject: SubjectId;
  grade: number;
  version: string;
  topics: BlueprintTopic[];
  /** Per-blueprint override; otherwise the global default from config. */
  passingThreshold?: number;
  /** Minimum accuracy required on each topic for level completion. */
  topicMinimum?: number;
  standardsFramework: string;
}

export interface Skill {
  id: string;
  subject: SubjectId;
  grade: number;
  name: string;
  topic: string;
  objective: string;
  standards: string[];
}

export type LessonVisual =
  | { kind: "media"; media: Media }
  | { kind: "pizza"; parts: number; shaded: number }
  | { kind: "none" };

export type LessonInteractive =
  | { kind: "fraction-builder"; maxParts: number }
  | { kind: "number-line"; min: number; max: number; step: number }
  | { kind: "array-builder"; maxRows: number; maxCols: number }
  | { kind: "place-value"; max: number }
  | { kind: "clock-setter" }
  | { kind: "area-builder"; max: number }
  | { kind: "coordinate-explorer"; size: number }
  | { kind: "volume-builder"; max: number }
  | { kind: "decimal-slider" }
  | { kind: "sort-cards"; prompt: string; groups: { label: string; items: string[] }[] };

export interface Lesson {
  skill: string;
  title: string;
  whatItMeans: string;
  whyItMatters: string;
  explanation: string[];
  illustratedExample: { caption: string; visual: LessonVisual; steps: string[] };
  everydayExample: string;
  interactive: LessonInteractive;
  tips: string[];
}
