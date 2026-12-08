import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { ClassroomPanel } from "@/components/instructor/ClassroomPanel";
import { getSessionUser } from "@/lib/auth";
import { getClassroomDetail } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function ClassroomPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role === "student") redirect("/academy");
  const { id } = await params;
  const detail = await getClassroomDetail(Number(id), user.id);
  if (!detail) notFound();

  const completed = detail.students.reduce((sum, s) => sum + s.completed, 0);
  const possible = detail.students.length * detail.students[0]?.total || 0;
  const struggling = detail.students.filter((s) => s.struggling).length;

  return (
    <>
      <SiteHeader user={{ name: user.name, role: user.role }} />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <nav className="text-sm text-[var(--muted)]">
          <Link href="/instructor" className="hover:underline inline-flex items-center gap-1">
            <ArrowLeft className="w-4 h-4" />
            Teaching
          </Link>
        </nav>
        <header className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl">{detail.classroom.name}</h1>
              <p className="text-[var(--muted)]">{detail.classroom.description}</p>
            </div>
            <div className="card p-3 text-center">
              <p className="text-xs uppercase tracking-wider text-[var(--muted)]">Join code</p>
              <p className="font-mono text-2xl font-bold tracking-widest">{detail.classroom.code}</p>
            </div>
          </div>
          <dl className="grid gap-3 sm:grid-cols-3">
            <div className="card p-4">
              <dt className="text-sm text-[var(--muted)]">Students</dt>
              <dd className="font-display text-2xl">{detail.students.length}</dd>
            </div>
            <div className="card p-4">
              <dt className="text-sm text-[var(--muted)]">Class completion</dt>
              <dd className="font-display text-2xl">{possible ? Math.round((completed / possible) * 100) : 0}%</dd>
            </div>
            <div className="card p-4">
              <dt className="text-sm text-[var(--muted)]">Students struggling</dt>
              <dd className="font-display text-2xl">{struggling}</dd>
            </div>
          </dl>
        </header>

        <ClassroomPanel
          classroomId={detail.classroom.id}
          students={detail.students.map((s) => ({
            ...s,
            lastActive: s.lastActive ? s.lastActive.toISOString() : null,
            recentAttempts: s.recentAttempts.map((a) => ({
              score: a.score,
              passed: a.passed,
              title: a.title,
              createdAt: a.createdAt.toISOString(),
            })),
          }))}
          assignments={detail.assignments.map((a) => ({
            id: a.id,
            title: a.title,
            instructions: a.instructions,
            kind: a.kind,
            lessonSlugs: a.lessonSlugs,
            dueAt: a.dueAt ? a.dueAt.toISOString() : null,
            submissions: a.submissions.map((sub) => ({
              id: sub.id,
              userId: sub.userId,
              student: sub.student,
              status: sub.status,
              score: sub.score,
              response: sub.response,
              feedback: sub.feedback,
              submittedAt: sub.submittedAt ? sub.submittedAt.toISOString() : null,
            })),
          }))}
          announcements={detail.announcements.map((a) => ({
            id: a.id,
            body: a.body,
            author: a.author,
            createdAt: a.createdAt.toISOString(),
          }))}
          notes={detail.notes.map((n) => ({
            id: n.id,
            studentId: n.studentId,
            student: n.student,
            body: n.body,
            createdAt: n.createdAt.toISOString(),
          }))}
          modules={detail.curriculum.modules.map((m) => ({
            slug: m.slug,
            title: m.title,
            lessons: m.lessons.map((l) => ({ slug: l.slug, title: l.title })),
          }))}
        />
      </main>
    </>
  );
}
