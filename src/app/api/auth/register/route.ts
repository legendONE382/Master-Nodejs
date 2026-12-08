import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import * as s from "@/db/schema";
import { apiError, clientKey, rateLimit } from "@/lib/api";
import { assertSameOrigin, createSession, hashPassword, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";
import { DEFAULT_AVATAR, DEFAULT_SETTINGS } from "@/lib/progress";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: z.string().trim().email("Enter a valid email address").max(160),
  password: z.string().min(8, "Use at least 8 characters").max(128),
  role: z.enum(["student", "instructor"]).default("student"),
});

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const limit = rateLimit(clientKey(req, "register"), 10, 10 * 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: `Too many attempts. Try again in ${limit.retryAfter} seconds.` },
        { status: 429 }
      );
    }
    const body = schema.parse(await req.json());
    const email = body.email.toLowerCase();
    const [existing] = await db.select({ id: s.users.id }).from(s.users).where(eq(s.users.email, email)).limit(1);
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }
    const [user] = await db
      .insert(s.users)
      .values({
        email,
        name: body.name,
        role: body.role,
        passwordHash: hashPassword(body.password),
        avatar: DEFAULT_AVATAR,
        settings: DEFAULT_SETTINGS,
      })
      .returning();
    const [course] = await db.select().from(s.courses).limit(1);
    if (course) {
      await db.insert(s.enrollments).values({ userId: user.id, courseId: course.id }).onConflictDoNothing();
    }
    await db.insert(s.gameProfiles).values({
      userId: user.id,
      avatar: DEFAULT_AVATAR,
      position: { scene: "world", region: "javascript-forest", x: 0.14, y: 0.86 },
      inventory: [{ id: "title-novice", name: "Novice Coder", kind: "title" }],
    });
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
