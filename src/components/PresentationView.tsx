"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Maximize2, Minimize2, NotebookPen, Sun, Moon } from "lucide-react";
import { CodeBlock } from "./CodeBlock";
import { Diagram } from "./Diagram";
import { RichText } from "./RichText";
import { CodePlayground, type PlaygroundExercise } from "./CodePlayground";
import type { Block, DiagramSpec, Question } from "@/lib/types";

interface PresentationProps {
  lesson: {
    slug: string;
    title: string;
    summary: string;
    objectives: string[];
    content: Block[];
    instructorNotes: string;
    kind: string;
  };
  module: { slug: string; title: string; order: number; regionName: string };
  exercises: PlaygroundExercise[];
  assessmentQuestions: Question[];
  previous: { slug: string; title: string } | null;
  next: { slug: string; title: string } | null;
  /** Staff-only notes are only sent to instructors and administrators. */
  showNotes: boolean;
}

type Slide =
  | { kind: "title" }
  | { kind: "text"; heading?: string; body: string }
  | { kind: "code"; title?: string; language: Block extends { type: "code" } ? never : string; code: string; explanation: string[] }
  | { kind: "diagram"; diagram: DiagramSpec }
  | { kind: "steps"; title: string; steps: { title: string; body: string; code?: string }[] }
  | { kind: "callout"; tone: string; title: string; body: string }
  | { kind: "useCases"; items: { title: string; body: string }[] }
  | { kind: "question"; question: Question }
  | { kind: "exercise"; exercise: PlaygroundExercise }
  | { kind: "assessment" }
  | { kind: "recap" };

