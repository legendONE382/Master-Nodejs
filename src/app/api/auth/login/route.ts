import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import * as s from "@/db/schema";
import { apiError, clientKey, rateLimit } from "@/lib/api";
import { assertSameOrigin, createSession, SESSION_COOKIE, sessionCookieOptions, verifyPassword } from "@/lib/auth";

const schema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const limit = rateLimit(clientKey(req, "login"), 20, 10 * 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: `Too many sign-in attempts. Try again in ${limit.retryAfter} seconds.` },
        { status: 429 }
      );
    }
    const body = schema.parse(await req.json());
    const [user] = await db
      .select()
      .from(s.users)
      .where(eq(s.users.email, body.email.toLowerCase()))
      .limit(1);
    if (!user || !verifyPassword(body.password, user.passwordHash)) {
      return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
    }
    const token = await createSession(user.id);
    const response = NextResponse.json({
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
    response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(req));
    return response;
  } catch (error) {
    return apiError(error);
  }
}
