import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Lock } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { LessonEngine } from "@/components/LessonEngine";
import { getSessionUser } from "@/lib/auth";
import { getLessonDetail } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const { slug } = await params;
  const detail = await getLessonDetail(slug, user.id, user.role);
  if (!detail) notFound();

  if (!detail.index.unlocked) {
    const prerequisite = detail.previous ?? detail.module.lessons[0];
    return (
      <>
        <SiteHeader user={{ name: user.name, role: user.role }} />
        <main className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
          <Lock className="w-8 h-8 mx-auto text-[var(--muted)]" />
          <h1 className="font-display text-2xl">{detail.lesson.title} is locked</h1>
          <p className="text-[var(--muted)]">
            Lessons unlock in order so that each one builds on the previous. Finish the lesson before this one to
            continue.
          </p>
          {prerequisite && (
            <Link href={`/academy/lessons/${prerequisite.slug}`} className="btn btn-primary">
              Go to {prerequisite.title}
            </Link>
          )}
        </main>
      </>
    );
  }

  const savedCode: Record<string, string> = {};
  for (const submission of detail.submissions) {
    const exercise = detail.exercises.find((e) => e.id === submission.exerciseId);
    if (exercise && !savedCode[exercise.slug]) savedCode[exercise.slug] = submission.code;
  }
  const bestScore = detail.attempts.length ? Math.max(...detail.attempts.map((a) => a.score)) : null;

  return (
    <>
      <SiteHeader user={{ name: user.name, role: user.role }} />
      <LessonEngine
        lesson={{
          slug: detail.lesson.slug,
          title: detail.lesson.title,
          summary: detail.lesson.summary,
          objectives: detail.lesson.objectives,
          content: detail.lesson.content,
          kind: detail.lesson.kind,
          estimatedMinutes: detail.lesson.estimatedMinutes,
        }}
        module={{ slug: detail.module.slug, title: detail.module.title, regionName: detail.module.region.name }}
        exercises={detail.exercises.map((e) => ({
          slug: e.slug,
          title: e.title,
          kind: e.kind,
          mode: e.mode,
          instructions: e.instructions,
          explanation: e.explanation,
          starterCode: e.starterCode,
          solutionCode: e.solutionCode,
          hints: e.hints,
          points: e.points,
        }))}
        assessment={
          detail.assessment
            ? {
                slug: detail.assessment.slug,
                title: detail.assessment.title,
                questions: detail.assessment.questions,
                passScore: detail.assessment.passScore,
              }
            : null
        }
        status={detail.index.status}
        bestScore={bestScore}
        savedCode={savedCode}
        previous={detail.previous ? { slug: detail.previous.slug, title: detail.previous.title } : null}
        next={detail.next ? { slug: detail.next.slug, title: detail.next.title, unlocked: detail.next.unlocked } : null}
        role={user.role}
        allowTimed={user.settings.timeChallenges}
        questSlug={detail.quest?.slug ?? null}
      />
    </>
  );
}