export function PresentationView({
  lesson,
  module,
  exercises,
  assessmentQuestions,
  previous,
  next,
  showNotes,
}: PresentationProps) {
  const slides = useMemo<Slide[]>(() => {
    const list: Slide[] = [{ kind: "title" }];
    const exerciseBySlug = new Map(exercises.map((e) => [e.slug, e]));
    for (const block of lesson.content) {
      switch (block.type) {
        case "text":
          list.push({ kind: "text", heading: block.heading, body: block.body });
          break;
        case "code":
          list.push({
            kind: "code",
            title: block.example.title,
            language: block.example.language,
            code: block.example.code,
            explanation: block.example.explanation ?? [],
          });
          break;
        case "diagram":
          list.push({ kind: "diagram", diagram: block.diagram });
          break;
        case "steps":
          list.push({ kind: "steps", title: block.title, steps: block.steps });
          break;
        case "callout":
          list.push({ kind: "callout", tone: block.tone, title: block.title, body: block.body });
          break;
        case "useCases":
          list.push({ kind: "useCases", items: block.items });
          break;
        case "question":
          list.push({ kind: "question", question: block.question });
          break;
        case "exercise": {
          const exercise = exerciseBySlug.get(block.exerciseSlug);
          if (exercise) list.push({ kind: "exercise", exercise });
          break;
        }
        case "review":
          list.push({ kind: "text", heading: block.title ?? "Review", body: block.items.map((i) => `- **${i.q}** ${i.a}`).join("\n\n") });
          break;
      }
    }
    if (assessmentQuestions.length) list.push({ kind: "assessment" });
    list.push({ kind: "recap" });
    return list;
  }, [lesson.content, exercises, assessmentQuestions.length]);

  const [index, setIndex] = useState(0);
  const [reveal, setReveal] = useState(0);
  const [hideChrome, setHideChrome] = useState(false);
  const [notesOpen, setNotesOpen] = useState(showNotes);
  const [dark, setDark] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  const slide = slides[index];
  const stepsForSlide = slide.kind === "code" ? slide.explanation.length : slide.kind === "question" ? 1 : 0;

  const goNext = useCallback(() => {
    if (reveal < stepsForSlide) {
      setReveal((r) => r + 1);
      return;
    }
    setReveal(0);
    setIndex((i) => Math.min(slides.length - 1, i + 1));
  }, [reveal, stepsForSlide, slides.length]);

  const goPrevious = useCallback(() => {
    if (reveal > 0) {
      setReveal((r) => r - 1);
      return;
    }
    setReveal(0);
    setIndex((i) => Math.max(0, i - 1));
  }, [reveal]);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => undefined);
      setFullscreen(false);
    } else {
      document.documentElement.requestFullscreen().catch(() => undefined);
      setFullscreen(true);
    }
  }, []);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.closest(".cm-editor"))) return;
      switch (event.key) {
        case "ArrowRight":
        case "ArrowDown":
        case " ":
        case "PageDown":
          event.preventDefault();
          goNext();
          break;
        case "ArrowLeft":
        case "ArrowUp":
        case "PageUp":
          event.preventDefault();
          goPrevious();
          break;
        case "Home":
          setIndex(0);
          setReveal(0);
          break;
        case "End":
          setIndex(slides.length - 1);
          setReveal(0);
          break;
        case "h":
        case "H":
          setHideChrome((v) => !v);
          break;
        case "n":
        case "N":
          if (showNotes) setNotesOpen((v) => !v);
          break;
        case "f":
        case "F":
          toggleFullscreen();
          break;
        case "t":
        case "T":
          setDark((v) => !v);
          break;
        default:
          break;
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [goNext, goPrevious, showNotes, slides.length, toggleFullscreen]);

  const shell = dark
    ? "bg-[#0b0f14] text-[#f3f5f8]"
    : "bg-[#fbfaf6] text-[#14181f]";
  const muted = dark ? "text-[#9aa5b4]" : "text-[#59616e]";
  const panel = dark ? "bg-[#131a23] border-[#26303d]" : "bg-white border-[#e0dccf]";

  return (
    <div className={`min-h-screen flex flex-col ${shell}`}>
      {!hideChrome && (
        <header className={`flex items-center gap-3 px-4 py-2.5 border-b ${dark ? "border-[#26303d]" : "border-[#e0dccf]"}`}>
          <Link href={`/academy/lessons/${lesson.slug}`} className="text-sm font-medium hover:underline">
            Exit
          </Link>
          <span className={`text-sm ${muted} truncate`}>
            {module.title} · {lesson.title}
          </span>
          <div className="ml-auto flex items-center gap-1">
            <button type="button" className="btn btn-ghost btn-sm" onClick={goPrevious} aria-label="Previous step">
              <ArrowLeft className="w-4 h-4" />
            </button>
            <span className={`text-sm font-mono px-2 ${muted}`}>
              {index + 1}/{slides.length}
            </span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={goNext} aria-label="Next step">
              <ArrowRight className="w-4 h-4" />
            </button>
            {showNotes && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setNotesOpen((v) => !v)} aria-pressed={notesOpen}>
                <NotebookPen className="w-4 h-4" />
                <span className="hidden sm:inline">Notes</span>
              </button>
            )}
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDark((v) => !v)} aria-label="Toggle theme">
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setHideChrome(true)} aria-label="Hide interface">
              <EyeOff className="w-4 h-4" />
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={toggleFullscreen} aria-label="Full screen">
              {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </header>
      )}

      {hideChrome && (
        <button
          type="button"
          onClick={() => setHideChrome(false)}
          className="fixed top-3 right-3 z-30 btn btn-secondary btn-sm opacity-40 hover:opacity-100"
        >
          <Eye className="w-4 h-4" />
          Show controls
        </button>
      )}

      <div className="flex-1 grid lg:grid-cols-[1fr_auto]">
        <main className="flex items-center justify-center px-6 sm:px-12 py-8">
          <div className="w-full max-w-[1400px]">
            {slide.kind === "title" && (
              <div className="space-y-6">
                <p className={`text-sm uppercase tracking-[0.2em] ${muted}`}>
                  Module {module.order} · {module.regionName}
                </p>
                <h1 className="font-display text-4xl sm:text-6xl lg:text-7xl leading-[1.05]">{lesson.title}</h1>
                <p className={`text-xl sm:text-2xl max-w-3xl ${muted}`}>{lesson.summary}</p>
                {lesson.objectives.length > 0 && (
                  <ul className="space-y-2 pt-4">
                    {lesson.objectives.map((objective, i) => (
                      <li key={i} className="text-lg sm:text-xl flex gap-3">
                        <span className="font-mono text-[var(--accent)]">{i + 1}.</span>
                        <span>{objective}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {slide.kind === "text" && (
              <div className="space-y-4">
                {slide.heading && <h2 className="font-display text-3xl sm:text-5xl">{slide.heading}</h2>}
                <div className="lesson-prose text-xl sm:text-2xl leading-relaxed [&_code]:text-lg">
                  <RichText text={slide.body} />
                </div>
              </div>
            )}

            {slide.kind === "code" && (
              <div className="space-y-5">
                {slide.title && <h2 className="font-display text-2xl sm:text-4xl">{slide.title}</h2>}
                <CodeBlock code={slide.code} language={slide.language as never} size="lg" />
                {slide.explanation.length > 0 && (
                  <ol className="space-y-3">
                    {slide.explanation.slice(0, reveal).map((line, i) => (
                      <li key={i} className="flex gap-3 text-lg sm:text-xl">
                        <span className="font-mono text-[var(--accent)] shrink-0">{i + 1}</span>
                        <span>{line}</span>
                      </li>
                    ))}
                    {reveal < slide.explanation.length && (
                      <li className={`text-sm ${muted}`}>Press → or space to reveal the next explanation.</li>
                    )}
                  </ol>
                )}
              </div>
            )}

            {slide.kind === "diagram" && <Diagram diagram={slide.diagram} large />}

            {slide.kind === "steps" && (
              <div className="space-y-4">
                <h2 className="font-display text-3xl sm:text-5xl">{slide.title}</h2>
                <ol className="space-y-4">
                  {slide.steps.map((step, i) => (
                    <li key={i} className={`border rounded-[var(--radius)] p-4 ${panel}`}>
                      <div className="text-xl sm:text-2xl font-semibold">
                        <span className="font-mono text-[var(--accent)] mr-2">{i + 1}</span>
                        {step.title}
                      </div>
                      <div className="lesson-prose text-lg sm:text-xl">
                        <RichText text={step.body} />
                      </div>
                      {step.code && <CodeBlock code={step.code} language="bash" size="md" showLineNumbers={false} />}
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {slide.kind === "callout" && (
              <div className={`border-l-8 rounded-[var(--radius)] p-6 ${panel}`}>
                <p className={`text-sm uppercase tracking-wider ${muted}`}>{slide.tone}</p>
                <h2 className="font-display text-3xl sm:text-4xl mt-1">{slide.title}</h2>
                <div className="lesson-prose text-xl sm:text-2xl mt-3">
                  <RichText text={slide.body} />
                </div>
              </div>
            )}

            {slide.kind === "useCases" && (
              <div className="space-y-4">
                <h2 className="font-display text-3xl sm:text-5xl">Where this is used</h2>
                <div className="grid gap-4 sm:grid-cols-3">
                  {slide.items.map((item, i) => (
                    <div key={i} className={`border rounded-[var(--radius)] p-4 ${panel}`}>
                      <h3 className="font-semibold text-xl">{item.title}</h3>
                      <p className={`text-lg mt-2 ${muted}`}>{item.body}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {slide.kind === "question" && (
              <div className="space-y-5">
                <p className={`text-sm uppercase tracking-wider ${muted}`}>Knowledge check</p>
                <h2 className="font-display text-3xl sm:text-4xl">{slide.question.prompt}</h2>
                {"code" in slide.question && slide.question.code && (
                  <CodeBlock code={slide.question.code} size="lg" />
                )}
                {"options" in slide.question && slide.question.options && (
                  <ul className="space-y-3">
                    {slide.question.options.map((option, i) => {
                      const correct =
                        reveal > 0 &&
                        (("answer" in slide.question && slide.question.answer === i) ||
                          (slide.question.type === "truefalse" && slide.question.answer === (i === 0)));
                      return (
                        <li
                          key={i}
                          className={`border rounded-[var(--radius)] p-4 text-xl flex gap-3 ${panel} ${
                            correct ? "border-[var(--accent)] ring-2 ring-[var(--accent)]" : ""
                          }`}
                        >
                          <span className="font-mono">{String.fromCharCode(65 + i)}</span>
                          <span>{option}</span>
                        </li>
                      );
                    })}
                  </ul>
                )}
                {reveal > 0 && (
                  <p className="text-xl border-l-4 border-[var(--accent)] pl-4">{slide.question.explanation}</p>
                )}
                {reveal === 0 && <p className={`text-sm ${muted}`}>Press → to reveal the answer.</p>}
              </div>
            )}

            {slide.kind === "exercise" && (
              <div className="space-y-4">
                <h2 className="font-display text-3xl sm:text-4xl">{slide.exercise.title}</h2>
                <CodePlayground exercise={slide.exercise} height={320} compact />
              </div>
            )}

            {slide.kind === "assessment" && (
              <div className="space-y-4">
                <h2 className="font-display text-3xl sm:text-5xl">Completion assessment</h2>
                <ol className="space-y-3">
                  {assessmentQuestions.map((q, i) => (
                    <li key={q.id} className={`border rounded-[var(--radius)] p-4 ${panel}`}>
                      <p className="text-xl">
                        <span className="font-mono text-[var(--accent)] mr-2">{i + 1}.</span>
                        {q.prompt}
                      </p>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {slide.kind === "recap" && (
              <div className="space-y-6">
                <h2 className="font-display text-4xl sm:text-6xl">Recap</h2>
                <ul className="space-y-2 text-xl sm:text-2xl">
                  {lesson.objectives.map((objective, i) => (
                    <li key={i}>• {objective}</li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-3 pt-4">
                  {previous && (
                    <Link href={`/academy/present/${previous.slug}`} className="btn btn-secondary btn-lg">
                      <ArrowLeft className="w-4 h-4" />
                      {previous.title}
                    </Link>
                  )}
                  {next && (
                    <Link href={`/academy/present/${next.slug}`} className="btn btn-primary btn-lg">
                      {next.title}
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>
        </main>

        {showNotes && notesOpen && !hideChrome && (
          <aside className={`border-t lg:border-t-0 lg:border-l lg:w-80 p-4 overflow-y-auto ${panel}`}>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-2">Instructor notes</h2>
            <p className="text-sm leading-relaxed">{lesson.instructorNotes || "No notes for this lesson."}</p>
            <div className="mt-6 text-xs text-[var(--muted)] space-y-1">
              <p className="font-semibold">Keyboard</p>
              <p>→ / space: next step or slide</p>
              <p>←: previous</p>
              <p>F: full screen · H: hide controls</p>
              <p>N: notes · T: theme</p>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
