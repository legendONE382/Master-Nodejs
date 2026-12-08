"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/client";
import { formatDate, formatDateTime } from "@/lib/format";
import { ProgressBar } from "@/components/StatusBadge";

interface StudentRow {
  userId: number;
  name: string;
  email: string;
  completed: number;
  total: number;
  percent: number;
  average: number | null;
  attempts: number;
  lastActive: string | null;
  struggling: boolean;
  needsAttention: boolean;
  recentAttempts: { score: number; passed: boolean; title: string; createdAt: string }[];
}

interface AssignmentRow {
  id: number;
  title: string;
  instructions: string;
  kind: string;
  lessonSlugs: string[];
  dueAt: string | null;
  submissions: {
    id: number;
    userId: number;
    student: string;
    status: string;
    score: number | null;
    response: string;
    feedback: string;
    submittedAt: string | null;
  }[];
}

interface Props {
  classroomId: number;
  students: StudentRow[];
  assignments: AssignmentRow[];
  announcements: { id: number; body: string; createdAt: string; author: string }[];
  notes: { id: number; studentId: number; student: string; body: string; createdAt: string }[];
  modules: { slug: string; title: string; lessons: { slug: string; title: string }[] }[];
}

export function ClassroomPanel({ classroomId, students, assignments, announcements, notes, modules }: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<"students" | "assignments" | "announcements">("students");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // assignment form
  const [title, setTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [moduleSlug, setModuleSlug] = useState(modules[0]?.slug ?? "");
  const [selected, setSelected] = useState<string[]>([]);
  const [dueAt, setDueAt] = useState("");

  // announcement / feedback / grading
  const [announcement, setAnnouncement] = useState("");
  const [feedbackFor, setFeedbackFor] = useState<number | null>(null);
  const [feedbackBody, setFeedbackBody] = useState("");
  const [grading, setGrading] = useState<number | null>(null);
  const [gradeScore, setGradeScore] = useState("");
  const [gradeFeedback, setGradeFeedback] = useState("");

  const lessonsForModule = useMemo(
    () => modules.find((m) => m.slug === moduleSlug)?.lessons ?? [],
    [modules, moduleSlug]
  );

  async function act(body: Record<string, unknown>, onDone?: () => void) {
    setBusy(true);
    setMessage(null);
    try {
      await apiFetch(`/api/classrooms/${classroomId}/actions`, {
        method: "POST",
        body: JSON.stringify(body),
      });
      onDone?.();
      router.refresh();
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div role="tablist" className="flex flex-wrap gap-1 border-b border-[var(--border)]">
        {(["students", "assignments", "announcements"] as const).map((value) => (
          <button
            key={value}
            role="tab"
            aria-selected={tab === value}
            className={`px-4 py-2 text-sm font-medium capitalize border-b-2 -mb-px ${
              tab === value ? "border-[var(--accent)] text-[var(--ink)]" : "border-transparent text-[var(--muted)]"
            }`}
            onClick={() => setTab(value)}
          >
            {value}
          </button>
        ))}
      </div>

      {message && <p className="text-sm text-[var(--danger)]">{message}</p>}

      {tab === "students" && (
        <section className="space-y-4">
          <div className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-[var(--muted)] border-b border-[var(--border)]">
                  <th className="p-3">Student</th>
                  <th className="p-3">Progress</th>
                  <th className="p-3">Module average</th>
                  <th className="p-3">Last active</th>
                  <th className="p-3">Status</th>
                  <th className="p-3" />
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr key={student.userId} className="border-b border-[var(--border)] last:border-0 align-top">
                    <td className="p-3">
                      <div className="font-medium">{student.name}</div>
                      <div className="text-xs text-[var(--muted)]">{student.email}</div>
                      {student.recentAttempts.length > 0 && (
                        <ul className="mt-2 space-y-0.5 text-xs text-[var(--muted)]">
                          {student.recentAttempts.map((a, i) => (
                            <li key={i}>
                              {a.score}% · {a.title}
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                    <td className="p-3 min-w-[160px]">
                      <ProgressBar value={student.percent} label={`${student.name} progress`} />
                      <span className="text-xs text-[var(--muted)]">
                        {student.completed}/{student.total} lessons
                      </span>
                    </td>
                    <td className="p-3 font-mono">{student.average === null ? "—" : `${student.average}%`}</td>
                    <td className="p-3 text-xs text-[var(--muted)]">{formatDate(student.lastActive)}</td>
                    <td className="p-3">
                      {student.struggling && <span className="badge badge-danger">Struggling</span>}
                      {!student.struggling && student.needsAttention && <span className="badge badge-warn">Needs retry</span>}
                      {!student.struggling && !student.needsAttention && <span className="badge">On track</span>}
                    </td>
                    <td className="p-3">
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setFeedbackFor(student.userId)}>
                        Feedback
                      </button>
                    </td>
                  </tr>
                ))}
                {students.length === 0 && (
                  <tr>
                    <td className="p-6 text-center text-[var(--muted)]" colSpan={6}>
                      No students have joined yet. Share the join code shown above.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {feedbackFor !== null && (
            <form
              className="card p-4 space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                act({ action: "feedback", studentId: feedbackFor, body: feedbackBody }, () => {
                  setFeedbackFor(null);
                  setFeedbackBody("");
                });
              }}
            >
              <h3 className="font-semibold">
                Feedback for {students.find((s) => s.userId === feedbackFor)?.name}
              </h3>
              <textarea className="textarea" value={feedbackBody} onChange={(e) => setFeedbackBody(e.target.value)} required minLength={3} />
              <div className="flex gap-2">
                <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                  Send feedback
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFeedbackFor(null)}>
                  Cancel
                </button>
              </div>
            </form>
          )}

          {notes.length > 0 && (
            <div className="card p-4 space-y-2">
              <h3 className="font-semibold text-sm">Feedback sent</h3>
              <ul className="space-y-2 text-sm">
                {notes.map((note) => (
                  <li key={note.id} className="card-flat p-3">
                    <span className="font-medium">{note.student}: </span>
                    {note.body}
                    <span className="block text-xs text-[var(--muted)] mt-1">{formatDateTime(note.createdAt)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {tab === "assignments" && (
        <section className="space-y-6">
          <form
            className="card p-5 space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              act(
                {
                  action: "create-assignment",
                  title,
                  instructions,
                  kind: "lessons",
                  lessonSlugs: selected,
                  dueAt: dueAt || undefined,
                },
                () => {
                  setTitle("");
                  setInstructions("");
                  setSelected([]);
                  setDueAt("");
                }
              );
            }}
          >
            <h2 className="font-display text-xl">Create an assignment</h2>
            <div>
              <label className="label" htmlFor="assignment-title">
                Title
              </label>
              <input id="assignment-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} required minLength={3} />
            </div>
            <div>
              <label className="label" htmlFor="assignment-instructions">
                Instructions
              </label>
              <textarea id="assignment-instructions" className="textarea" value={instructions} onChange={(e) => setInstructions(e.target.value)} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="assignment-module">
                  Module
                </label>
                <select id="assignment-module" className="select" value={moduleSlug} onChange={(e) => { setModuleSlug(e.target.value); setSelected([]); }}>
                  {modules.map((m) => (
                    <option key={m.slug} value={m.slug}>
                      {m.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="assignment-due">
                  Deadline (optional)
                </label>
                <input id="assignment-due" type="date" className="input" value={dueAt} onChange={(e) => setDueAt(e.target.value)} />
              </div>
            </div>
            <fieldset>
              <legend className="label">Lessons to assign</legend>
              <div className="max-h-56 overflow-y-auto border border-[var(--border)] rounded-[var(--radius)] p-2 space-y-1 scroll-thin">
                {lessonsForModule.map((lesson) => (
                  <label key={lesson.slug} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={selected.includes(lesson.slug)}
                      onChange={(e) =>
                        setSelected((prev) => (e.target.checked ? [...prev, lesson.slug] : prev.filter((s) => s !== lesson.slug)))
                      }
                    />
                    <span>{lesson.title}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <button type="submit" className="btn btn-primary" disabled={busy || selected.length === 0}>
              Assign to {students.length} student{students.length === 1 ? "" : "s"}
            </button>
          </form>

          {assignments.map((assignment) => (
            <div key={assignment.id} className="card p-5 space-y-3">
              <div>
                <h3 className="font-display text-xl">{assignment.title}</h3>
                <p className="text-sm text-[var(--muted)]">
                  {assignment.lessonSlugs.length} lesson{assignment.lessonSlugs.length === 1 ? "" : "s"}
                  {assignment.dueAt ? ` · due ${formatDate(assignment.dueAt)}` : ""}
                </p>
                {assignment.instructions && <p className="text-sm mt-1">{assignment.instructions}</p>}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs uppercase tracking-wider text-[var(--muted)] border-b border-[var(--border)]">
                      <th className="py-2 pr-3">Student</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 pr-3">Response</th>
                      <th className="py-2 pr-3">Score</th>
                      <th className="py-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {assignment.submissions.map((submission) => (
                      <tr key={submission.id} className="border-b border-[var(--border)] last:border-0 align-top">
                        <td className="py-2 pr-3 font-medium">{submission.student}</td>
                        <td className="py-2 pr-3">
                          <span className="badge">{submission.status.replace("_", " ")}</span>
                        </td>
                        <td className="py-2 pr-3 text-[var(--muted)] max-w-xs">
                          {submission.response || "—"}
                          {submission.feedback && <span className="block text-[var(--accent)]">Feedback: {submission.feedback}</span>}
                        </td>
                        <td className="py-2 pr-3 font-mono">{submission.score ?? "—"}</td>
                        <td className="py-2">
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setGrading(submission.id)}>
                            Review
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {grading !== null && assignment.submissions.some((s) => s.id === grading) && (
                <form
                  className="card-flat p-3 space-y-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    act(
                      {
                        action: "grade",
                        submissionId: grading,
                        score: gradeScore === "" ? null : Number(gradeScore),
                        feedback: gradeFeedback,
                      },
                      () => {
                        setGrading(null);
                        setGradeScore("");
                        setGradeFeedback("");
                      }
                    );
                  }}
                >
                  <div className="grid gap-2 sm:grid-cols-[120px_1fr]">
                    <input className="input" type="number" min={0} max={100} placeholder="Score" value={gradeScore} onChange={(e) => setGradeScore(e.target.value)} />
                    <input className="input" placeholder="Feedback for the student" value={gradeFeedback} onChange={(e) => setGradeFeedback(e.target.value)} />
                  </div>
                  <div className="flex gap-2">
                    <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                      Save review
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setGrading(null)}>
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          ))}
          {assignments.length === 0 && <p className="text-sm text-[var(--muted)]">No assignments yet.</p>}
        </section>
      )}

      {tab === "announcements" && (
        <section className="space-y-4">
          <form
            className="card p-5 space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              act({ action: "announce", body: announcement }, () => setAnnouncement(""));
            }}
          >
            <h2 className="font-display text-xl">Post an announcement</h2>
            <textarea className="textarea" value={announcement} onChange={(e) => setAnnouncement(e.target.value)} required minLength={3} />
            <button type="submit" className="btn btn-primary" disabled={busy}>
              Post
            </button>
          </form>
          <ul className="space-y-2">
            {announcements.map((item) => (
              <li key={item.id} className="card p-4">
                <p>{item.body}</p>
                <p className="text-xs text-[var(--muted)] mt-1">
                  {item.author} · {formatDateTime(item.createdAt)}
                </p>
              </li>
            ))}
            {announcements.length === 0 && <p className="text-sm text-[var(--muted)]">No announcements yet.</p>}
          </ul>
        </section>
      )}
    </div>
  );
}
