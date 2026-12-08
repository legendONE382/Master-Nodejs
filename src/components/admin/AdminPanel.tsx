"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/client";
import { formatDate } from "@/lib/format";
import type { Block, Role } from "@/lib/types";

interface AdminLesson {
  id: number;
  slug: string;
  title: string;
  summary: string;
  kind: string;
  order: number;
  published: boolean;
  instructorNotes: string;
  content: Block[];
  completed: number;
  average: number | null;
}

interface AdminModule {
  id: number;
  slug: string;
  title: string;
  description: string;
  order: number;
  regionName: string;
  lessons: AdminLesson[];
}

interface AdminProps {
  stats: Record<string, number>;
  users: { id: number; name: string; email: string; role: Role; createdAt: string }[];
  modules: AdminModule[];
  certificates: { id: number; code: string; title: string; issuedAt: string; user: string }[];
  allCoursesUnlocked: boolean;
  configuredAdminEmail: string | null;
}

export function AdminPanel({
  stats,
  users,
  modules,
  certificates,
  allCoursesUnlocked: initialAllCoursesUnlocked,
  configuredAdminEmail,
}: AdminProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"overview" | "curriculum" | "users" | "certificates">("overview");
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [allCoursesUnlocked, setAllCoursesUnlocked] = useState(initialAllCoursesUnlocked);
  const [userSearch, setUserSearch] = useState("");
  const [editing, setEditing] = useState<AdminLesson | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editSummary, setEditSummary] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [editContent, setEditContent] = useState("");

  // module form
  const [moduleTitle, setModuleTitle] = useState("");
  const [moduleDescription, setModuleDescription] = useState("");
  const [regionName, setRegionName] = useState("");

  // lesson form
  const [lessonModuleId, setLessonModuleId] = useState<number>(modules[0]?.id ?? 0);
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonSummary, setLessonSummary] = useState("");
  const [objectives, setObjectives] = useState("");
  const [explanation, setExplanation] = useState("");
  const [code, setCode] = useState("");
  const [codeExplanation, setCodeExplanation] = useState("");
  const [mistake, setMistake] = useState("");
  const [questionPrompt, setQuestionPrompt] = useState("");
  const [options, setOptions] = useState(["", "", "", ""]);
  const [answerIndex, setAnswerIndex] = useState(0);
  const [questionExplanation, setQuestionExplanation] = useState("");
  const [questionHint, setQuestionHint] = useState("");
  const [exerciseTitle, setExerciseTitle] = useState("");
  const [exerciseInstructions, setExerciseInstructions] = useState("");
  const [exerciseStarter, setExerciseStarter] = useState("");
  const [exerciseSolution, setExerciseSolution] = useState("");
  const [exerciseTestCode, setExerciseTestCode] = useState("");
  const [exerciseTestExpected, setExerciseTestExpected] = useState("true");

  const totalLessons = useMemo(() => modules.reduce((sum, m) => sum + m.lessons.length, 0), [modules]);
  const filteredUsers = useMemo(() => {
    const query = userSearch.trim().toLowerCase();
    return query
      ? users.filter((user) => `${user.name} ${user.email} ${user.role}`.toLowerCase().includes(query))
      : users;
  }, [users, userSearch]);

  async function post(body: Record<string, unknown>, success: string) {
    setBusy(true);
    setMessage(null);
    try {
      await apiFetch("/api/admin/lessons", { method: "POST", body: JSON.stringify(body) });
      setMessage({ text: success, ok: true });
      router.refresh();
      return true;
    } catch (error) {
      setMessage({ text: (error as Error).message, ok: false });
      return false;
    } finally {
      setBusy(false);
    }
  }

  function startEdit(lesson: AdminLesson) {
    setEditing(lesson);
    setEditTitle(lesson.title);
    setEditSummary(lesson.summary);
    setEditNotes(lesson.instructorNotes);
    setEditContent(JSON.stringify(lesson.content, null, 2));
  }

  return (
    <div className="space-y-6">
      <div role="tablist" className="flex flex-wrap gap-1 border-b border-[var(--border)]">
        {(["overview", "curriculum", "users", "certificates"] as const).map((value) => (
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

      {message && (
        <p role="status" className={`text-sm ${message.ok ? "text-[var(--accent)]" : "text-[var(--danger)]"}`}>
          {message.text}
        </p>
      )}

      {tab === "overview" && (
        <section className="space-y-4">
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Users", stats.users],
              ["Modules", stats.modules],
              ["Lessons", stats.lessons],
              ["Exercises", stats.exercises],
              ["Assessment attempts", stats.attempts],
              ["Code submissions", stats.submissions],
              ["Classrooms", stats.classrooms],
              ["Certificates", stats.certificates],
            ].map(([label, value]) => (
              <div key={String(label)} className="card p-4">
                <dt className="text-sm text-[var(--muted)]">{label}</dt>
                <dd className="font-display text-2xl">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm text-[var(--muted)]">
            Every figure is counted from the database. There are {totalLessons} lessons across {modules.length}{" "}
            published modules.
          </p>
          <div className="card p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-display text-xl">Student course access</h2>
              <p className="max-w-2xl text-sm text-[var(--muted)]">
                {allCoursesUnlocked
                  ? "All students can open every published module and lesson without completing prerequisites."
                  : "Students unlock modules and lessons by completing their prerequisites."}{" "}
                Changing this does not alter recorded progress.
              </p>
            </div>
            <button
              type="button"
              className={allCoursesUnlocked ? "btn btn-secondary" : "btn btn-primary"}
              disabled={busy}
              onClick={async () => {
                const unlocked = !allCoursesUnlocked;
                const saved = await post(
                  { action: "set-all-courses-unlocked", unlocked },
                  unlocked ? "All courses are unlocked for students." : "Course progression is locked again."
                );
                if (saved) setAllCoursesUnlocked(unlocked);
              }}
            >
              {allCoursesUnlocked ? "Lock course progression" : "Unlock all courses for all students"}
            </button>
          </div>
        </section>
      )}

      {tab === "curriculum" && (
        <section className="space-y-8">
          <div className="grid gap-6 lg:grid-cols-2">
            <form
              className="card p-5 space-y-3"
              onSubmit={async (event) => {
                event.preventDefault();
                const ok = await post(
                  { action: "create-module", title: moduleTitle, description: moduleDescription, regionName },
                  "Module created."
                );
                if (ok) {
                  setModuleTitle("");
                  setModuleDescription("");
                  setRegionName("");
                }
              }}
            >
              <h2 className="font-display text-xl">Create a module</h2>
              <input className="input" placeholder="Module title" value={moduleTitle} onChange={(e) => setModuleTitle(e.target.value)} required minLength={3} />
              <textarea className="textarea" placeholder="Description" value={moduleDescription} onChange={(e) => setModuleDescription(e.target.value)} required minLength={10} />
              <input className="input" placeholder="Game region name" value={regionName} onChange={(e) => setRegionName(e.target.value)} required minLength={3} />
              <button type="submit" className="btn btn-primary" disabled={busy}>
                Create module
              </button>
            </form>

            <form
              className="card p-5 space-y-3"
              onSubmit={async (event) => {
                event.preventDefault();
                const ok = await post(
                  {
                    action: "create-lesson",
                    moduleId: lessonModuleId,
                    title: lessonTitle,
                    summary: lessonSummary,
                    objectives: objectives.split("\n").map((s) => s.trim()).filter(Boolean),
                    explanation: explanation.split("\n\n").map((s) => s.trim()).filter(Boolean),
                    code,
                    codeExplanation: codeExplanation.split("\n").map((s) => s.trim()).filter(Boolean),
                    mistake,
                    questionPrompt,
                    questionOptions: options.filter((o) => o.trim()),
                    questionAnswer: answerIndex,
                    questionExplanation,
                    questionHint,
                    exerciseTitle,
                    exerciseInstructions,
                    exerciseStarter,
                    exerciseSolution,
                    exerciseTestCode,
                    exerciseTestExpected,
                    instructorNotes: "",
                  },
                  "Lesson created with its completion check."
                );
                if (ok) {
                  setLessonTitle("");
                  setLessonSummary("");
                  setObjectives("");
                  setExplanation("");
                  setCode("");
                  setCodeExplanation("");
                  setMistake("");
                  setQuestionPrompt("");
                  setOptions(["", "", "", ""]);
                  setQuestionExplanation("");
                  setQuestionHint("");
                  setExerciseTitle("");
                  setExerciseInstructions("");
                  setExerciseStarter("");
                  setExerciseSolution("");
                  setExerciseTestCode("");
                }
              }}
            >
              <h2 className="font-display text-xl">Create a lesson</h2>
              <select className="select" value={lessonModuleId} onChange={(e) => setLessonModuleId(Number(e.target.value))}>
                {modules.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
              <input className="input" placeholder="Lesson title" value={lessonTitle} onChange={(e) => setLessonTitle(e.target.value)} required minLength={3} />
              <textarea className="textarea" placeholder="Summary" value={lessonSummary} onChange={(e) => setLessonSummary(e.target.value)} required minLength={10} />
              <textarea className="textarea" placeholder="Objectives, one per line" value={objectives} onChange={(e) => setObjectives(e.target.value)} required />
              <textarea className="textarea" placeholder="Explanation paragraphs, separated by a blank line" value={explanation} onChange={(e) => setExplanation(e.target.value)} required />
              <textarea className="textarea font-mono text-sm" placeholder="Code example (optional)" value={code} onChange={(e) => setCode(e.target.value)} />
              <textarea className="textarea" placeholder="Code explanation, one line per point" value={codeExplanation} onChange={(e) => setCodeExplanation(e.target.value)} />
              <input className="input" placeholder="Common mistake (optional)" value={mistake} onChange={(e) => setMistake(e.target.value)} />
              <fieldset className="space-y-2 border-t border-[var(--border)] pt-3">
                <legend className="label">Knowledge check</legend>
                <input className="input" placeholder="Question" value={questionPrompt} onChange={(e) => setQuestionPrompt(e.target.value)} required />
                {options.map((option, index) => (
                  <div key={index} className="flex gap-2 items-center">
                    <input type="radio" name="correct" checked={answerIndex === index} onChange={() => setAnswerIndex(index)} aria-label={`Option ${index + 1} is correct`} />
                    <input className="input" placeholder={`Option ${index + 1}`} value={option} onChange={(e) => setOptions((prev) => prev.map((o, i) => (i === index ? e.target.value : o)))} />
                  </div>
                ))}
                <input className="input" placeholder="Explanation shown after answering" value={questionExplanation} onChange={(e) => setQuestionExplanation(e.target.value)} required />
                <input className="input" placeholder="Hint for a wrong answer" value={questionHint} onChange={(e) => setQuestionHint(e.target.value)} />
              </fieldset>
              <fieldset className="space-y-2 border-t border-[var(--border)] pt-3">
                <legend className="label">Coding exercise (optional)</legend>
                <input className="input" placeholder="Exercise title" value={exerciseTitle} onChange={(e) => setExerciseTitle(e.target.value)} />
                <textarea className="textarea" placeholder="Instructions" value={exerciseInstructions} onChange={(e) => setExerciseInstructions(e.target.value)} />
                <textarea className="textarea font-mono text-sm" placeholder="Starter code" value={exerciseStarter} onChange={(e) => setExerciseStarter(e.target.value)} />
                <textarea className="textarea font-mono text-sm" placeholder="Solution code" value={exerciseSolution} onChange={(e) => setExerciseSolution(e.target.value)} />
                <input className="input font-mono text-sm" placeholder="Test expression, e.g. add(2, 3)" value={exerciseTestCode} onChange={(e) => setExerciseTestCode(e.target.value)} />
                <input className="input font-mono text-sm" placeholder="Expected value (JSON)" value={exerciseTestExpected} onChange={(e) => setExerciseTestExpected(e.target.value)} />
              </fieldset>
              <button type="submit" className="btn btn-primary" disabled={busy}>
                Create lesson
              </button>
            </form>
          </div>

          {editing && (
            <form
              className="card p-5 space-y-3 border-[var(--accent)]"
              onSubmit={async (event) => {
                event.preventDefault();
                let parsed: Block[];
                try {
                  parsed = JSON.parse(editContent) as Block[];
                } catch {
                  setMessage({ text: "The content JSON is not valid.", ok: false });
                  return;
                }
                const ok = await post(
                  {
                    action: "update-lesson",
                    lessonId: editing.id,
                    title: editTitle,
                    summary: editSummary,
                    instructorNotes: editNotes,
                    content: parsed,
                  },
                  "Lesson saved."
                );
                if (ok) setEditing(null);
              }}
            >
              <h2 className="font-display text-xl">Editing: {editing.title}</h2>
              <input className="input" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
              <textarea className="textarea" value={editSummary} onChange={(e) => setEditSummary(e.target.value)} />
              <textarea className="textarea" placeholder="Instructor notes" value={editNotes} onChange={(e) => setEditNotes(e.target.value)} />
              <label className="label" htmlFor="content-json">
                Content blocks (JSON)
              </label>
              <textarea id="content-json" className="textarea font-mono text-xs min-h-[320px]" value={editContent} onChange={(e) => setEditContent(e.target.value)} />
              <div className="flex gap-2">
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  Save changes
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="space-y-4">
            {modules.map((module) => (
              <details key={module.id} className="card p-4">
                <summary className="cursor-pointer font-display text-lg">
                  {module.order}. {module.title}{" "}
                  <span className="text-sm text-[var(--muted)]">({module.lessons.length} lessons)</span>
                </summary>
                <div className="overflow-x-auto mt-3">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs uppercase tracking-wider text-[var(--muted)] border-b border-[var(--border)]">
                        <th className="py-2 pr-3">#</th>
                        <th className="py-2 pr-3">Lesson</th>
                        <th className="py-2 pr-3">Completions</th>
                        <th className="py-2 pr-3">Average</th>
                        <th className="py-2 pr-3">Status</th>
                        <th className="py-2" />
                      </tr>
                    </thead>
                    <tbody>
                      {module.lessons.map((lesson) => (
                        <tr key={lesson.id} className="border-b border-[var(--border)] last:border-0">
                          <td className="py-2 pr-3 font-mono">{lesson.order}</td>
                          <td className="py-2 pr-3">
                            <div className="font-medium">{lesson.title}</div>
                            <div className="text-xs text-[var(--muted)]">{lesson.slug}</div>
                          </td>
                          <td className="py-2 pr-3 font-mono">{lesson.completed}</td>
                          <td className="py-2 pr-3 font-mono">{lesson.average === null ? "—" : `${lesson.average}%`}</td>
                          <td className="py-2 pr-3">
                            <span className={`badge ${lesson.published ? "badge-accent" : "badge-warn"}`}>
                              {lesson.published ? "Published" : "Hidden"}
                            </span>
                          </td>
                          <td className="py-2">
                            <div className="flex flex-wrap gap-1">
                              <button type="button" className="btn btn-secondary btn-sm" onClick={() => startEdit(lesson)}>
                                Edit
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => void post({ action: "update-lesson", lessonId: lesson.id, published: !lesson.published }, "Visibility updated.")}
                              >
                                {lesson.published ? "Unpublish" : "Publish"}
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                disabled={lesson.order <= 1}
                                onClick={() => void post({ action: "update-lesson", lessonId: lesson.id, order: lesson.order - 1 }, "Order updated.")}
                              >
                                ↑
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                disabled={lesson.order >= module.lessons.length}
                                onClick={() => void post({ action: "update-lesson", lessonId: lesson.id, order: lesson.order + 1 }, "Order updated.")}
                              >
                                ↓
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            ))}
          </div>
        </section>
      )}

      {tab === "users" && (
        <section className="card overflow-x-auto">
          <div className="flex flex-wrap items-center justify-between gap-3 p-3">
            <p className="text-sm text-[var(--muted)]">
              Showing {filteredUsers.length} of {users.length} registered accounts.
            </p>
            <input
              className="input max-w-sm"
              type="search"
              placeholder="Search name, email or role"
              aria-label="Search registered users"
              value={userSearch}
              onChange={(event) => setUserSearch(event.target.value)}
            />
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-[var(--muted)] border-b border-[var(--border)]">
                <th className="p-3">Name</th>
                <th className="p-3">Email</th>
                <th className="p-3">Joined</th>
                <th className="p-3">Role</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => (
                <tr key={user.id} className="border-b border-[var(--border)] last:border-0">
                  <td className="p-3 font-medium">{user.name}</td>
                  <td className="p-3 text-[var(--muted)]">{user.email}</td>
                  <td className="p-3 text-[var(--muted)]">{formatDate(user.createdAt)}</td>
                  <td className="p-3">
                    <select
                      className="select max-w-[160px]"
                      value={user.role}
                      onChange={(e) => void post({ action: "set-role", userId: user.id, role: e.target.value }, "Role updated.")}
                      aria-label={`Role for ${user.name}`}
                      disabled={busy || user.email.toLowerCase() === configuredAdminEmail}
                    >
                      <option value="student">student</option>
                      <option value="instructor">instructor</option>
                      <option value="admin" disabled={user.email.toLowerCase() !== configuredAdminEmail}>
                        admin
                      </option>
                    </select>
                  </td>
                </tr>
              ))}
              {filteredUsers.length === 0 && (
                <tr>
                  <td className="p-3 text-[var(--muted)]" colSpan={4}>
                    No registered users match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      )}

      {tab === "certificates" && (
        <section className="card p-4">
          {certificates.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No certificates have been issued yet.</p>
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {certificates.map((certificate) => (
                <li key={certificate.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-medium">{certificate.user}</p>
                    <p className="text-xs text-[var(--muted)]">
                      {certificate.title} · {formatDate(certificate.issuedAt)}
                    </p>
                  </div>
                  <a href={`/certificates/${certificate.code}`} className="font-mono text-sm underline">
                    {certificate.code}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
