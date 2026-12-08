import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import * as s from "@/db/schema";
import { apiError, ok } from "@/lib/api";
import { assertSameOrigin, requireUser } from "@/lib/auth";
import { ensureGameProfile } from "@/lib/progress";
import { getGameState } from "@/lib/queries";
import type { Avatar } from "@/lib/types";

const avatarSchema = z.object({
  skin: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  hair: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  hairStyle: z.enum(["short", "spiky", "long", "bun"]),
  outfit: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  accessory: z.enum(["none", "glasses", "headset", "cap"]),
});

const schema = z.object({
  avatar: avatarSchema.optional(),
  position: z
    .object({
      scene: z.enum(["world", "region"]),
      region: z.string().min(1).max(80),
      x: z.number(),
      y: z.number(),
    })
    .optional(),
  equippedTitle: z.string().min(1).max(80).optional(),
  settings: z
    .object({ sound: z.boolean(), animations: z.boolean(), timeChallenges: z.boolean() })
    .optional(),
});

export async function GET() {
  try {
    const user = await requireUser();
    await ensureGameProfile(user.id, user.avatar as Avatar);
    return ok(await getGameState(user.id));
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(req: Request) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const body = schema.parse(await req.json());
    const profile = await ensureGameProfile(user.id, user.avatar as Avatar);
    const update: Partial<typeof s.gameProfiles.$inferInsert> = { updatedAt: new Date() };
    if (body.avatar) update.avatar = body.avatar;
    if (body.position) update.position = body.position;
    if (body.equippedTitle) {
      const owned = profile.inventory.some((i) => i.kind === "title" && i.name === body.equippedTitle);
      if (!owned && body.equippedTitle !== profile.equippedTitle) {
        return ok({ error: "You have not earned that title yet." }, 400);
      }
      update.equippedTitle = body.equippedTitle;
    }
    await db.update(s.gameProfiles).set(update).where(eq(s.gameProfiles.userId, user.id));
    if (body.avatar || body.settings) {
      await db
        .update(s.users)
        .set({
          ...(body.avatar ? { avatar: body.avatar } : {}),
          ...(body.settings ? { settings: body.settings } : {}),
        })
        .where(eq(s.users.id, user.id));
    }
    return ok({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
