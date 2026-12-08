import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import * as s from "@/db/schema";
import { apiError, clientKey, ok, rateLimit } from "@/lib/api";
import { assertSameOrigin, requireUser } from "@/lib/auth";
import { gradeAssessment } from "@/lib/grading";
import { codeResultsForQuestions, recordAssessmentAttempt } from "@/lib/progress";

const schema = z.object({ answers: z.record(z.string(), z.unknown()).default({}) });

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const limit = rateLimit(`${clientKey(req, "attempt")}:${user.id}`, 30, 60_000);
    if (!limit.allowed) {
      return ok({ error: `Too many attempts. Wait ${limit.retryAfter} seconds.` }, 429);
    }
    const { slug } = await params;
    const body = schema.parse(await req.json());
    const [assessment] = await db
      .select()
      .from(s.assessments)
      .where(eq(s.assessments.slug, slug))
      .limit(1);
    if (!assessment) return ok({ error: "Assessment not found" }, 404);
    const codeResults = await codeResultsForQuestions(user.id, assessment.questions);
    const grade = gradeAssessment(assessment.questions, body.answers, assessment.passScore, codeResults);
    const outcome = await recordAssessmentAttempt(user.id, assessment.id, grade, body.answers);
    return ok({
      score: grade.score,
      passed: grade.passed,
      passScore: assessment.passScore,
      results: grade.results,
      firstPass: outcome.firstPass,
      status: outcome.status,
      newAchievements: outcome.newAchievements,
    });
  } catch (error) {
    return apiError(error);
  }
}
