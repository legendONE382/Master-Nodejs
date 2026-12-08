import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import * as s from "@/db/schema";
import { apiError, ok } from "@/lib/api";
import { assertSameOrigin, requireUser } from "@/lib/auth";
import { getConfiguredAdminEmail, isConfiguredSiteAdmin, GLOBAL_COURSE_UNLOCK_SETTING } from "@/lib/site-settings";
import type { Block, Question } from "@/lib/types";

const blockSchema: z.ZodType<Block> = z.discriminatedUnion("type", [
  z.object({ type: z.literal("text"), heading: z.string().optional(), body: z.string() }),
  z.object({
    type: z.literal("code"),
    example: z.object({
      title: z.string().optional(),
      language: z.enum(["javascript", "json", "sql", "bash", "html"]),
      code: z.string(),
      explanation: z.array(z.string()).optional(),
      runnable: z.boolean().optional(),
    }),
  }),
  z.object({
    type: z.literal("steps"),
    title: z.string(),
    steps: z.array(z.object({ title: z.string(), body: z.string(), code: z.string().optional() })),
  }),
  z.object({
    type: z.literal("diagram"),
    diagram: z.object({
      kind: z.enum(["flow", "cycle", "layers", "compare", "sequence"]),
      title: z.string(),
      nodes: z.array(z.object({ label: z.string(), note: z.string().optional() })),
      caption: z.string().optional(),
    }),
  }),
  z.object({
    type: z.literal("callout"),
    tone: z.enum(["tip", "warning", "mistake", "realworld", "note"]),
    title: z.string(),
    body: z.string(),
  }),
  z.object({
    type: z.literal("useCases"),
    title: z.string().optional(),
    items: z.array(z.object({ title: z.string(), body: z.string() })),
  }),
  z.object({
    type: z.literal("question"),
    question: z.object({
      id: z.string(),
      type: z.enum(["mcq", "truefalse", "predict", "debug"]),
      prompt: z.string(),
      options: z.array(z.string()).optional(),
      answer: z.union([z.number(), z.boolean()]),
      explanation: z.string(),
      hint: z.string().optional(),
      code: z.string().optional(),
      snippet: z.string().optional(),
    }),
  }),
  z.object({ type: z.literal("exercise"), exerciseSlug: z.string() }),
  z.object({
    type: z.literal("review"),
    title: z.string().optional(),
    items: z.array(z.object({ q: z.string(), a: z.string() })),
  }),
]) as z.ZodType<Block>;

const createModule = z.object({
  action: z.literal("create-module"),
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(600),
  regionName: z.string().trim().min(3).max(80),
  tagline: z.string().trim().max(160).default(""),
});

const createLesson = z.object({
  action: z.literal("create-lesson"),
  moduleId: z.number().int().positive(),
  title: z.string().trim().min(3).max(120),
  summary: z.string().trim().min(10).max(400),
  objectives: z.array(z.string().trim().min(2)).min(1),
  explanation: z.array(z.string().trim().min(10)).min(1),
  code: z.string().default(""),
  codeExplanation: z.array(z.string()).default([]),
  mistake: z.string().default(""),
  questionPrompt: z.string().trim().min(5),
  questionOptions: z.array(z.string().trim().min(1)).min(2),
  questionAnswer: z.number().int().min(0),
  questionExplanation: z.string().trim().min(5),
  questionHint: z.string().default(""),
  exerciseTitle: z.string().default(""),
  exerciseInstructions: z.string().default(""),
  exerciseStarter: z.string().default(""),
  exerciseSolution: z.string().default(""),
  exerciseTestCode: z.string().default(""),
  exerciseTestExpected: z.string().default(""),
  instructorNotes: z.string().default(""),
});

const updateLesson = z.object({
  action: z.literal("update-lesson"),
  lessonId: z.number().int().positive(),
  title: z.string().trim().min(3).max(120).optional(),
  summary: z.string().trim().min(10).max(400).optional(),
  instructorNotes: z.string().optional(),
  published: z.boolean().optional(),
  order: z.number().int().min(1).optional(),
  content: z.array(blockSchema).optional(),
});

