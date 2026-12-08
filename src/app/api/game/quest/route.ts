import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import * as s from "@/db/schema";
import { apiError, ok } from "@/lib/api";
import { assertSameOrigin, requireUser } from "@/lib/auth";

const schema = z.object({
  questSlug: z.string().min(1),
  stepKey: z.string().min(1).max(40),
});

/**
 * Records a completed mission step. Mission completion itself is derived from
 * lesson progress, so the two academies can never disagree.
 */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const body = schema.parse(await req.json());
    const [quest] = await db.select().from(s.quests).where(eq(s.quests.slug, body.questSlug)).limit(1);
    if (!quest) return ok({ error: "Quest not found" }, 404);
    if (!quest.steps.some((step) => step.key === body.stepKey)) {
      return ok({ error: "Unknown mission step" }, 400);
    }
    const [existing] = await db
      .select()
      .from(s.questProgress)
      .where(and(eq(s.questProgress.userId, user.id), eq(s.questProgress.questId, quest.id)))
      .limit(1);
    const stepsDone = Array.from(new Set([...(existing?.stepsDone ?? []), body.stepKey]));
    if (existing) {
      await db
        .update(s.questProgress)
        .set({ stepsDone, status: "active" })
        .where(eq(s.questProgress.id, existing.id));
    } else {
      await db.insert(s.questProgress).values({
        userId: user.id,
        questId: quest.id,
        stepsDone,
        status: "active",
      });
    }
    return ok({ stepsDone });
  } catch (error) {
    return apiError(error);
  }
}
