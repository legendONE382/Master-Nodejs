import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import * as s from "@/db/schema";
import { apiError, ok } from "@/lib/api";
import { assertSameOrigin, requireUser } from "@/lib/auth";

const createAssignment = z.object({
  action: z.literal("create-assignment"),
  title: z.string().trim().min(3).max(120),
  instructions: z.string().trim().max(1000).default(""),
  kind: z.enum(["lessons", "module", "quiz"]),
  lessonSlugs: z.array(z.string()).default([]),
  moduleSlug: z.string().optional(),
  assessmentSlug: z.string().optional(),
  dueAt: z.string().optional(),
});

const announcement = z.object({
  action: z.literal("announce"),
  body: z.string().trim().min(3, "Write an announcement").max(1000),
});

const feedback = z.object({
  action: z.literal("feedback"),
  studentId: z.number().int().positive(),
  body: z.string().trim().min(3, "Write your feedback").max(1000),
});

const grade = z.object({
  action: z.literal("grade"),
  submissionId: z.number().int().positive(),
  score: z.number().int().min(0).max(100).nullable(),
  feedback: z.string().trim().max(1000).default(""),
});

const archive = z.object({ action: z.literal("archive") });

const schema = z.discriminatedUnion("action", [createAssignment, announcement, feedback, grade, archive]);

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(req);
    const user = await requireUser(["instructor", "admin"]);
    const { id } = await params;
    const classroomId = Number(id);
    const [classroom] = await db
      .select()
      .from(s.classrooms)
      .where(and(eq(s.classrooms.id, classroomId), eq(s.classrooms.instructorId, user.id)))
      .limit(1);
    if (!classroom) return ok({ error: "Class not found" }, 404);
    const body = schema.parse(await req.json());

    if (body.action === "create-assignment") {
      if (!body.lessonSlugs.length && !body.moduleSlug) {
        return ok({ error: "Choose at least one lesson or a module." }, 400);
      }
      const [assignment] = await db
        .insert(s.assignments)
        .values({
          classroomId,
          title: body.title,
          instructions: body.instructions,
          kind: body.kind,
          lessonSlugs: body.lessonSlugs,
          moduleSlug: body.moduleSlug ?? null,
          assessmentSlug: body.assessmentSlug ?? null,
          dueAt: body.dueAt ? new Date(body.dueAt) : null,
        })
        .returning();
      const members = await db
        .select({ userId: s.classroomMembers.userId })
        .from(s.classroomMembers)
        .where(eq(s.classroomMembers.classroomId, classroomId));
      if (members.length) {
        await db
          .insert(s.assignmentSubmissions)
          .values(members.map((m) => ({ assignmentId: assignment.id, userId: m.userId, status: "assigned" as const })))
          .onConflictDoNothing();
      }
      return ok({ assignment }, 201);
    }

    if (body.action === "announce") {
      const [row] = await db
        .insert(s.announcements)
        .values({ classroomId, authorId: user.id, body: body.body })
        .returning();
      return ok({ announcement: row }, 201);
    }

    if (body.action === "feedback") {
      const [member] = await db
        .select()
        .from(s.classroomMembers)
        .where(and(eq(s.classroomMembers.classroomId, classroomId), eq(s.classroomMembers.userId, body.studentId)))
        .limit(1);
      if (!member) return ok({ error: "That student is not in this class." }, 404);
      const [row] = await db
        .insert(s.feedbackNotes)
        .values({ classroomId, studentId: body.studentId, authorId: user.id, body: body.body })
        .returning();
      return ok({ feedback: row }, 201);
    }

    if (body.action === "grade") {
      const [submission] = await db
        .select({ id: s.assignmentSubmissions.id })
        .from(s.assignmentSubmissions)
        .innerJoin(s.assignments, eq(s.assignments.id, s.assignmentSubmissions.assignmentId))
        .where(
          and(
            eq(s.assignmentSubmissions.id, body.submissionId),
            eq(s.assignments.classroomId, classroomId)
          )
        )
        .limit(1);
      if (!submission) return ok({ error: "Submission not found" }, 404);
      await db
        .update(s.assignmentSubmissions)
        .set({
          score: body.score,
          feedback: body.feedback,
          status: "reviewed",
          gradedBy: user.id,
          gradedAt: new Date(),
        })
        .where(eq(s.assignmentSubmissions.id, body.submissionId));
      return ok({ ok: true });
    }

    await db.update(s.classrooms).set({ archived: true }).where(eq(s.classrooms.id, classroomId));
    return ok({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(req);
    const user = await requireUser(["instructor", "admin"]);
    const { id } = await params;
    const classroomId = Number(id);
    const [classroom] = await db
      .select()
      .from(s.classrooms)
      .where(and(eq(s.classrooms.id, classroomId), eq(s.classrooms.instructorId, user.id)))
      .limit(1);
    if (!classroom) return ok({ error: "Class not found" }, 404);
    const [membership] = await db
      .select()
      .from(s.classroomMembers)
      .where(and(eq(s.classroomMembers.classroomId, classroomId), eq(s.classroomMembers.userId, user.id)))
      .limit(1);
    if (membership) {
      await db
        .delete(s.classroomMembers)
        .where(
          and(
            eq(s.classroomMembers.classroomId, classroomId),
            inArray(s.classroomMembers.userId, [user.id])
          )
        );
    }
    return ok({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
