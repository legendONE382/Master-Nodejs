import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import * as s from "@/db/schema";
import { apiError, ok } from "@/lib/api";
import { assertSameOrigin, requireUser } from "@/lib/auth";
import { touchLesson } from "@/lib/progress";

const schema = z.object({
  lessonSlug: z.string().min(1),
  seconds: z.number().int().min(0).max(3600).default(0),
});

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const body = schema.parse(await req.json());
    const [lesson] = await db
      .select({ id: s.lessons.id })
      .from(s.lessons)
      .where(eq(s.lessons.slug, body.lessonSlug))
      .limit(1);
    if (!lesson) return ok({ error: "Lesson not found" }, 404);
    await touchLesson(user.id, lesson.id, body.seconds);
    return ok({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
