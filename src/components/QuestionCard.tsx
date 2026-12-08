"use client";

import { useState } from "react";
import { CheckCircle2, CircleAlert } from "lucide-react";
import { CodeBlock } from "./CodeBlock";
import { gradeQuestion } from "@/lib/grading";
import type { Question } from "@/lib/types";

export function QuestionBody({
  question,
  answer,
  onChange,
  disabled = false,
}: {
  question: Question;
  answer: unknown;
  onChange: (value: unknown) => void;
  disabled?: boolean;
}) {
  if (question.type === "mcq" || question.type === "predict" || question.type === "debug") {
    return (
      <div className="space-y-2">
        {question.type !== "mcq" && <CodeBlock code={question.code} size="sm" />}
        {question.type === "mcq" && question.snippet && <CodeBlock code={question.snippet} size="sm" />}
        <div role="radiogroup" aria-label={question.prompt} className="space-y-1.5">
          {question.options.map((option, index) => (
            <label
              key={index}
              className={`flex gap-2.5 items-start p-2.5 border rounded-[var(--radius)] cursor-pointer text-sm ${
                answer === index
                  ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                  : "border-[var(--border)] hover:bg-[var(--surface-2)]"
              } ${disabled ? "opacity-70 cursor-default" : ""}`}
            >
              <input
                type="radio"
                name={question.id}
                className="mt-1 accent-[var(--accent)]"
                checked={answer === index}
                disabled={disabled}
                onChange={() => onChange(index)}
              />
              <span className="font-mono text-xs mt-0.5 text-[var(--muted)]">{String.fromCharCode(65 + index)}</span>
              <span>{option}</span>
            </label>
          ))}
        </div>
      </div>
    );
  }

  if (question.type === "truefalse") {
    return (
      <div className="flex gap-2">
        {[true, false].map((value) => (
          <button
            key={String(value)}
            type="button"
            disabled={disabled}
            onClick={() => onChange(value)}
            className={`btn ${answer === value ? "btn-primary" : "btn-secondary"}`}
          >
            {value ? "True" : "False"}
          </button>
        ))}
      </div>
    );
  }

  if (question.type === "order") {
    const order = Array.isArray(answer) ? (answer as number[]) : question.lines.map((_, i) => i);
    const move = (index: number, delta: number) => {
      const next = [...order];
      const target = index + delta;
      if (target < 0 || target >= next.length) return;
      [next[index], next[target]] = [next[target], next[index]];
      onChange(next);
    };
    return (
      <div className="space-y-1.5">
        {order.map((lineIndex, position) => (
          <div
            key={`${lineIndex}-${position}`}
            className="flex items-center gap-2 border border-[var(--border)] rounded-[var(--radius)] p-2"
          >
            <span className="badge">{position + 1}</span>
            <code className="font-mono text-xs flex-1 whitespace-pre-wrap">{question.lines[lineIndex]}</code>
            <button type="button" className="btn btn-sm btn-secondary" onClick={() => move(position, -1)} disabled={disabled || position === 0} aria-label="Move up">
              ↑
            </button>
            <button type="button" className="btn btn-sm btn-secondary" onClick={() => move(position, 1)} disabled={disabled || position === order.length - 1} aria-label="Move down">
              ↓
            </button>
          </div>
        ))}
      </div>
    );
  }

  if (question.type === "complete") {
    return (
      <div className="space-y-2">
        <pre className="code-surface p-3 font-mono text-sm whitespace-pre-wrap">{question.starter}</pre>
        <input
          className="input font-mono"
          placeholder="Type the missing code"
          value={typeof answer === "string" ? answer : ""}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          aria-label="Missing code"
        />
      </div>
    );
  }

  if (question.type === "short") {
    return (
      <input
        className="input"
        placeholder="Type your answer"
        value={typeof answer === "string" ? answer : ""}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Short answer"
      />
    );
  }

  return (
    <p className="text-sm text-[var(--muted)]">
      This check is satisfied by passing the coding exercise above. Submit your code, then take the assessment.
    </p>
  );
}

/** Formative knowledge check embedded in a lesson: immediate feedback, not recorded. */
export function QuestionCard({ question, index }: { question: Question; index: number }) {
  const [answer, setAnswer] = useState<unknown>(undefined);
  const [checked, setChecked] = useState(false);
  const grade = gradeQuestion(question, answer);
  const answered = answer !== undefined && answer !== "";

  return (
    <section className="card p-4 md:p-5">
      <div className="flex items-center gap-2 mb-2">
        <span className="badge badge-info">Knowledge check {index + 1}</span>
      </div>
      <p className="font-medium mb-3">{question.prompt}</p>
      <QuestionBody question={question} answer={answer} onChange={setAnswer} disabled={checked} />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {!checked ? (
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setChecked(true)} disabled={!answered}>
            Check answer
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setChecked(false);
              setAnswer(undefined);
            }}
          >
            Try again
          </button>
        )}
        {checked && (
          <span className={`text-sm flex items-center gap-1.5 ${grade.correct ? "text-[var(--accent)]" : "text-[var(--danger)]"}`}>
            {grade.correct ? <CheckCircle2 className="w-4 h-4" /> : <CircleAlert className="w-4 h-4" />}
            {grade.correct ? "Correct" : "Not yet"}
          </span>
        )}
      </div>
      {checked && (
        <div className="mt-3 card-flat p-3 text-sm space-y-1">
          <p>{grade.feedback}</p>
          {!grade.correct && grade.hint && (
            <p className="text-[var(--warn)]">Hint: {grade.hint}</p>
          )}
        </div>
      )}
    </section>
  );
}