const setRole = z.object({
  action: z.literal("set-role"),
  userId: z.number().int().positive(),
  role: z.enum(["student", "instructor", "admin"]),
});

const setAllCoursesUnlocked = z.object({
  action: z.literal("set-all-courses-unlocked"),
  unlocked: z.boolean(),
});

const schema = z.discriminatedUnion("action", [createModule, createLesson, updateLesson, setRole, setAllCoursesUnlocked]);

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    await requireUser(["admin"]);
    const body = schema.parse(await req.json());

    if (body.action === "create-module") {
      const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${s.modules.order}), 0)` }).from(s.modules);
      const slug = `${slugify(body.title)}-${Date.now().toString(36).slice(-4)}`;
      const [moduleRow] = await db
        .insert(s.modules)
        .values({
          courseId: (await db.select().from(s.courses).limit(1))[0].id,
          slug,
          title: body.title,
          description: body.description,
          order: Number(max) + 1,
          region: {
            slug: slugify(body.regionName),
            name: body.regionName,
            tagline: body.tagline || `A new region for ${body.title}.`,
            theme: { ground: "#4b5d7a", groundAlt: "#42526c", path: "#d8c9a3", accent: "#f2a65a", water: "#2f6f8f", prop: "rocks" },
            mentor: { name: "Warden", role: "Region Guide", color: "#f2a65a" },
            world: { x: 0.5, y: 0.5 },
          },
        })
        .returning();
      return ok({ module: moduleRow }, 201);
    }

    if (body.action === "create-lesson") {
      const [moduleRow] = await db.select().from(s.modules).where(eq(s.modules.id, body.moduleId)).limit(1);
      if (!moduleRow) return ok({ error: "Module not found" }, 404);
      const [{ max }] = await db
        .select({ max: sql<number>`coalesce(max(${s.lessons.order}), 0)` })
        .from(s.lessons)
        .where(eq(s.lessons.moduleId, body.moduleId));
      const slug = `${slugify(body.title)}-${Date.now().toString(36).slice(-4)}`;
      const question: Question = {
        id: `${slug}-q1`,
        type: "mcq",
        prompt: body.questionPrompt,
        options: body.questionOptions,
        answer: Math.min(body.questionAnswer, body.questionOptions.length - 1),
        explanation: body.questionExplanation,
        hint: body.questionHint || undefined,
      };
      const blocks: Block[] = body.explanation.map((text) => ({ type: "text", body: text }));
      if (body.code.trim()) {
        blocks.push({
          type: "code",
          example: {
            title: "Example",
            language: "javascript",
            code: body.code,
            explanation: body.codeExplanation,
            runnable: true,
          },
        });
      }
      if (body.mistake.trim()) {
        blocks.push({ type: "callout", tone: "mistake", title: "Common mistake", body: body.mistake });
      }
      blocks.push({ type: "question", question });
      let exerciseSlug = "";
      const [lessonRow] = await db
        .insert(s.lessons)
        .values({
          moduleId: body.moduleId,
          slug,
          title: body.title,
          summary: body.summary,
          kind: body.exerciseTitle ? "practical" : "topic",
          order: Number(max) + 1,
          objectives: body.objectives,
          content: blocks,
          instructorNotes: body.instructorNotes,
          estimatedMinutes: 20,
        })
        .returning();
      const questions: Question[] = [question];
      if (body.exerciseTitle.trim()) {
        exerciseSlug = `${slug}-exercise`;
        let expected: unknown = true;
        if (body.exerciseTestExpected.trim()) {
          try {
            expected = JSON.parse(body.exerciseTestExpected);
          } catch {
            expected = body.exerciseTestExpected;
          }
        }
        await db.insert(s.exercises).values({
          lessonId: lessonRow.id,
          slug: exerciseSlug,
          title: body.exerciseTitle,
          kind: "js",
          mode: "build",
          instructions: body.exerciseInstructions,
          starterCode: body.exerciseStarter,
          solutionCode: body.exerciseSolution,
          hints: [],
          tests: body.exerciseTestCode.trim()
            ? [{ name: "Solution check", code: body.exerciseTestCode.trim(), expected }]
            : [],
          points: 20,
          explanation: "Solution explanation can be added from the lesson editor.",
        });
        blocks.push({ type: "exercise", exerciseSlug });
        await db.update(s.lessons).set({ content: blocks }).where(eq(s.lessons.id, lessonRow.id));
        questions.push({
          id: `${slug}-code`,
          type: "code",
          prompt: `Practical task: ${body.exerciseTitle}`,
          exerciseSlug,
          explanation: "Pass the exercise to complete this check.",
          points: 20,
        });
      }
      await db.insert(s.assessments).values({
        slug: `${slug}-check`,
        title: `${body.title} — completion check`,
        kind: "lesson",
        lessonId: lessonRow.id,
        moduleId: body.moduleId,
        passScore: 70,
        questions,
      });
      await db.insert(s.quests).values({
        lessonId: lessonRow.id,
        moduleId: body.moduleId,
        slug: `quest-${slug}`,
        title: `Restore: ${body.title}`,
        story: {
          mentor: moduleRow.region.mentor.name,
          briefing: [
            `${moduleRow.region.mentor.name} has a new job for you. The "${body.title}" subsystem needs repair.`,
            "Study the briefing, inspect the code and answer the check.",
          ],
          success: `"${body.title}" is back online.`,
          failHint: `Revisit the briefing for "${body.title}".`,
        },
        steps: [
          { key: "talk", kind: "talk", title: "Speak with the mentor" },
          { key: "learn", kind: "learn", title: "Study the briefing" },
          { key: "answer", kind: "answer", title: "Answer the knowledge check" },
          { key: "assess", kind: "assess", title: "Mission assessment" },
        ],
        order: Number(max) + 1,
      });
      return ok({ lesson: lessonRow }, 201);
    }

    if (body.action === "update-lesson") {
      const [lesson] = await db.select().from(s.lessons).where(eq(s.lessons.id, body.lessonId)).limit(1);
      if (!lesson) return ok({ error: "Lesson not found" }, 404);
      const update: Partial<typeof s.lessons.$inferInsert> = { updatedAt: new Date() };
      if (body.title) update.title = body.title;
      if (body.summary) update.summary = body.summary;
      if (body.instructorNotes !== undefined) update.instructorNotes = body.instructorNotes;
      if (body.published !== undefined) update.published = body.published;
      if (body.content) update.content = body.content;
      if (body.order !== undefined && body.order !== lesson.order) {
        const [occupant] = await db
          .select()
          .from(s.lessons)
          .where(and(eq(s.lessons.moduleId, lesson.moduleId), eq(s.lessons.order, body.order)))
          .limit(1);
        if (occupant) {
          await db.update(s.lessons).set({ order: lesson.order }).where(eq(s.lessons.id, occupant.id));
        }
        update.order = body.order;
      }
      await db.update(s.lessons).set(update).where(eq(s.lessons.id, lesson.id));
      return ok({ ok: true });
    }

    if (body.action === "set-all-courses-unlocked") {
      await db
        .insert(s.appMeta)
        .values({ key: GLOBAL_COURSE_UNLOCK_SETTING, value: String(body.unlocked) })
        .onConflictDoUpdate({
          target: s.appMeta.key,
          set: { value: String(body.unlocked) },
        });
      return ok({ allCoursesUnlocked: body.unlocked });
    }

    const [target] = await db.select().from(s.users).where(eq(s.users.id, body.userId)).limit(1);
    if (!target) return ok({ error: "User not found" }, 404);
    if (body.role === "admin" && !getConfiguredAdminEmail()) {
      return ok({ error: "Configure SITE_ADMIN_EMAIL before assigning an administrator." }, 503);
    }
    const targetIsConfiguredAdmin = isConfiguredSiteAdmin(target.email);
    if ((body.role === "admin" && !targetIsConfiguredAdmin) || (targetIsConfiguredAdmin && body.role !== "admin")) {
      return ok({ error: "Only the configured site administrator can have the admin role." }, 403);
    }
    await db.update(s.users).set({ role: body.role }).where(eq(s.users.id, body.userId));
    return ok({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
