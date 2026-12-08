"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Gamepad2, Presentation, CheckCircle2 } from "lucide-react";
import { BlockRenderer } from "./BlockRenderer";
import { QuestionCard } from "./QuestionCard";
import { CodePlayground, type PlaygroundExercise } from "./CodePlayground";
import { AssessmentRunner } from "./AssessmentRunner";
import type { Block, ProgressStatus, Question, Role } from "@/lib/types";

interface LessonEngineProps {
  lesson: {
    slug: string;
    title: string;
    summary: string;
    objectives: string[];
    content: Block[];
    kind: "topic" | "practical" | "assessment";
    estimatedMinutes: number;
  };
  module: { slug: string; title: string; regionName: string };
  exercises: PlaygroundExercise[];
  assessment: { slug: string; title: string; questions: Question[]; passScore: number } | null;
  status: ProgressStatus;
  bestScore: number | null;
  savedCode: Record<string, string>;
  previous: { slug: string; title: string } | null;
  next: { slug: string; title: string; unlocked: boolean } | null;
  role: Role;
  allowTimed: boolean;
  questSlug: string | null;
}

const STATUS_LABEL: Record<ProgressStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  completed: "Completed",
  needs_improvement: "Needs improvement",
  mastered: "Mastered",
};

export function LessonEngine({
  lesson,
  module,
  exercises,
  assessment,
  status: initialStatus,
  bestScore,
  savedCode,
  previous,
  next,
  role,
  allowTimed,
  questSlug,
}: LessonEngineProps) {
  const [status, setStatus] = useState<ProgressStatus>(initialStatus);
  const [score, setScore] = useState<number | null>(bestScore);
  const sent = useRef(0);

  useEffect(() => {
    const startedAt = Date.now();
    sent.current = 0;
    const send = (seconds: number) => {
      sent.current += seconds;
      fetch("/api/progress", {
        method: "POST",
        headers: { "content-type": "application/json", "x-requested-with": "cmn" },
        body: JSON.stringify({ lessonSlug: lesson.slug, seconds }),
        keepalive: true,
      }).catch(() => undefined);
    };
    send(0);
    const interval = window.setInterval(() => send(60), 60_000);
    return () => {
      window.clearInterval(interval);
      const elapsed = Math.round((Date.now() - startedAt) / 1000) - sent.current;
      if (elapsed > 5) send(elapsed);
    };
  }, [lesson.slug]);

  const exerciseBySlug = useMemo(() => new Map(exercises.map((e) => [e.slug, e])), [exercises]);
  const staff = role === "instructor" || role === "admin";
  const done = status === "completed" || status === "mastered";

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-6 md:py-10 space-y-8">
      <header className="space-y-4">
        <nav className="text-sm text-[var(--muted)] flex flex-wrap items-center gap-2">
          <Link href="/academy" className="hover:underline">
            Academy
          </Link>
          <span>/</span>
          <Link href={`/academy/modules/${module.slug}`} className="hover:underline">
            {module.title}
          </Link>
        </nav>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`badge ${done ? "badge-accent" : status === "needs_improvement" ? "badge-danger" : ""}`}>
            {STATUS_LABEL[status]}
          </span>
          {score !== null && <span className="badge">Best score {score}%</span>}
          <span className="badge">About {lesson.estimatedMinutes} min</span>
          {lesson.kind === "practical" && <span className="badge badge-info">Practical</span>}
        </div>
        <h1 className="font-display text-3xl sm:text-4xl leading-tight">{lesson.title}</h1>
        <p className="text-lg text-[var(--muted)]">{lesson.summary}</p>
        <div className="flex flex-wrap gap-2">
          {questSlug && (
            <Link href={`/game?quest=${questSlug}`} className="btn btn-secondary btn-sm">
              <Gamepad2 className="w-4 h-4" />
              Play this mission
            </Link>
          )}
          {staff && (
            <Link href={`/academy/present/${lesson.slug}`} className="btn btn-secondary btn-sm">
              <Presentation className="w-4 h-4" />
              Teach this lesson
            </Link>
          )}
        </div>
        {lesson.objectives.length > 0 && (
          <section className="card p-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-2">
              What you will be able to do
            </h2>
            <ul className="space-y-1.5">
              {lesson.objectives.map((objective, index) => (
                <li key={index} className="flex gap-2 text-sm">
                  <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                  <span>{objective}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </header>

      <BlockRenderer
        blocks={lesson.content}
        renderQuestion={(question, index) => <QuestionCard question={question} index={index} />}
        renderExercise={(slug) => {
          const exercise = exerciseBySlug.get(slug);
          if (!exercise) return null;
          return (
            <CodePlayground
              exercise={exercise}
              savedCode={savedCode[slug] ?? null}
              allowTimed={allowTimed}
            />
          );
        }}
      />

      {assessment && assessment.questions.length > 0 && (
        <AssessmentRunner
          slug={assessment.slug}
          title={assessment.title}
          questions={assessment.questions}
          passScore={assessment.passScore}
          bestScore={score}
          onCompleted={(result) => {
            setScore((current) => Math.max(current ?? 0, result.score));
            if (result.status) setStatus(result.status);
          }}
        />
      )}

      <nav className="flex flex-col sm:flex-row gap-3 justify-between border-t border-[var(--border)] pt-6">
        {previous ? (
          <Link href={`/academy/lessons/${previous.slug}`} className="btn btn-secondary">
            <ArrowLeft className="w-4 h-4" />
            {previous.title}
          </Link>
        ) : (
          <span />
        )}
        {next &&
          (next.unlocked ? (
            <Link href={`/academy/lessons/${next.slug}`} className="btn btn-primary">
              {next.title}
              <ArrowRight className="w-4 h-4" />
            </Link>
          ) : (
            <span className="btn btn-secondary opacity-60 cursor-not-allowed" aria-disabled>
              Pass this lesson to unlock: {next.title}
            </span>
          ))}
      </nav>
    </article>
  );
}
