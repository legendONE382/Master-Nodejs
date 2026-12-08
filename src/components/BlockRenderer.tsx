import type { ReactNode } from "react";
import { CodeBlock } from "./CodeBlock";
import { Diagram } from "./Diagram";
import { RichText } from "./RichText";
import type { Block, CalloutTone, Question } from "@/lib/types";

const CALLOUT_LABEL: Record<CalloutTone, string> = {
  tip: "Tip",
  warning: "Watch out",
  mistake: "Common mistake",
  realworld: "In the real world",
  note: "Note",
};

const CALLOUT_CLASS: Record<CalloutTone, string> = {
  tip: "border-[var(--info)] bg-[var(--info-soft)]",
  warning: "border-[var(--warn)] bg-[var(--warn-soft)]",
  mistake: "border-[var(--danger)] bg-[var(--danger-soft)]",
  realworld: "border-[var(--accent)] bg-[var(--accent-soft)]",
  note: "border-[var(--border)] bg-[var(--surface-2)]",
};

interface BlockRendererProps {
  blocks: Block[];
  renderExercise?: (slug: string) => ReactNode;
  renderQuestion?: (question: Question, index: number) => ReactNode;
  /** Reveal only the first N explanation lines of each code block. */
  reveal?: number;
  codeSize?: "sm" | "md" | "lg";
  large?: boolean;
}

/** Renders structured lesson content. Shared by lessons, presentation and game. */
export function BlockRenderer({
  blocks,
  renderExercise,
  renderQuestion,
  reveal,
  codeSize = "md",
  large = false,
}: BlockRendererProps) {
  let questionIndex = 0;
  return (
    <div className={large ? "space-y-7" : "space-y-5"}>
      {blocks.map((block, index) => {
        switch (block.type) {
          case "text":
            return (
              <section key={index}>
                {block.heading && (
                  <h3 className={`font-display ${large ? "text-2xl md:text-3xl" : "text-lg md:text-xl"} mb-2`}>
                    {block.heading}
                  </h3>
                )}
                <div className={`lesson-prose ${large ? "text-lg md:text-xl" : "text-[1rem]"}`}>
                  <RichText text={block.body} />
                </div>
              </section>
            );
          case "code": {
            const explanation = block.example.explanation ?? [];
            const shown = reveal === undefined ? explanation.length : Math.min(reveal, explanation.length);
            return (
              <figure key={index} className="space-y-2">
                {block.example.title && (
                  <figcaption className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                    {block.example.title}
                  </figcaption>
                )}
                <CodeBlock
                  code={block.example.code}
                  language={block.example.language}
                  size={codeSize}
                  showLineNumbers={block.example.language !== "bash"}
                />
                {explanation.length > 0 && (
                  <ol className="space-y-1.5">
                    {explanation.slice(0, shown).map((line, i) => (
                      <li key={i} className="flex gap-2.5 text-sm">
                        <span className="badge shrink-0 mt-0.5">{i + 1}</span>
                        <span className={large ? "text-base md:text-lg" : ""}>{line}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </figure>
            );
          }
          case "steps":
            return (
              <section key={index} className="card p-4 md:p-5">
                <h3 className="font-display text-lg md:text-xl mb-3">{block.title}</h3>
                <ol className="space-y-3">
                  {block.steps.map((step, i) => (
                    <li key={i} className="flex gap-3">
                      <span className="w-6 h-6 rounded-full bg-[var(--ink)] text-[var(--bg)] text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold">{step.title}</div>
                        <div className="lesson-prose text-sm">
                          <RichText text={step.body} />
                        </div>
                        {step.code && <CodeBlock code={step.code} language="bash" size="sm" showLineNumbers={false} className="mt-2" />}
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            );
          case "diagram":
            return <Diagram key={index} diagram={block.diagram} large={large} />;
          case "callout":
            return (
              <aside key={index} className={`border-l-4 rounded-[var(--radius)] p-4 ${CALLOUT_CLASS[block.tone]}`}>
                <div className="text-xs font-semibold uppercase tracking-wider mb-1">{CALLOUT_LABEL[block.tone]}</div>
                <div className="font-semibold mb-1">{block.title}</div>
                <div className="lesson-prose text-sm">
                  <RichText text={block.body} />
                </div>
              </aside>
            );
          case "useCases":
            return (
              <section key={index}>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-2">
                  {block.title ?? "Where this is used"}
                </h3>
                <div className="grid gap-2 sm:grid-cols-3">
                  {block.items.map((item, i) => (
                    <div key={i} className="card p-3">
                      <div className="font-semibold text-sm">{item.title}</div>
                      <p className="text-sm text-[var(--muted)] mt-1">{item.body}</p>
                    </div>
                  ))}
                </div>
              </section>
            );
          case "question": {
            const current = questionIndex++;
            return renderQuestion ? (
              <div key={index}>{renderQuestion(block.question, current)}</div>
            ) : (
              <section key={index} className="card-flat p-3 text-sm">
                <p className="font-medium">{block.question.prompt}</p>
              </section>
            );
          }
          case "exercise":
            return renderExercise ? (
              <div key={index}>{renderExercise(block.exerciseSlug)}</div>
            ) : (
              <p key={index} className="text-sm text-[var(--muted)]">
                Practical exercise: {block.exerciseSlug}
              </p>
            );
          case "review":
            return (
              <section key={index} className="card p-4 md:p-5">
                <h3 className="font-display text-lg md:text-xl mb-3">{block.title ?? "Review"}</h3>
                <dl className="space-y-3">
                  {block.items.map((item, i) => (
                    <div key={i}>
                      <dt className="font-medium">{item.q}</dt>
                      <dd className="text-sm text-[var(--muted)] mt-0.5">{item.a}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            );
          default:
            return null;
        }
      })}
    </div>
  );
}
