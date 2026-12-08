"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { BlockRenderer } from "@/components/BlockRenderer";
import { QuestionCard } from "@/components/QuestionCard";
import { CodePlayground, type PlaygroundExercise } from "@/components/CodePlayground";
import { AssessmentRunner } from "@/components/AssessmentRunner";
import { apiFetch } from "@/lib/client";
import type { Block, ProgressStatus, Question, QuestStep, QuestStory } from "@/lib/types";

export interface MissionData {
  lesson: { slug: string; title: string; summary: string; objectives: string[]; content: Block[]; kind: string };
  moduleTitle: string;
  quest: { slug: string; title: string; story: QuestStory; steps: QuestStep[]; boss: boolean } | null;
  status: ProgressStatus;
  bestScore: number | null;
  exercises: PlaygroundExercise[];
  assessment: { slug: string; title: string; questions: Question[]; passScore: number } | null;
  savedCode: Record<string, string>;
}

interface MissionPanelProps {
  questSlug: string;
  lessonSlug: string;
  allowTimed: boolean;
  onClose: () => void;
  onCompleted: (result: { passed: boolean; status: ProgressStatus | null; achievements: string[] }) => void;
}

export function MissionPanel({ questSlug, lessonSlug, allowTimed, onClose, onCompleted }: MissionPanelProps) {
  const [data, setData] = useState<MissionData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [exercisePassed, setExercisePassed] = useState(false);
  const [finished, setFinished] = useState<{ passed: boolean; status: ProgressStatus | null; achievements: string[] } | null>(null);

  useEffect(() => {
    apiFetch<MissionData>(`/api/game/lesson/${lessonSlug}`)
      .then((mission) => {
        setData(mission);
        setExercisePassed(mission.status === "completed" || mission.status === "mastered");
      })
      .catch((e) => setError((e as Error).message));
  }, [lessonSlug]);

  const recordStep = useCallback(
    (key: string) => {
      apiFetch("/api/game/quest", { method: "POST", body: JSON.stringify({ questSlug, stepKey: key }) }).catch(() => undefined);
    },
    [questSlug]
  );

  const stages = useMemo(() => {
    if (!data) return [];
    const content = data.lesson.content;
    const list: { key: string; title: string }[] = [{ key: "talk", title: "Briefing" }];
    if (content.some((b) => ["text", "diagram", "steps", "callout", "useCases"].includes(b.type))) {
      list.push({ key: "learn", title: "Study" });
    }
    if (content.some((b) => b.type === "code")) list.push({ key: "inspect", title: "Inspect" });
    if (content.some((b) => b.type === "question")) list.push({ key: "answer", title: "Check" });
    if (data.exercises.length) list.push({ key: "challenge", title: data.exercises[0].mode === "repair" || data.exercises[0].mode === "debug" ? "Repair" : "Challenge" });
    if (data.assessment && data.assessment.questions.length) list.push({ key: "assess", title: data.quest?.boss ? "Boss gate" : "Assessment" });
    return list;
  }, [data]);

  if (error) {
    return (
      <div className="game-panel p-5 max-w-lg mx-auto">
        <p className="text-sm text-[var(--danger)]">{error}</p>
        <button type="button" className="btn btn-secondary mt-3" onClick={onClose}>
          Close
        </button>
      </div>
    );
  }
  if (!data) return <div className="game-panel p-6 max-w-lg mx-auto text-sm">Loading mission…</div>;

  const story = data.quest?.story;
  const current = stages[step];
  const content = data.lesson.content;

  function next() {
    if (current) recordStep(current.key);
    setStep((s) => Math.min(stages.length - 1, s + 1));
  }

  return (
    <div className="game-panel w-full max-w-3xl max-h-[86vh] flex flex-col overflow-hidden">
      <header className="flex items-center gap-3 px-4 py-3 border-b-2 border-[var(--border)]">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-wider text-[var(--accent)]">
            {data.quest?.boss ? "Boss challenge" : "Mission"} · {data.moduleTitle}
          </p>
          <h2 className="font-display text-lg sm:text-xl truncate">{data.quest?.title ?? data.lesson.title}</h2>
        </div>
        <button type="button" className="btn btn-ghost btn-sm ml-auto" onClick={onClose}>
          Leave
        </button>
      </header>

      <div className="flex gap-1 px-4 py-2 border-b-2 border-[var(--border)] overflow-x-auto">
        {stages.map((stage, index) => (
          <span
            key={stage.key}
            className={`badge ${index === step ? "badge-accent" : index < step ? "" : "opacity-50"}`}
          >
            {index + 1}. {stage.title}
          </span>
        ))}
      </div>

      <div className="p-4 sm:p-5 overflow-y-auto scroll-thin space-y-4 flex-1">
        {finished ? (
          <div className="space-y-4 text-center py-6">
            <p className="text-xs uppercase tracking-wider text-[var(--accent)]">Mission report</p>
            <h3 className="font-display text-3xl">{finished.passed ? "Mission complete" : "Not complete yet"}</h3>
            <p className="text-[var(--muted)] max-w-md mx-auto">
              {finished.passed
                ? story?.success ?? "The subsystem is back online."
                : "The assessment was not passed. Review the mission and try the gate again — there is no penalty for retrying."}
            </p>
            {finished.achievements.length > 0 && (
              <p className="text-sm">New achievements: {finished.achievements.join(", ")}</p>
            )}
            <p className="text-sm text-[var(--muted)]">
              Status: {finished.status ?? "in progress"}. Your progress is shared with the Professional Academy.
            </p>
            <button type="button" className="btn btn-primary" onClick={onClose}>
              Return to the region
            </button>
          </div>
        ) : (
          <>
            {current?.key === "talk" && (
              <div className="space-y-4">
                <div className="rounded-[var(--radius)] bg-[var(--surface-2)] p-4">
                  <p className="text-xs uppercase tracking-wider text-[var(--accent)]">{story?.mentor ?? "Mentor"}</p>
                  {story?.briefing.map((line, index) => (
                    <p key={index} className="mt-2 text-base">
                      {line}
                    </p>
                  ))}
                </div>
                <div>
                  <h3 className="font-display text-xl">{data.lesson.title}</h3>
                  <p className="text-[var(--muted)]">{data.lesson.summary}</p>
                  <ul className="mt-3 space-y-1 text-sm">
                    {data.lesson.objectives.map((objective, index) => (
                      <li key={index}>• {objective}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {current?.key === "learn" && (
              <BlockRenderer
                blocks={content.filter((b) => ["text", "diagram", "steps", "callout", "useCases", "review"].includes(b.type))}
              />
            )}

            {current?.key === "inspect" && <BlockRenderer blocks={content.filter((b) => b.type === "code")} codeSize="sm" />}

            {current?.key === "answer" && (
              <div className="space-y-4">
                {content
                  .filter((b): b is Extract<Block, { type: "question" }> => b.type === "question")
                  .map((block, index) => (
                    <QuestionCard key={block.question.id} question={block.question} index={index} />
                  ))}
              </div>
            )}

            {current?.key === "challenge" && data.exercises[0] && (
              <CodePlayground
                exercise={data.exercises[0]}
                savedCode={data.savedCode[data.exercises[0].slug] ?? null}
                allowTimed={allowTimed}
                compact
                onPassed={() => setExercisePassed(true)}
              />
            )}

            {current?.key === "assess" && data.assessment && (
              <AssessmentRunner
                slug={data.assessment.slug}
                title={data.assessment.title}
                questions={data.assessment.questions}
                passScore={data.assessment.passScore}
                bestScore={data.bestScore}
                onCompleted={(result) => {
                  const outcome = { passed: result.passed, status: result.status, achievements: result.newAchievements };
                  setFinished(outcome);
                  onCompleted(outcome);
                }}
              />
            )}
          </>
        )}
      </div>

      {!finished && (
        <footer className="flex items-center gap-2 px-4 py-3 border-t-2 border-[var(--border)]">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
            Back
          </button>
          {current?.key !== "assess" && (
            <button
              type="button"
              className="btn btn-primary btn-sm ml-auto"
              onClick={next}
              disabled={current?.key === "challenge" && !exercisePassed}
            >
              {current?.key === "challenge" && !exercisePassed ? "Pass the challenge to continue" : "Continue"}
            </button>
          )}
        </footer>
      )}
    </div>
  );
}
