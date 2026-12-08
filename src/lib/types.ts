// Shared domain types used by the database schema, the curriculum content
// files, the learning engine and both academies.

export type Role = "student" | "instructor" | "admin";

export type ProgressStatus =
  | "not_started"
  | "in_progress"
  | "completed"
  | "needs_improvement"
  | "mastered";

export type CodeLanguage = "javascript" | "json" | "sql" | "bash" | "html";

export interface CodeExample {
  title?: string;
  language: CodeLanguage;
  code: string;
  /** Line-by-line or step-by-step explanation of what the code does. */
  explanation?: string[];
  /** Whether the example can be sent to the sandbox playground. */
  runnable?: boolean;
}

export type DiagramNodeTone = "neutral" | "accent" | "warn" | "good" | "muted" | "danger";

export interface DiagramNode {
  label: string;
  note?: string;
  tone?: DiagramNodeTone;
}

export interface DiagramSpec {
  kind: "flow" | "cycle" | "layers" | "compare" | "sequence";
  title: string;
  nodes: DiagramNode[];
  caption?: string;
}

export type CalloutTone = "tip" | "warning" | "mistake" | "realworld" | "note";

export interface QuestionBase {
  id: string;
  prompt: string;
  /** Shown after answering. Explains the reasoning, not only the answer. */
  explanation: string;
  /** Shown when the learner answers incorrectly. */
  hint?: string;
  points?: number;
  /** Optional code shown with the question. */
  snippet?: string;
}

export type Question =
  | (QuestionBase & { type: "mcq"; options: string[]; answer: number })
  | (QuestionBase & { type: "truefalse"; answer: boolean })
  | (QuestionBase & { type: "predict"; code: string; options: string[]; answer: number })
  | (QuestionBase & { type: "complete"; starter: string; answer: string; accepted?: string[] })
  | (QuestionBase & { type: "debug"; code: string; options: string[]; answer: number })
  | (QuestionBase & { type: "order"; lines: string[]; answer: number[] })
  | (QuestionBase & { type: "short"; accepted: string[] })
  | (QuestionBase & { type: "code"; exerciseSlug: string });

export interface TestCase {
  name: string;
  /** Expression evaluated in the learner scope, e.g. `add(2, 3) === 5`. */
  code?: string;
  /** When present the expression result must deep-equal this value. */
  expected?: unknown;
  stdoutIncludes?: string;
  stdoutEquals?: string;
  hidden?: boolean;
  message?: string;
}

export type ExerciseMode =
  | "build"
  | "repair"
  | "debug"
  | "terminal"
  | "puzzle"
  | "query";

export interface ExerciseSpec {
  slug: string;
  title: string;
  kind: "js" | "node" | "sql";
  mode: ExerciseMode;
  instructions: string;
  starterCode: string;
  solutionCode: string;
  hints: string[];
  tests: TestCase[];
  points: number;
  explanation: string;
  /** For SQL exercises: explicit expected rows (otherwise derived from solutionCode). */
  expectedRows?: unknown[][];
}

export type Block =
  | { type: "text"; heading?: string; body: string }
  | { type: "code"; example: CodeExample }
  | { type: "steps"; title: string; steps: { title: string; body: string; code?: string }[] }
  | { type: "diagram"; diagram: DiagramSpec }
  | { type: "callout"; tone: CalloutTone; title: string; body: string }
  | { type: "useCases"; title?: string; items: { title: string; body: string }[] }
  | { type: "question"; question: Question }
  | { type: "exercise"; exerciseSlug: string }
  | { type: "review"; title?: string; items: { q: string; a: string }[] };

export type RegionProp =
  | "trees"
  | "pylons"
  | "gears"
  | "crates"
  | "towers"
  | "servers"
  | "crystals"
  | "pipes"
  | "beacons"
  | "clouds"
  | "screens"
  | "rocks"
  | "flags"
  | "peaks";

export interface RegionTheme {
  ground: string;
  groundAlt: string;
  path: string;
  accent: string;
  water: string;
  prop: RegionProp;
}

export interface RegionSpec {
  slug: string;
  name: string;
  tagline: string;
  theme: RegionTheme;
  mentor: { name: string; role: string; color: string };
  /** Coordinates of the region entrance on the world map (0-1 fractions). */
  world: { x: number; y: number };
}

export interface Avatar {
  skin: string;
  hair: string;
  hairStyle: "short" | "spiky" | "long" | "bun";
  outfit: string;
  accent: string;
  accessory: "none" | "glasses" | "headset" | "cap";
}

export interface UserSettings {
  sound: boolean;
  animations: boolean;
  timeChallenges: boolean;
}

export interface GameInventoryItem {
  id: string;
  name: string;
  kind: "outfit" | "title" | "key" | "trophy";
}

export interface GamePosition {
  scene: "world" | "region";
  region: string;
  x: number;
  y: number;
}

export type QuestStepKind =
  | "talk"
  | "learn"
  | "inspect"
  | "answer"
  | "challenge"
  | "repair"
  | "assess";

export interface QuestStep {
  key: string;
  kind: QuestStepKind;
  title: string;
}

export interface QuestStory {
  mentor: string;
  briefing: string[];
  success: string;
  failHint: string;
}

export interface AchievementCriteria {
  type:
    | "lessons_completed"
    | "module_completed"
    | "streak"
    | "perfect_assessment"
    | "exercises_passed"
    | "capstone"
    | "level"
    | "boss"
    | "first_exercise"
    | "first_lesson";
  count?: number;
  moduleSlug?: string;
}

export interface AssignmentKindSpec {
  lessonSlugs: string[];
  moduleSlug?: string | null;
  assessmentSlug?: string | null;
}

export type AssessmentKind = "lesson" | "module" | "final";
export type LessonKind = "topic" | "practical" | "assessment";
