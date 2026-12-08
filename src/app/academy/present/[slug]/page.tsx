import { notFound, redirect } from "next/navigation";
import { PresentationView } from "@/components/PresentationView";
import { getSessionUser } from "@/lib/auth";
import { getLessonDetail } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function PresentPage({ params }: { params: Promise<{ slug: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role === "student") redirect("/academy");
  const { slug } = await params;
  const detail = await getLessonDetail(slug, user.id, user.role);
  if (!detail) notFound();

  return (
    <PresentationView
      lesson={{
        slug: detail.lesson.slug,
        title: detail.lesson.title,
        summary: detail.lesson.summary,
        objectives: detail.lesson.objectives,
        content: detail.lesson.content,
        instructorNotes: detail.lesson.instructorNotes,
        kind: detail.lesson.kind,
      }}
      module={{
        slug: detail.module.slug,
        title: detail.module.title,
        order: detail.module.order,
        regionName: detail.module.region.name,
      }}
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
      assessmentQuestions={detail.assessment?.questions ?? []}
      previous={detail.previous ? { slug: detail.previous.slug, title: detail.previous.title } : null}
      next={detail.next ? { slug: detail.next.slug, title: detail.next.title } : null}
      showNotes
    />
  );
}
