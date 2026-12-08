import type { Question } from "./types.ts";

export interface GradeResult {
  questionId: string;
  correct: boolean;
  earned: number;
  points: number;
  feedback: string;
  hint?: string;
}

export interface AssessmentGrade {
  score: number;
  earned: number;
  total: number;
  passed: boolean;
  results: GradeResult[];
}

function normaliseCode(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, " ")
    .replace(/^[`"']+|[`"';]+$/g, "")
    .trim();
}

function matchesAccepted(answer: string, accepted: string[]): boolean {
  const a = normaliseCode(answer);
  const aLower = a.toLowerCase();
  return accepted.some((candidate) => {
    const c = normaliseCode(candidate);
    return c === a || c.toLowerCase() === aLower;
  });
}

export function gradeQuestion(
  question: Question,
  answer: unknown,
  codeResults: Record<string, boolean> = {}
): GradeResult {
  const points = question.points ?? 10;
  let correct = false;

  switch (question.type) {
    case "mcq":
    case "predict":
    case "debug":
      correct = typeof answer === "number" && answer === question.answer;
      break;
    case "truefalse":
      correct = typeof answer === "boolean" && answer === question.answer;
      break;
    case "order": {
      correct =
        Array.isArray(answer) &&
        answer.length === question.answer.length &&
        question.answer.every((v, i) => answer[i] === v);
      break;
    }
    case "complete":
      correct = typeof answer === "string" && matchesAccepted(answer, [question.answer, ...(question.accepted ?? [])]);
      break;
    case "short": {
      const text = typeof answer === "string" ? answer.toLowerCase() : "";
      correct = text.trim().length > 0 && question.accepted.some((k) => text.includes(k.toLowerCase()));
      break;
    }
    case "code":
      correct = codeResults[question.exerciseSlug] === true;
      break;
  }

  return {
    questionId: question.id,
    correct,
    earned: correct ? points : 0,
    points,
    feedback: question.explanation,
    hint: correct ? undefined : question.hint,
  };
}

export function gradeAssessment(
  questions: Question[],
  answers: Record<string, unknown>,
  passScore: number,
  codeResults: Record<string, boolean> = {}
): AssessmentGrade {
  const results = questions.map((q) => gradeQuestion(q, answers[q.id], codeResults));
  const total = results.reduce((sum, r) => sum + r.points, 0);
  const earned = results.reduce((sum, r) => sum + r.earned, 0);
  const score = total === 0 ? 0 : Math.round((earned / total) * 100);
  return { score, earned, total, passed: score >= passScore, results };
}

export function levelForXp(xp: number): number {
  return 1 + Math.floor(Math.sqrt(Math.max(0, xp) / 120));
}

export function xpForLevel(level: number): number {
  return (level - 1) * (level - 1) * 120;
}
