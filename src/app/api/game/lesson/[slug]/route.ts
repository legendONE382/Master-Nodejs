import { eq } from "drizzle-orm";
import { db } from "@/db";
import * as s from "@/db/schema";
import { apiError, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { getLessonDetail } from "@/lib/queries";

/** Lesson content for a game mission. Same content, same engine, same record. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const user = await requireUser();
    const { slug } = await params;
    const detail = await getLessonDetail(slug, user.id, user.role);
    if (!detail) return ok({ error: "Mission not found" }, 404);
    const [quest] = await db.select().from(s.quests).where(eq(s.quests.lessonId, detail.lesson.id)).limit(1);
    const savedCode: Record<string, string> = {};
    for (const submission of detail.submissions) {
      const exercise = detail.exercises.find((e) => e.id === submission.exerciseId);
      if (exercise && !savedCode[exercise.slug]) savedCode[exercise.slug] = submission.code;
    }
    return ok({
      lesson: {
        slug: detail.lesson.slug,
        title: detail.lesson.title,
        summary: detail.lesson.summary,
        objectives: detail.lesson.objectives,
        content: detail.lesson.content,
        kind: detail.lesson.kind,
      },
      moduleTitle: detail.module.title,
      quest: quest ? { slug: quest.slug, title: quest.title, story: quest.story, steps: quest.steps, boss: quest.boss } : null,
      status: detail.index.status,
      bestScore: detail.attempts.length ? Math.max(...detail.attempts.map((a) => a.score)) : null,
      exercises: detail.exercises.map((e) => ({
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
      })),
      assessment: detail.assessment
        ? {
            slug: detail.assessment.slug,
            title: detail.assessment.title,
            questions: detail.assessment.questions,
            passScore: detail.assessment.passScore,
          }
        : null,
      savedCode,
    });
  } catch (error) {
    return apiError(error);
  }
}
