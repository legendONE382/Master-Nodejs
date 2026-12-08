import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import * as s from "@/db/schema";
import { apiError, ok } from "@/lib/api";
import { assertSameOrigin, requireUser } from "@/lib/auth";
import { CAPSTONE_MILESTONES } from "@/content";
import { issueCertificateIfEligible } from "@/lib/progress";

const capstoneSubmit = z.object({
  action: z.literal("submit"),
  key: z.string().min(1),
  repoUrl: z.string().trim().url("Enter a valid repository or deployment URL").max(300),
  notes: z.string().trim().min(10, "Describe what you built").max(3000),
});

const capstoneReview = z.object({
  action: z.literal("review"),
  studentId: z.number().int().positive(),
  key: z.string().min(1),
  status: z.enum(["approved", "needs_work"]),
  feedback: z.string().trim().min(3).max(2000),
});

const capstoneSchema = z.discriminatedUnion("action", [capstoneSubmit, capstoneReview]);

export async function PUT(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const body = capstoneSchema.parse(await req.json());
    const milestone = CAPSTONE_MILESTONES.find((m) => m.key === body.key);
    if (!milestone) return ok({ error: "Unknown milestone" }, 404);

    if (body.action === "submit") {
      const [moduleRow] = await db
        .select()
        .from(s.modules)
        .where(eq(s.modules.slug, milestone.moduleSlug))
        .limit(1);
      if (moduleRow) {
        const [assessment] = await db
          .select()
          .from(s.assessments)
          .where(and(eq(s.assessments.moduleId, moduleRow.id), eq(s.assessments.kind, "module")))
          .limit(1);
        const passed = assessment
          ? await db
              .select({ id: s.assessmentAttempts.id })
              .from(s.assessmentAttempts)
              .where(
                and(
                  eq(s.assessmentAttempts.userId, user.id),
                  eq(s.assessmentAttempts.assessmentId, assessment.id),
                  eq(s.assessmentAttempts.passed, true)
                )
              )
              .limit(1)
          : [];
        if (assessment && !passed.length) {
          return ok(
            { error: `Pass the ${moduleRow.title} assessment before submitting this milestone.` },
            403
          );
        }
      }
      await db
        .insert(s.capstoneMilestones)
        .values({
          userId: user.id,
          key: body.key,
          status: "submitted",
          repoUrl: body.repoUrl,
          notes: body.notes,
          submittedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [s.capstoneMilestones.userId, s.capstoneMilestones.key],
          set: {
            status: "submitted",
            repoUrl: body.repoUrl,
            notes: body.notes,
            submittedAt: new Date(),
            reviewedAt: null,
          },
        });
      return ok({ ok: true });
    }

    if (user.role === "student") return ok({ error: "Only instructors can review milestones." }, 403);
    await db
      .insert(s.capstoneMilestones)
      .values({
        userId: body.studentId,
        key: body.key,
        status: body.status,
        feedback: body.feedback,
        reviewedBy: user.id,
        reviewedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [s.capstoneMilestones.userId, s.capstoneMilestones.key],
        set: {
          status: body.status,
          feedback: body.feedback,
          reviewedBy: user.id,
          reviewedAt: new Date(),
        },
      });
    const code = await issueCertificateIfEligible(body.studentId);
    return ok({ ok: true, certificate: code });
  } catch (error) {
    return apiError(error);
  }
}

/** Pending milestone reviews for instructors and administrators. */
export async function GET() {
  try {
    await requireUser(["instructor", "admin"]);
    const pending = await db
      .select({
        id: s.capstoneMilestones.id,
        key: s.capstoneMilestones.key,
        status: s.capstoneMilestones.status,
        repoUrl: s.capstoneMilestones.repoUrl,
        notes: s.capstoneMilestones.notes,
        submittedAt: s.capstoneMilestones.submittedAt,
        student: s.users.name,
        studentId: s.users.id,
      })
      .from(s.capstoneMilestones)
      .innerJoin(s.users, eq(s.users.id, s.capstoneMilestones.userId))
      .where(inArray(s.capstoneMilestones.status, ["submitted", "needs_work"]))
      .orderBy(s.capstoneMilestones.submittedAt);
    return ok({ pending });
  } catch (error) {
    return apiError(error);
  }
}
