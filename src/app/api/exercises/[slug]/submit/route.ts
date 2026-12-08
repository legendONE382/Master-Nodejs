import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import * as s from "@/db/schema";
import { apiError, clientKey, ok, rateLimit } from "@/lib/api";
import { assertSameOrigin, requireUser } from "@/lib/auth";
import { runExercise } from "@/lib/exercise-runner";
import { recordExerciseResult } from "@/lib/progress";
import { MAX_CODE_BYTES } from "@/lib/execution/types";

const schema = z.object({ code: z.string().max(MAX_CODE_BYTES) });

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const limit = rateLimit(`${clientKey(req, "submit")}:${user.id}`, 30, 60_000);
    if (!limit.allowed) {
      return ok({ error: `Too many submissions. Wait ${limit.retryAfter} seconds.` }, 429);
    }
    const { slug } = await params;
    const body = schema.parse(await req.json());
    const [exercise] = await db.select().from(s.exercises).where(eq(s.exercises.slug, slug)).limit(1);
    if (!exercise) return ok({ error: "Exercise not found" }, 404);
    const run = await runExercise(exercise, body.code);
    const outcome = await recordExerciseResult(
      user.id,
      exercise.id,
      body.code,
      run.passed,
      run.js ? run.js.tests : run.sql?.rows ?? []
    );
    return ok({
      passed: run.passed,
      kind: run.kind,
      result: run.js ?? run.sql,
      firstPass: outcome.firstPass,
      status: outcome.status,
      newAchievements: outcome.newAchievements,
      dailyCompleted: outcome.dailyCompleted,
    });
  } catch (error) {
    return apiError(error);
  }
}
