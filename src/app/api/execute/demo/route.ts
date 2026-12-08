import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, clientKey, ok, rateLimit } from "@/lib/api";
import { assertSameOrigin } from "@/lib/auth";
import { executeJavaScript } from "@/lib/execution";

const schema = z.object({ code: z.string().max(1500) });

/**
 * Public, tightly rate-limited execution for the landing page demo. The same
 * isolated sandbox is used; only short snippets without tests are accepted.
 */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const limit = rateLimit(clientKey(req, "demo-execute"), 10, 5 * 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: `Demo limit reached. Create a free account for unlimited practice, or wait ${limit.retryAfter} seconds.` },
        { status: 429 }
      );
    }
    const body = schema.parse(await req.json());
    const result = await executeJavaScript({ code: body.code, timeoutMs: 3000, memoryMb: 96 });
    return ok({ kind: "js", result });
  } catch (error) {
    return apiError(error);
  }
}
