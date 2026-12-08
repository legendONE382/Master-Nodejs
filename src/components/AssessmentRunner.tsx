"use client";

import { useState } from "react";
import { CheckCircle2, CircleAlert, RefreshCw } from "lucide-react";
import { QuestionBody } from "./QuestionCard";
import { apiFetch } from "@/lib/client";
import type { ProgressStatus, Question } from "@/lib/types";

interface AttemptResponse {
  score: number;
  passed: boolean;
  passScore: number;
  results: { questionId: string; correct: boolean; feedback: string; hint?: string; earned: number; points: number }[];
  firstPass: boolean;
  status: ProgressStatus | null;
  newAchievements: string[];
}

interface AssessmentRunnerProps {
  slug: string;
  title: string;
  questions: Question[];
  passScore: number;
  bestScore: number | null;
  onCompleted?: (result: AttemptResponse) => void;
}

export function AssessmentRunner({
  slug,
  title,
  questions,
  passScore,
  bestScore,
  onCompleted,
}: AssessmentRunnerProps) {
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AttemptResponse | null>(null);

  const answeredCount = questions.filter((q) => {
    const a = answers[q.id];
    if (q.type === "code") return true;
    return a !== undefined && a !== "";
  }).length;

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const data = await apiFetch<AttemptResponse>(`/api/assessments/${slug}/attempt`, {
        method: "POST",
        body: JSON.stringify({ answers }),
      });
      setResult(data);
      onCompleted?.(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function retry() {
    setResult(null);
    setAnswers({});
  }

  return (
    <section className="card p-4 md:p-6" id="assessment">
      <header className="border-b border-[var(--border)] pb-4 mb-5">
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <span className="badge badge-accent">Completion assessment</span>
          <span className="badge">Pass mark {passScore}%</span>
          {bestScore !== null && <span className="badge">Best so far {bestScore}%</span>}
        </div>
        <h2 className="font-display text-2xl">{title}</h2>
        <p className="text-sm text-[var(--muted)] mt-1">
          {questions.length} question{questions.length === 1 ? "" : "s"}. Your attempt is saved to your learning
          record. You can retake it whenever you like.
        </p>
      </header>

      <ol className="space-y-5">
        {questions.map((question, index) => {
          const graded = result?.results.find((r) => r.questionId === question.id);
          return (
            <li key={question.id} className="space-y-2">
              <div className="flex items-start gap-2">
                <span className="badge mt-0.5">{index + 1}</span>
                <p className="font-medium">{question.prompt}</p>
              </div>
              <QuestionBody
                question={question}
                answer={answers[question.id]}
                onChange={(value) => setAnswers((prev) => ({ ...prev, [question.id]: value }))}
                disabled={Boolean(result)}
              />
              {graded && (
                <div
                  className={`rounded-[var(--radius)] p-3 text-sm ${
                    graded.correct ? "bg-[var(--accent-soft)]" : "bg-[var(--danger-soft)]"
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-semibold mb-1">
                    {graded.correct ? (
                      <CheckCircle2 className="w-4 h-4 text-[var(--accent)]" />
                    ) : (
                      <CircleAlert className="w-4 h-4 text-[var(--danger)]" />
                    )}
                    {graded.correct ? "Correct" : "Not correct"} · {graded.earned}/{graded.points}
                  </div>
                  <p>{graded.feedback}</p>
                  {!graded.correct && graded.hint && <p className="mt-1 text-[var(--warn)]">Hint: {graded.hint}</p>}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {error && <p className="mt-4 text-sm text-[var(--danger)]">{error}</p>}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {!result ? (
          <button type="button" className="btn btn-primary" onClick={submit} disabled={busy || answeredCount === 0}>
            {busy ? "Marking…" : "Submit assessment"}
          </button>
        ) : (
          <button type="button" className="btn btn-secondary" onClick={retry}>
            <RefreshCw className="w-4 h-4" />
            Retake
          </button>
        )}
        {!result && (
          <span className="text-sm text-[var(--muted)]">
            {answeredCount} of {questions.length} answered
          </span>
        )}
      </div>

      {result && (
        <div
          className={`mt-5 rounded-[var(--radius)] p-4 border ${
            result.passed
              ? "border-[var(--accent)] bg-[var(--accent-soft)]"
              : "border-[var(--warn)] bg-[var(--warn-soft)]"
          }`}
          role="status"
        >
          <p className="font-display text-xl">
            {result.passed ? "Passed" : "Not passed yet"} · {result.score}%
          </p>
          <p className="text-sm mt-1">
            {result.passed
              ? result.status === "mastered"
                ? "Lesson mastered: every check correct and every exercise passed."
                : "Lesson completed. Your progress is saved in both academies."
              : `You need ${result.passScore}% to pass. Read the explanations above, revisit the lesson and try again.`}
          </p>
          {result.newAchievements.length > 0 && (
            <p className="text-sm mt-2 font-medium">
              New achievement{result.newAchievements.length > 1 ? "s" : ""} earned: {result.newAchievements.join(", ")}.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
