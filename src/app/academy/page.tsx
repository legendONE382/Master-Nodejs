import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Award, Flame, Gamepad2, Lock, Clock, Code2, GraduationCap } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { StatusBadge, StatusIcon, ProgressBar } from "@/components/StatusBadge";
import { JoinClassForm } from "@/components/JoinClassForm";
import { getSessionUser } from "@/lib/auth";
import { getDashboard } from "@/lib/queries";
import { formatDate, formatDuration } from "@/lib/format";
import { levelForXp, xpForLevel } from "@/lib/grading";

export const dynamic = "force-dynamic";

export default async function AcademyDashboard() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/academy");
  const data = await getDashboard(user.id);
  const profile = data.profile;
  const xp = profile?.xp ?? 0;
  const level = levelForXp(xp);
  const nextLevelXp = xpForLevel(level + 1);
  const currentLevelXp = xpForLevel(level);
  const levelProgress = nextLevelXp > currentLevelXp ? Math.round(((xp - currentLevelXp) / (nextLevelXp - currentLevelXp)) * 100) : 0;

  return (
    <>
      <SiteHeader user={{ name: user.name, role: user.role }} />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-10">
        <section className="grid gap-6 lg:grid-cols-[1.4fr_1fr] items-start">
          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">Professional Academy</p>
            <h1 className="font-display text-3xl sm:text-4xl">Welcome back, {user.name.split(" ")[0]}.</h1>
            <p className="text-[var(--muted)] max-w-xl">
              {data.totals.completed === 0
                ? "Your record is empty, which is the right place to start. Begin with the first lesson in JavaScript Forest."
                : `You have completed ${data.totals.completed} of ${data.totals.lessons} lessons (${data.totals.percent}%).`}
            </p>
            {data.continueLesson && (
              <div className="card p-5 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="badge badge-accent">Continue learning</span>
                  <StatusBadge status={data.continueLesson.status} />
                </div>
                <h2 className="font-display text-2xl">{data.continueLesson.title}</h2>
                <p className="text-sm text-[var(--muted)]">
                  {data.continueLesson.moduleTitle} · about {data.continueLesson.estimatedMinutes} minutes
                </p>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/academy/lessons/${data.continueLesson.slug}`} className="btn btn-primary">
                    {data.continueLesson.status === "not_started" ? "Start lesson" : "Resume lesson"}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link href="/game" className="btn btn-secondary">
                    <Gamepad2 className="w-4 h-4" />
                    Continue in the game
                  </Link>
                </div>
              </div>
            )}
            {data.recommended && data.recommended.slug !== data.continueLesson?.slug && (
              <div className="card-flat p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">Recommended next</p>
                  <p className="font-medium">{data.recommended.title}</p>
                  <p className="text-sm text-[var(--muted)]">
                    {data.recommended.status === "needs_improvement"
                      ? "You attempted this assessment but did not pass. A retry is the best next step."
                      : data.recommended.summary}
                  </p>
                </div>
                <Link href={`/academy/lessons/${data.recommended.slug}`} className="btn btn-secondary btn-sm">
                  Open
                </Link>
              </div>
            )}
          </div>

          <aside className="card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">Level {level}</p>
                <p className="font-display text-2xl">{xp} XP</p>
              </div>
              <div className="text-right text-sm text-[var(--muted)]">
                <p>{profile?.coins ?? 0} coins</p>
                <p className="flex items-center gap-1 justify-end">
                  <Flame className="w-4 h-4 text-[var(--warn)]" />
                  {profile?.streakDays ?? 0} day streak
                </p>
              </div>
            </div>
            <ProgressBar value={levelProgress} label="Progress to next level" />
            <dl className="grid grid-cols-2 gap-3 text-sm pt-2 border-t border-[var(--border)]">
              <div>
                <dt className="text-[var(--muted)]">Lessons completed</dt>
                <dd className="font-semibold text-lg">
                  {data.totals.completed}/{data.totals.lessons}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--muted)]">Mastered</dt>
                <dd className="font-semibold text-lg">{data.totals.mastered}</dd>
              </div>
              <div>
                <dt className="text-[var(--muted)]">Exercises passed</dt>
                <dd className="font-semibold text-lg">{data.totals.passedExercises}</dd>
              </div>
              <div>
                <dt className="text-[var(--muted)]">Time learning</dt>
                <dd className="font-semibold text-lg">{formatDuration(data.totals.timeSpentSeconds)}</dd>
              </div>
            </dl>
            {data.totals.needsImprovement > 0 && (
              <p className="text-sm text-[var(--danger)]">
                {data.totals.needsImprovement} lesson{data.totals.needsImprovement === 1 ? "" : "s"} need another attempt.
              </p>
            )}
          </aside>
        </section>

        <section className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-2xl">Course curriculum</h2>
            <p className="text-sm text-[var(--muted)]">{data.curriculum.modules.length} modules</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.curriculum.modules.map((module) => (
              <Link
                key={module.id}
                href={`/academy/modules/${module.slug}`}
                className={`card p-4 flex flex-col gap-3 hover:border-[var(--accent)] transition-colors ${
                  module.unlocked ? "" : "opacity-70"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                      Module {module.order} · {module.region.name}
                    </p>
                    <h3 className="font-display text-lg leading-snug">{module.title}</h3>
                  </div>
                  {!module.unlocked && <Lock className="w-4 h-4 text-[var(--muted)] shrink-0" aria-label="Locked" />}
                </div>
                <p className="text-sm text-[var(--muted)] line-clamp-2 flex-1">{module.description}</p>
                <div className="space-y-1.5">
                  <ProgressBar value={module.percent} label={`${module.title} progress`} />
                  <p className="text-xs text-[var(--muted)]">
                    {module.completed}/{module.total} lessons
                    {!module.unlocked && " · pass the previous module assessment to unlock"}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="card p-5 space-y-3">
            <h2 className="font-display text-xl flex items-center gap-2">
              <Clock className="w-5 h-5 text-[var(--muted)]" />
              Upcoming lessons
            </h2>
            {data.upcoming.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">
                Nothing queued. Finish the lesson you are on, or revisit a lesson marked as needing improvement.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {data.upcoming.map((lesson) => (
                  <li key={lesson.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <Link href={`/academy/lessons/${lesson.slug}`} className="font-medium hover:underline">
                        {lesson.title}
                      </Link>
                      <p className="text-xs text-[var(--muted)]">
                        {lesson.moduleTitle} · {lesson.estimatedMinutes} min
                      </p>
                    </div>
                    <StatusIcon status={lesson.status} />
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card p-5 space-y-3">
            <h2 className="font-display text-xl flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-[var(--muted)]" />
              Recent assessment results
            </h2>
            {data.recentAttempts.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">No assessments taken yet. Each lesson ends with a short check.</p>
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {data.recentAttempts.map((attempt) => (
                  <li key={attempt.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium truncate">{attempt.title}</p>
                      <p className="text-xs text-[var(--muted)]">{formatDate(attempt.createdAt)}</p>
                    </div>
                    <span className={`badge ${attempt.passed ? "badge-accent" : "badge-danger"}`}>{attempt.score}%</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card p-5 space-y-3">
            <h2 className="font-display text-xl flex items-center gap-2">
              <Code2 className="w-5 h-5 text-[var(--muted)]" />
              Practical coding exercises
            </h2>
            {data.recentSubmissions.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">
                No code submitted yet. Lessons with a coding task let you write and run JavaScript in the browser.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {data.recentSubmissions.map((submission) => (
                  <li key={submission.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <Link href={`/academy/lessons/${submission.lessonSlug}`} className="font-medium hover:underline">
                        {submission.title}
                      </Link>
                      <p className="text-xs text-[var(--muted)]">{formatDate(submission.createdAt)}</p>
                    </div>
                    <span className={`badge ${submission.passed ? "badge-accent" : "badge-warn"}`}>
                      {submission.passed ? "Passed" : "Attempted"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card p-5 space-y-3">
            <h2 className="font-display text-xl flex items-center gap-2">
              <Award className="w-5 h-5 text-[var(--muted)]" />
              Learning achievements
            </h2>
            {data.earned.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">
                Achievements are earned by completing lessons, passing exercises and finishing modules.
              </p>
            ) : (
              <ul className="grid gap-2 sm:grid-cols-2">
                {data.earned.map((achievement) => (
                  <li key={achievement.slug} className="card-flat p-3">
                    <p className="font-medium text-sm">{achievement.title}</p>
                    <p className="text-xs text-[var(--muted)]">{achievement.description}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="card p-5 space-y-3">
            <h2 className="font-display text-xl">Completed modules</h2>
            {data.completedModules.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">
                A module is complete when every lesson in it is completed, including its final assessment.
              </p>
            ) : (
              <ul className="space-y-2">
                {data.completedModules.map((module) => (
                  <li key={module.id} className="flex items-center justify-between">
                    <span>{module.title}</span>
                    <span className="badge badge-accent">{module.total} lessons</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card p-5 space-y-4">
            <h2 className="font-display text-xl">Your classes</h2>
            {data.classrooms.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">You are not in a class yet. Enter the join code your teacher gave you.</p>
            ) : (
              <ul className="space-y-2">
                {data.classrooms.map((classroom) => (
                  <li key={classroom.id} className="card-flat p-3">
                    <p className="font-medium">{classroom.name}</p>
                    <p className="text-xs text-[var(--muted)]">Taught by {classroom.instructor}</p>
                  </li>
                ))}
              </ul>
            )}
            <JoinClassForm />
            {data.assignments.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">Assignments</h3>
                <ul className="divide-y divide-[var(--border)]">
                  {data.assignments.map((assignment) => (
                    <li key={assignment.id} className="py-2 flex items-center justify-between gap-3">
                      <div>
                        <p className="font-medium text-sm">{assignment.title}</p>
                        <p className="text-xs text-[var(--muted)]">
                          {assignment.classroomName}
                          {assignment.dueAt ? ` · due ${formatDate(assignment.dueAt)}` : ""}
                        </p>
                        {assignment.feedback && <p className="text-xs text-[var(--accent)] mt-1">Feedback: {assignment.feedback}</p>}
                      </div>
                      <span className="badge">{assignment.status.replace("_", " ")}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {data.feedback.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">Instructor feedback</h3>
                {data.feedback.map((note) => (
                  <p key={note.id} className="card-flat p-3 text-sm">
                    {note.body}
                    <span className="block text-xs text-[var(--muted)] mt-1">
                      {note.author} · {formatDate(note.createdAt)}
                    </span>
                  </p>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
    </>
  );
}
