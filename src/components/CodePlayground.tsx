"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, CircleAlert, Lightbulb, Play, RotateCcw, Send, Eye } from "lucide-react";
import { CodeEditor } from "./CodeEditor";
import { CodeBlock } from "./CodeBlock";
import { RichText } from "./RichText";
import { apiFetch } from "@/lib/client";
import { SANDBOX_TABLES } from "@/lib/execution/sql-schema";

export interface PlaygroundExercise {
  slug: string;
  title: string;
  kind: "js" | "node" | "sql";
  mode: string;
  instructions: string;
  explanation: string;
  starterCode: string;
  solutionCode: string;
  hints: string[];
  points: number;
}

interface JsResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  error?: string;
  tests: { name: string; passed: boolean; message?: string; actual?: string; expected?: string; hidden?: boolean }[];
  durationMs: number;
  provider: string;
  isolation: { network: string; filesystem: string; memoryMb: number; timeoutMs: number };
}

interface SqlResult {
  ok: boolean;
  passed: boolean;
  columns: string[];
  rows: unknown[][];
  expectedColumns?: string[];
  expectedRows?: unknown[][];
  error?: string;
  durationMs: number;
}

interface SubmitResponse {
  passed: boolean;
  kind: "js" | "node" | "sql";
  result: JsResult | SqlResult;
  firstPass: boolean;
  status: string;
  newAchievements: string[];
  dailyCompleted: boolean;
}

interface CodePlaygroundProps {
  exercise?: PlaygroundExercise | null;
  initialCode?: string;
  /** Code from the learner's latest submission, restored from the database. */
  savedCode?: string | null;
  height?: number;
  allowTimed?: boolean;
  onPassed?: () => void;
  compact?: boolean;
  /** Override the run endpoint (used by the public landing page demo). */
  runEndpoint?: string;
}

