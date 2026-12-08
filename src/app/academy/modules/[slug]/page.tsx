import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Gamepad2, Lock } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { StatusIcon, ProgressBar, STATUS_TEXT } from "@/components/StatusBadge";
import { getSessionUser } from "@/lib/auth";
import { getCurriculumForUser } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function ModulePage({ params }: { params: Promise<{ slug: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const { slug } = await params;
  const curriculum = await getCurriculumForUser(user.id, user.role);
  const courseModule = curriculum.modules.find((m) => m.slug === slug);
  if (!courseModule) notFound();

  return (
    <>
      <SiteHeader user={{ name: user.name, role: user.role }} />
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <nav className="text-sm text-[var(--muted)]">
          <Link href="/academy" className="hover:underline inline-flex items-center gap-1">
            <ArrowLeft className="w-4 h-4" />
            Academy
          </Link>
        </nav>
        <header className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
            Module {courseModule.order} · {courseModule.region.name}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl">{courseModule.title}</h1>
          <p className="text-[var(--muted)] max-w-2xl">{courseModule.description}</p>
          <div className="max-w-sm space-y-1.5">
            <ProgressBar value={courseModule.percent} label={`${courseModule.title} progress`} />
            <p className="text-xs text-[var(--muted)]">
              {courseModule.completed} of {courseModule.total} lessons completed
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/game?region=${courseModule.region.slug}`} className="btn btn-secondary btn-sm">
              <Gamepad2 className="w-4 h-4" />
              Explore {courseModule.region.name}
            </Link>
          </div>
          {!courseModule.unlocked && (
            <p className="card-flat p-3 text-sm text-[var(--warn)]">
              This module is locked. Pass the previous module&apos;s assessment to unlock it. Progress cannot be skipped
              by collecting XP.
            </p>
          )}
        </header>

        <ol className="divide-y divide-[var(--border)] card">
          {courseModule.lessons.map((lesson) => (
            <li key={lesson.id}>
              {lesson.unlocked ? (
                <Link
                  href={`/academy/lessons/${lesson.slug}`}
                  className="flex items-start gap-3 p-4 hover:bg-[var(--surface-2)] transition-colors"
                >
                  <StatusIcon status={lesson.status} className="w-5 h-5 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{lesson.title}</span>
                      {lesson.kind === "practical" && <span className="badge badge-info">Practical</span>}
                      {lesson.kind === "assessment" && <span className="badge badge-warn">Assessment</span>}
                    </div>
                    <p className="text-sm text-[var(--muted)] mt-0.5">{lesson.summary}</p>
                    <p className="text-xs text-[var(--muted)] mt-1">
                      {STATUS_TEXT[lesson.status]}
                      {lesson.score !== null ? ` · best ${lesson.score}%` : ""} · {lesson.estimatedMinutes} min
                    </p>
                  </div>
                </Link>
              ) : (
                <div className="flex items-start gap-3 p-4 opacity-60">
                  <Lock className="w-5 h-5 mt-0.5 text-[var(--muted)]" aria-label="Locked" />
                  <div>
                    <span className="font-medium">{lesson.title}</span>
                    <p className="text-sm text-[var(--muted)]">Complete the previous lesson to unlock.</p>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ol>
      </main>
    </>
  );
}
