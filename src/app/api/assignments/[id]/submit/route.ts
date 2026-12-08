import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import * as s from "@/db/schema";
import { apiError, ok } from "@/lib/api";
import { assertSameOrigin, requireUser } from "@/lib/auth";

const schema = z.object({ response: z.string().trim().min(3, "Add a short note about your work").max(2000) });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const { id } = await params;
    const assignmentId = Number(id);
    const body = schema.parse(await req.json());
    const [submission] = await db
      .select()
      .from(s.assignmentSubmissions)
      .where(
        and(eq(s.assignmentSubmissions.assignmentId, assignmentId), eq(s.assignmentSubmissions.userId, user.id))
      )
      .limit(1);
    if (!submission) return ok({ error: "This assignment is not assigned to you." }, 404);
    await db
      .update(s.assignmentSubmissions)
      .set({ response: body.response, status: "submitted", submittedAt: new Date() })
      .where(eq(s.assignmentSubmissions.id, submission.id));
    return ok({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
