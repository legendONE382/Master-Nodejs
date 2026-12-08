import type {
  Block,
  CodeLanguage,
  DiagramSpec,
  ExerciseMode,
  ExerciseSpec,
  Question,
  RegionSpec,
  TestCase,
} from "../lib/types.ts";

export interface TopicSpec {
  slug: string;
  title: string;
  summary: string;
  objectives: string[];
  /** Paragraphs of teaching text (markdown-lite). */
  text: string[];
  code?: {
    title?: string;
    language?: CodeLanguage;
    code: string;
    explanation: string[];
    runnable?: boolean;
  };
  diagram?: DiagramSpec;
  steps?: { title: string; body: string; code?: string }[];
  useCases?: { title: string; body: string }[];
  mistake?: { title: string; body: string };
  checks: Q[];
  exercise?: ExerciseSpec;
  review?: { q: string; a: string }[];
  notes?: string;
  minutes?: number;
  quest?: { title?: string; briefing: string[]; success: string; failHint?: string };
}

export interface ModuleSpec {
  slug: string;
  title: string;
  description: string;
  order: number;
  region: RegionSpec;
  topics: TopicSpec[];
  practical: TopicSpec;
  assessment: { title: string; questions: Q[]; passScore?: number };
}

type Q = Question extends infer T ? (T extends Question ? Omit<T, "id"> : never) : never;

export const mcq = (
  prompt: string,
  options: string[],
  answer: number,
  explanation: string,
  hint?: string,
  snippet?: string
): Q => ({ type: "mcq", prompt, options, answer, explanation, hint, snippet });

export const tf = (prompt: string, answer: boolean, explanation: string, hint?: string): Q => ({
  type: "truefalse",
  prompt,
  answer,
  explanation,
  hint,
});

export const predict = (
  prompt: string,
  code: string,
  options: string[],
  answer: number,
  explanation: string,
  hint?: string
): Q => ({ type: "predict", prompt, code, options, answer, explanation, hint });

export const complete = (
  prompt: string,
  starter: string,
  answer: string,
  explanation: string,
  hint?: string,
  accepted?: string[]
): Q => ({ type: "complete", prompt, starter, answer, explanation, hint, accepted });

export const debug = (
  prompt: string,
  code: string,
  options: string[],
  answer: number,
  explanation: string,
  hint?: string
): Q => ({ type: "debug", prompt, code, options, answer, explanation, hint });

export const order = (
  prompt: string,
  lines: string[],
  answer: number[],
  explanation: string,
  hint?: string
): Q => ({ type: "order", prompt, lines, answer, explanation, hint });

export const short = (prompt: string, accepted: string[], explanation: string, hint?: string): Q => ({
  type: "short",
  prompt,
  accepted,
  explanation,
  hint,
});

export const test = (
  name: string,
  code: string,
  expected?: unknown,
  extra: Partial<TestCase> = {}
): TestCase => ({ name, code, ...(expected === undefined ? {} : { expected }), ...extra });

export const prints = (name: string, value: string, message?: string): TestCase => ({
  name,
  stdoutIncludes: value,
  ...(message ? { message } : {}),
});

export const ex = (
  slug: string,
  title: string,
  mode: ExerciseMode,
  instructions: string,
  starterCode: string,
  solutionCode: string,
  tests: TestCase[],
  hints: string[],
  explanation: string,
  points = 20,
  kind: "js" | "node" | "sql" = "js"
): ExerciseSpec => ({
  slug,
  title,
  kind,
  mode,
  instructions,
  starterCode,
  solutionCode,
  hints,
  tests,
  points,
  explanation,
});

export const topic = (
  slug: string,
  title: string,
  summary: string,
  spec: Omit<TopicSpec, "slug" | "title" | "summary">
): TopicSpec => ({ slug, title, summary, ...spec });

export function buildBlocks(t: TopicSpec): Block[] {
  const blocks: Block[] = [];
  for (const body of t.text) blocks.push({ type: "text", body });
  if (t.diagram) blocks.push({ type: "diagram", diagram: t.diagram });
  if (t.code) {
    blocks.push({
      type: "code",
      example: {
        title: t.code.title,
        language: t.code.language ?? "javascript",
        code: t.code.code,
        explanation: t.code.explanation,
        runnable: t.code.runnable ?? true,
      },
    });
  }
  if (t.steps) blocks.push({ type: "steps", title: "Step by step", steps: t.steps });
  if (t.useCases) blocks.push({ type: "useCases", title: "Where this is used in real projects", items: t.useCases });
  if (t.mistake) blocks.push({ type: "callout", tone: "mistake", title: t.mistake.title, body: t.mistake.body });
  t.checks.forEach((question, i) =>
    blocks.push({ type: "question", question: { ...question, id: `${t.slug}-q${i + 1}` } as Question })
  );
  if (t.exercise) blocks.push({ type: "exercise", exerciseSlug: t.exercise.slug });
  if (t.review) blocks.push({ type: "review", title: "Review questions", items: t.review });
  return blocks;
}

/** Lesson assessment = knowledge checks plus the practical exercise, when present. */
export function lessonQuestions(t: TopicSpec): Question[] {
  const questions = t.checks.map((q, i) => ({ ...q, id: `${t.slug}-q${i + 1}` }) as Question);
  if (t.exercise) {
    questions.push({
      id: `${t.slug}-code`,
      type: "code",
      prompt: `Practical task: ${t.exercise.title}`,
      exerciseSlug: t.exercise.slug,
      explanation: t.exercise.explanation,
      hint: t.exercise.hints[0],
      points: Math.max(20, t.exercise.points),
    });
  }
  return questions;
}

export function questSteps(t: TopicSpec): { key: string; kind: string; title: string }[] {
  const steps: { key: string; kind: string; title: string }[] = [
    { key: "talk", kind: "talk", title: "Speak with the mentor" },
  ];
  if (t.text.length) steps.push({ key: "learn", kind: "learn", title: "Study the briefing" });
  if (t.code) steps.push({ key: "inspect", kind: "inspect", title: "Inspect the code sample" });
  if (t.checks.length) steps.push({ key: "answer", kind: "answer", title: "Answer the knowledge check" });
  if (t.exercise) {
    steps.push({
      key: "challenge",
      kind: t.exercise.mode === "repair" || t.exercise.mode === "debug" ? "repair" : "challenge",
      title: t.exercise.title,
    });
  }
  steps.push({ key: "assess", kind: "assess", title: "Mission assessment" });
  return steps;
}
