import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import * as s from "@/db/schema";
import { apiError, ok } from "@/lib/api";
import { assertSameOrigin, requireUser } from "@/lib/auth";

const schema = z.object({ code: z.string().trim().min(4).max(12) });

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const body = schema.parse(await req.json());
    const [classroom] = await db
      .select()
      .from(s.classrooms)
      .where(eq(s.classrooms.code, body.code.toUpperCase()))
      .limit(1);
    if (!classroom || classroom.archived) {
      return ok({ error: "No active class matches that code." }, 404);
    }
    if (classroom.instructorId === user.id) {
      return ok({ error: "You already teach this class." }, 400);
    }
    const [existing] = await db
      .select()
      .from(s.classroomMembers)
      .where(and(eq(s.classroomMembers.classroomId, classroom.id), eq(s.classroomMembers.userId, user.id)))
      .limit(1);
    if (existing) return ok({ classroom, alreadyJoined: true });
    await db.insert(s.classroomMembers).values({ classroomId: classroom.id, userId: user.id });
    const classAssignments = await db
      .select({ id: s.assignments.id })
      .from(s.assignments)
      .where(eq(s.assignments.classroomId, classroom.id));
    for (const assignment of classAssignments) {
      await db
        .insert(s.assignmentSubmissions)
        .values({ assignmentId: assignment.id, userId: user.id, status: "assigned" })
        .onConflictDoNothing();
    }
    return ok({ classroom }, 201);
  } catch (error) {
    return apiError(error);
  }
}
