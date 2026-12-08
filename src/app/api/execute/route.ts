import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import * as s from "@/db/schema";
import { apiError, clientKey, ok, rateLimit } from "@/lib/api";
import { assertSameOrigin, requireUser } from "@/lib/auth";
import { executeJavaScript, getProviderStatus, runSqlInSandbox } from "@/lib/execution";
import { MAX_CODE_BYTES } from "@/lib/execution/types";

const schema = z.object({
  code: z.string().max(MAX_CODE_BYTES),
  exerciseSlug: z.string().optional(),
});

export async function GET() {
  try {
    await requireUser();
    return ok({ provider: await getProviderStatus() });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const limit = rateLimit(`${clientKey(req, "execute")}:${user.id}`, 40, 60_000);
    if (!limit.allowed) {
      return ok({ error: `You are running code very quickly. Wait ${limit.retryAfter} seconds.` }, 429);
    }
    const body = schema.parse(await req.json());
    if (body.exerciseSlug) {
      const [exercise] = await db
        .select()
        .from(s.exercises)
        .where(eq(s.exercises.slug, body.exerciseSlug))
        .limit(1);
      if (exercise) {
        if (exercise.kind === "sql") {
          const result = await runSqlInSandbox({
            sql: body.code,
            referenceSql: exercise.solutionCode,
            expectedRows: exercise.expectedRows ?? undefined,
          });
          return ok({ kind: "sql", result });
        }
        const result = await executeJavaScript({ code: body.code, tests: exercise.tests });
        return ok({ kind: exercise.kind, result });
      }
    }
    const result = await executeJavaScript({ code: body.code });
    return ok({ kind: "js", result });
  } catch (error) {
    return apiError(error);
  }
}