export function CodePlayground({
  exercise = null,
  initialCode = "",
  savedCode = null,
  height = 260,
  allowTimed = false,
  onPassed,
  compact = false,
  runEndpoint = "/api/execute",
}: CodePlaygroundProps) {
  const storageKey = exercise ? `cmn-draft-${exercise.slug}` : null;
  const [code, setCode] = useState(savedCode || initialCode || exercise?.starterCode || "");
  const [busy, setBusy] = useState<"run" | "submit" | null>(null);
  const [jsResult, setJsResult] = useState<JsResult | null>(null);
  const [sqlResult, setSqlResult] = useState<SqlResult | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [hintsShown, setHintsShown] = useState(0);
  const [passed, setPassed] = useState(false);
  const [failedSubmissions, setFailedSubmissions] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [timed, setTimed] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (!storageKey) return;
    const draft = window.localStorage.getItem(storageKey);
    if (!draft || savedCode) return;
    const frame = window.requestAnimationFrame(() => setCode(draft));
    return () => window.cancelAnimationFrame(frame);
  }, [storageKey, savedCode]);

  useEffect(() => {
    if (!storageKey) return;
    const handle = window.setTimeout(() => window.localStorage.setItem(storageKey, code), 400);
    return () => window.clearTimeout(handle);
  }, [code, storageKey]);

  useEffect(() => {
    if (!timed) return;
    const handle = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(handle);
  }, [timed]);

  const startTimed = useCallback(() => {
    setTimed(true);
    setSecondsLeft(exercise?.mode === "query" ? 300 : 240);
  }, [exercise]);

  const run = useCallback(async () => {
    setBusy("run");
    setMessage(null);
    try {
      const data = await apiFetch<{ kind: string; result: JsResult | SqlResult }>(runEndpoint, {
        method: "POST",
        body: JSON.stringify({ code, exerciseSlug: exercise?.slug }),
      });
      if (data.kind === "sql") setSqlResult(data.result as SqlResult);
      else setJsResult(data.result as JsResult);
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setBusy(null);
    }
  }, [code, exercise, runEndpoint]);

  const submit = useCallback(async () => {
    if (!exercise) return;
    setBusy("submit");
    setMessage(null);
    try {
      const data = await apiFetch<SubmitResponse>(`/api/exercises/${exercise.slug}/submit`, {
        method: "POST",
        body: JSON.stringify({ code, timed, seconds: timed ? (exercise.mode === "query" ? 300 : 240) - secondsLeft : 0 }),
      });
      if (data.kind === "sql") setSqlResult(data.result as SqlResult);
      else setJsResult(data.result as JsResult);
      if (data.passed) {
        setPassed(true);
        setMessage(
          data.dailyCompleted
            ? "Passed — and that was today's daily challenge."
            : data.firstPass
              ? "Passed. XP and coins have been added to your profile."
              : "Passed again."
        );
        onPassed?.();
      } else {
        setFailedSubmissions((n) => n + 1);
        setMessage("Not quite yet. Read the failing checks below and try again.");
      }
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setBusy(null);
    }
  }, [code, exercise, onPassed, secondsLeft, timed]);

  const reset = useCallback(() => {
    setCode(exercise?.starterCode ?? initialCode);
    setJsResult(null);
    setSqlResult(null);
    setMessage(null);
    if (storageKey) window.localStorage.removeItem(storageKey);
  }, [exercise?.starterCode, initialCode, storageKey]);

  const tests = jsResult?.tests ?? [];
  const passCount = tests.filter((t) => t.passed).length;
  const isSql = exercise?.kind === "sql";
  const modeLabel = useMemo(() => {
    switch (exercise?.mode) {
      case "repair":
        return "Code repair";
      case "debug":
        return "Debugging";
      case "terminal":
        return "Terminal challenge";
      case "puzzle":
        return "Logic puzzle";
      case "query":
        return "SQL query";
      default:
        return "Coding exercise";
    }
  }, [exercise?.mode]);

  return (
    <section className="card overflow-hidden">
      {exercise && (
        <header className="border-b border-[var(--border)] p-4 md:p-5">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="badge badge-accent">{modeLabel}</span>
            <span className="badge">{exercise.points} XP</span>
            {passed && <span className="badge badge-accent">Passed</span>}
          </div>
          <h3 className="font-display text-xl md:text-2xl">{exercise.title}</h3>
          <div className="lesson-prose text-[0.95rem] mt-2">
            <RichText text={exercise.instructions} />
          </div>
        </header>
      )}

      <div className="p-4 md:p-5 space-y-4">
        <CodeEditor
          value={code}
          onChange={setCode}
          language={isSql ? "sql" : "javascript"}
          height={height}
          ariaLabel={exercise ? `${exercise.title} code editor` : "Code editor"}
        />

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="btn btn-secondary" onClick={run} disabled={busy !== null}>
            <Play className="w-4 h-4" />
            {busy === "run" ? "Running…" : "Run"}
          </button>
          {exercise && (
            <button type="button" className="btn btn-primary" onClick={submit} disabled={busy !== null}>
              <Send className="w-4 h-4" />
              {busy === "submit" ? "Checking…" : "Submit for grading"}
            </button>
          )}
          <button type="button" className="btn btn-ghost" onClick={reset} disabled={busy !== null}>
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
          {exercise && exercise.hints.length > 0 && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setHintsShown((n) => Math.min(exercise.hints.length, n + 1))}
              disabled={hintsShown >= exercise.hints.length}
            >
              <Lightbulb className="w-4 h-4" />
              {hintsShown >= exercise.hints.length ? "No more hints" : `Hint ${hintsShown + 1} of ${exercise.hints.length}`}
            </button>
          )}
          {exercise && (passed || failedSubmissions >= 3) && !showSolution && (
            <button type="button" className="btn btn-ghost" onClick={() => setShowSolution(true)}>
              <Eye className="w-4 h-4" />
              Show a solution
            </button>
          )}
          {exercise && allowTimed && !passed && !timed && (
            <button type="button" className="btn btn-ghost ml-auto" onClick={startTimed}>
              Speed run
            </button>
          )}
          {timed && (
            <span className={`badge ml-auto ${secondsLeft < 30 ? "badge-danger" : "badge-warn"}`}>
              {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}
            </span>
          )}
        </div>

        {message && (
          <p role="status" className={`text-sm ${passed ? "text-[var(--accent)]" : "text-[var(--warn)]"}`}>
            {message}
          </p>
        )}

        {exercise && hintsShown > 0 && (
          <ol className="space-y-2">
            {exercise.hints.slice(0, hintsShown).map((hint, index) => (
              <li key={index} className="card-flat p-3 text-sm">
                <span className="font-semibold">Hint {index + 1}: </span>
                {hint}
              </li>
            ))}
          </ol>
        )}

        {showSolution && exercise && (
          <div className="space-y-2">
            <p className="text-sm text-[var(--muted)]">
              One correct solution. Compare it with yours rather than copying it line for line.
            </p>
            <CodeBlock code={exercise.solutionCode} language={isSql ? "sql" : "javascript"} />
          </div>
        )}

        {isSql && exercise && !compact && (
          <details className="card-flat p-3 text-sm">
            <summary className="cursor-pointer font-semibold">Sandbox database schema</summary>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {SANDBOX_TABLES.map((table) => (
                <div key={table.name}>
                  <div className="font-mono font-semibold">{table.name}</div>
                  <ul className="text-xs text-[var(--muted)] mt-1 space-y-0.5">
                    {table.columns.map((c) => (
                      <li key={c} className="font-mono">
                        {c}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </details>
        )}

        {(jsResult || sqlResult) && (
          <div className="space-y-3">
            {jsResult && (
              <>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-1">
                    Output
                  </div>
                  <pre className="code-surface p-3 font-mono text-sm whitespace-pre-wrap min-h-[3rem] max-h-72 overflow-auto scroll-thin">
                    {jsResult.stdout || (jsResult.error ? "" : "(no output)")}
                  </pre>
                </div>
                {jsResult.error && (
                  <pre className="rounded-[var(--radius)] bg-[var(--danger-soft)] text-[var(--danger)] p-3 font-mono text-sm whitespace-pre-wrap">
                    {jsResult.error}
                  </pre>
                )}
                {jsResult.stderr && !jsResult.error && (
                  <pre className="rounded-[var(--radius)] bg-[var(--warn-soft)] text-[var(--warn)] p-3 font-mono text-sm whitespace-pre-wrap">
                    {jsResult.stderr}
                  </pre>
                )}
                {tests.length > 0 && (
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-1">
                      Checks · {passCount}/{tests.length} passing
                    </div>
                    <ul className="space-y-1.5">
                      {tests.map((t, index) => (
                        <li key={index} className="card-flat p-2.5 text-sm flex gap-2">
                          {t.passed ? (
                            <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                          ) : (
                            <CircleAlert className="w-4 h-4 text-[var(--danger)] shrink-0 mt-0.5" />
                          )}
                          <div>
                            <div className="font-medium">
                              {t.name}
                              {t.hidden && <span className="badge ml-2">hidden</span>}
                            </div>
                            {!t.passed && t.message && <div className="text-[var(--muted)]">{t.message}</div>}
                            {!t.passed && t.expected !== undefined && (
                              <div className="font-mono text-xs mt-1">
                                expected {t.expected} · received {t.actual}
                              </div>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <p className="text-xs text-[var(--muted)]">
                  Ran in {jsResult.durationMs} ms on the {jsResult.provider} · network {jsResult.isolation.network} ·
                  memory {jsResult.isolation.memoryMb} MB · time limit {jsResult.isolation.timeoutMs} ms
                </p>
              </>
            )}
            {sqlResult && (
              <>
                {sqlResult.error && (
                  <pre className="rounded-[var(--radius)] bg-[var(--danger-soft)] text-[var(--danger)] p-3 font-mono text-sm whitespace-pre-wrap">
                    {sqlResult.error}
                  </pre>
                )}
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-1">
                    Query result · {sqlResult.rows.length} row{sqlResult.rows.length === 1 ? "" : "s"}
                  </div>
                  <div className="overflow-x-auto scroll-thin border border-[var(--border)] rounded-[var(--radius)]">
                    <table className="w-full text-sm">
                      <thead className="bg-[var(--surface-2)]">
                        <tr>
                          {sqlResult.columns.map((c) => (
                            <th key={c} className="text-left font-mono px-3 py-2">
                              {c}
                            </th>
                          ))}
                          {sqlResult.columns.length === 0 && <th className="px-3 py-2">No columns returned</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {sqlResult.rows.map((row, i) => (
                          <tr key={i} className="border-t border-[var(--border)]">
                            {row.map((cell, j) => (
                              <td key={j} className="px-3 py-1.5 font-mono">
                                {cell === null ? "NULL" : String(cell)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                <p className="text-xs text-[var(--muted)]">
                  Ran against the sandbox database in {sqlResult.durationMs} ms. Every run starts from the same
                  fixture data and is rolled back afterwards.
                </p>
              </>
            )}
            {exercise?.explanation && (
              <section className="card-flat p-3">
                <h4 className="font-semibold mb-1">Why this works</h4>
                <RichText text={exercise.explanation} />
              </section>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
