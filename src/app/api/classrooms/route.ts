import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import * as s from "@/db/schema";
import { apiError, ok } from "@/lib/api";
import { assertSameOrigin, requireUser } from "@/lib/auth";
import { getInstructorOverview } from "@/lib/queries";

const schema = z.object({
  name: z.string().trim().min(3, "Give the class a name").max(80),
  description: z.string().trim().max(400).default(""),
});

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

async function generateCode(): Promise<string> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    let code = "";
    for (let i = 0; i < 6; i += 1) code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    const [existing] = await db.select({ id: s.classrooms.id }).from(s.classrooms).where(eq(s.classrooms.code, code)).limit(1);
    if (!existing) return code;
  }
  throw new Error("Could not generate a unique join code");
}

export async function GET() {
  try {
    const user = await requireUser(["instructor", "admin"]);
    return ok(await getInstructorOverview(user.id));
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireUser(["instructor", "admin"]);
    const body = schema.parse(await req.json());
    const [classroom] = await db
      .insert(s.classrooms)
      .values({ name: body.name, description: body.description, instructorId: user.id, code: await generateCode() })
      .returning();
    return ok({ classroom }, 201);
  } catch (error) {
    return apiError(error);
  }
}
