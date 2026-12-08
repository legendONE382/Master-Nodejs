import { eq } from "drizzle-orm";
import { db } from "@/db";
import * as s from "@/db/schema";
import { apiError, ok } from "@/lib/api";
import { assertSameOrigin, requireUser } from "@/lib/auth";
import { issueCertificateIfEligible } from "@/lib/progress";

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const code = await issueCertificateIfEligible(user.id);
    if (!code) {
      return ok(
        {
          error:
            "A certificate is issued once every module assessment is passed and all ten capstone milestones are approved.",
        },
        400
      );
    }
    const [certificate] = await db.select().from(s.certificates).where(eq(s.certificates.code, code)).limit(1);
    return ok({ certificate });
  } catch (error) {
    return apiError(error);
  }
}
