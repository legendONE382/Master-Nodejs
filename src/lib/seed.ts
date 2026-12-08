import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import * as s from "@/db/schema";
import { ACHIEVEMENTS, CONTENT_VERSION, COURSE, MODULES } from "@/content";
import { buildBlocks, lessonQuestions, questSteps, type ModuleSpec, type TopicSpec } from "@/content/author";
import { hashPassword, verifyPassword } from "./auth";
import { COINS, DEFAULT_AVATAR, DEFAULT_SETTINGS, XP } from "./progress";
import { levelForXp } from "./grading";
import { getConfiguredAdminEmail, GLOBAL_COURSE_UNLOCK_SETTING } from "./site-settings";
import type { Block, Question, QuestStory } from "./types";

export const DEMO_PASSWORD = "NodeMaster!2026";

let seedPromise: Promise<void> | null = null;

export function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((error) => {
      seedPromise = null;
      throw error;
    });
  }
  return seedPromise;
}

export async function ensureConfiguredAdmin(): Promise<void> {
  const email = getConfiguredAdminEmail();
  const password = process.env.SITE_ADMIN_PASSWORD;
  if (!email && !password && process.env.NODE_ENV !== "production") {
    console.warn("[boot] SITE_ADMIN_EMAIL and SITE_ADMIN_PASSWORD are not configured.");
    return;
  }
  if (!email || !password || password.length < 12) {
    throw new Error("Set SITE_ADMIN_EMAIL and a SITE_ADMIN_PASSWORD of at least 12 characters.");
  }

  const [existing] = await db
    .select({ id: s.users.id, role: s.users.role, passwordHash: s.users.passwordHash })
    .from(s.users)
    .where(eq(s.users.email, email))
    .limit(1);

  if (!existing) {
    await db
      .insert(s.users)
      .values({
        email,
        name: "Site Administrator",
        role: "admin",
        passwordHash: hashPassword(password),
        avatar: DEFAULT_AVATAR,
        settings: DEFAULT_SETTINGS,
      })
      .onConflictDoNothing({ target: s.users.email });
  } else if (existing.role !== "admin" || !verifyPassword(password, existing.passwordHash)) {
    await db
      .update(s.users)
      .set({ role: "admin", passwordHash: hashPassword(password) })
      .where(eq(s.users.id, existing.id));
  }

  await db
    .update(s.users)
    .set({ role: "student" })
    .where(and(eq(s.users.role, "admin"), ne(s.users.email, email)));
  await db
    .insert(s.appMeta)
    .values({ key: GLOBAL_COURSE_UNLOCK_SETTING, value: "true" })
    .onConflictDoNothing({ target: s.appMeta.key });
}

function instructorNotes(t: TopicSpec): string {
  if (t.notes) return t.notes;
  return [
    `Teaching focus: ${t.objectives.join("; ")}.`,
    t.mistake ? `Common mistake to surface: ${t.mistake.title}.` : "",
    "Ask the class to predict the output before running the example, then run it live.",
  ]
    .filter(Boolean)
    .join(" ");
}

function questStory(t: TopicSpec, module: ModuleSpec, boss: boolean): QuestStory {
  const mentor = module.region.mentor.name;
  if (t.quest) {
    return {
      mentor,
      briefing: t.quest.briefing,
      success: t.quest.success,
      failHint: t.quest.failHint ?? `Revisit the briefing for "${t.title}" and try again.`,
    };
  }
  if (boss) {
    return {
      mentor,
      briefing: [
        `This is the ${module.region.name} gate. It only opens for engineers who have mastered the whole region.`,
        `Pass the ${module.title} assessment to unseal the path to the next region.`,
      ],
      success: `The ${module.region.name} gate is open. A new region is waiting for you.`,
      failHint: "Review the missions you found hardest, then try the gate again. There is no penalty for retrying.",
    };
  }
  return {
    mentor,
    briefing: [
      `${mentor} needs you on the ${module.region.name} repair team. The "${t.title}" subsystem has gone offline.`,
      "Study the briefing, inspect the code sample and answer the check to bring it back online.",
    ],
    success: `"${t.title}" is back online. The path ahead is open.`,
    failHint: `Revisit the briefing for "${t.title}" and try the check again.`,
  };
}

function assessmentLessonBlocks(module: ModuleSpec): Block[] {
  return [
    {
      type: "text",
      heading: "Before you begin",
      body: `This assessment checks the whole of ${module.title}. You need ${module.assessment.passScore ?? 70}% to pass, and you can retake it as many times as you need. Questions give immediate feedback, and the hints explain what to revisit when an answer is wrong.`,
    },
    {
      type: "callout",
      tone: "tip",
      title: "How to prepare",
      body: "Re-read the common mistakes in the lessons you found hardest, and re-run the practical exercise. Predicting output is a skill: cover the answer, work it out on paper, then check.",
    },
    {
      type: "review",
      title: "What this assessment covers",
      items: module.topics.slice(0, 8).map((t) => ({ q: t.title, a: t.summary })),
    },
  ];
}

async function seedContent(): Promise<void> {
  const [course] = await db
    .insert(s.courses)
    .values({ slug: COURSE.slug, title: COURSE.title, description: COURSE.description })
    .onConflictDoUpdate({
      target: s.courses.slug,
      set: { title: COURSE.title, description: COURSE.description },
    })
    .returning();

  for (const courseModule of MODULES) {
    const [moduleRow] = await db
      .insert(s.modules)
      .values({
        courseId: course.id,
        slug: courseModule.slug,
        title: courseModule.title,
        description: courseModule.description,
        order: courseModule.order,
        region: courseModule.region,
      })
      .onConflictDoUpdate({
        target: s.modules.slug,
        set: {
          title: courseModule.title,
          description: courseModule.description,
          order: courseModule.order,
          region: courseModule.region,
        },
      })
      .returning();

    const assessmentLesson: TopicSpec = {
      slug: `${courseModule.slug}-assessment`,
      title: courseModule.assessment.title,
      summary: `The final assessment for ${courseModule.title}.`,
      objectives: [`Demonstrate the skills taught in ${courseModule.title}`],
      text: [],
      checks: [],
      minutes: 25,
    };

    const allLessons: { spec: TopicSpec; kind: "topic" | "practical" | "assessment" }[] = [
      ...courseModule.topics.map((t) => ({ spec: t, kind: "topic" as const })),
      { spec: courseModule.practical, kind: "practical" as const },
      { spec: assessmentLesson, kind: "assessment" as const },
    ];

    await Promise.all(allLessons.map(async ({ spec, kind }, index) => {
      const previous = index > 0 ? allLessons[index - 1].spec.slug : null;
      const content = kind === "assessment" ? assessmentLessonBlocks(courseModule) : buildBlocks(spec);
      const [lessonRow] = await db
        .insert(s.lessons)
        .values({
          moduleId: moduleRow.id,
          slug: spec.slug,
          title: spec.title,
          summary: spec.summary,
          kind,
          order: index + 1,
          objectives: spec.objectives,
          content,
          instructorNotes: instructorNotes(spec),
          estimatedMinutes: spec.minutes ?? (kind === "practical" ? 40 : 15),
          prerequisites: previous ? [previous] : [],
        })
        .onConflictDoUpdate({
          target: s.lessons.slug,
          set: {
            moduleId: moduleRow.id,
            title: spec.title,
            summary: spec.summary,
            kind,
            order: index + 1,
            objectives: spec.objectives,
            content,
            instructorNotes: instructorNotes(spec),
            estimatedMinutes: spec.minutes ?? (kind === "practical" ? 40 : 15),
            prerequisites: previous ? [previous] : [],
            updatedAt: new Date(),
          },
        })
        .returning();

      if (spec.exercise) {
        const e = spec.exercise;
        await db
          .insert(s.exercises)
          .values({
            lessonId: lessonRow.id,
            slug: e.slug,
            title: e.title,
            kind: e.kind,
            mode: e.mode,
            instructions: e.instructions,
            starterCode: e.starterCode,
            solutionCode: e.solutionCode,
            hints: e.hints,
            tests: e.tests,
            points: e.points,
            explanation: e.explanation,
            expectedRows: e.expectedRows ?? null,
            order: 1,
          })
          .onConflictDoUpdate({
            target: s.exercises.slug,
            set: {
              lessonId: lessonRow.id,
              title: e.title,
              kind: e.kind,
              mode: e.mode,
              instructions: e.instructions,
              starterCode: e.starterCode,
              solutionCode: e.solutionCode,
              hints: e.hints,
              tests: e.tests,
              points: e.points,
              explanation: e.explanation,
              expectedRows: e.expectedRows ?? null,
            },
          });
      }

      if (kind === "assessment") {
        const questions: Question[] = courseModule.assessment.questions.map(
          (q, i) => ({ ...q, id: `${courseModule.slug}-final-q${i + 1}` }) as Question
        );
        await db
          .insert(s.assessments)
          .values({
            slug: `${courseModule.slug}-final`,
            title: courseModule.assessment.title,
            kind: "module",
            lessonId: lessonRow.id,
            moduleId: moduleRow.id,
            passScore: courseModule.assessment.passScore ?? 70,
            questions,
          })
          .onConflictDoUpdate({
            target: s.assessments.slug,
            set: {
              title: courseModule.assessment.title,
              lessonId: lessonRow.id,
              moduleId: moduleRow.id,
              passScore: courseModule.assessment.passScore ?? 70,
              questions,
            },
          });
      } else {
        const questions = lessonQuestions(spec);
        await db
          .insert(s.assessments)
          .values({
            slug: `${spec.slug}-check`,
            title: `${spec.title} — completion check`,
            kind: "lesson",
            lessonId: lessonRow.id,
            moduleId: moduleRow.id,
            passScore: 70,
            questions,
          })
          .onConflictDoUpdate({
            target: s.assessments.slug,
            set: { title: `${spec.title} — completion check`, lessonId: lessonRow.id, questions },
          });
      }

      const boss = kind === "assessment";
      const story = questStory(spec, courseModule, boss);
      await db
        .insert(s.quests)
        .values({
          lessonId: lessonRow.id,
          moduleId: moduleRow.id,
          slug: `quest-${spec.slug}`,
          title: boss
            ? `Boss: ${courseModule.region.name} Gate`
            : spec.quest?.title ?? `Restore: ${spec.title}`,
          story,
          steps: questSteps(spec).map((step) => ({
            key: step.key,
            kind: step.kind as "talk" | "learn" | "inspect" | "answer" | "challenge" | "repair" | "assess",
            title: step.title,
          })),
          boss,
          order: index + 1,
          xpReward: boss ? 0 : 0,
          coinsReward: boss ? 0 : 0,
        })
        .onConflictDoUpdate({
          target: s.quests.slug,
          set: {
            lessonId: lessonRow.id,
            moduleId: moduleRow.id,
            title: boss ? `Boss: ${courseModule.region.name} Gate` : spec.quest?.title ?? `Restore: ${spec.title}`,
            story,
            steps: questSteps(spec).map((step) => ({
              key: step.key,
              kind: step.kind as "talk" | "learn" | "inspect" | "answer" | "challenge" | "repair" | "assess",
              title: step.title,
            })),
            boss,
            order: index + 1,
          },
        });
    }));
  }

  for (const a of ACHIEVEMENTS) {
    await db
      .insert(s.achievements)
      .values(a)
      .onConflictDoUpdate({
        target: s.achievements.slug,
        set: {
          title: a.title,
          description: a.description,
          icon: a.icon,
          xpReward: a.xpReward,
          coinsReward: a.coinsReward,
          criteria: a.criteria,
        },
      });
  }
}

async function upsertUser(email: string, name: string, role: "student" | "instructor" | "admin") {
  const [existing] = await db.select().from(s.users).where(eq(s.users.email, email)).limit(1);
  if (existing) return existing;
  const [created] = await db
    .insert(s.users)
    .values({
      email,
      name,
      role,
      passwordHash: hashPassword(DEMO_PASSWORD),
      avatar: DEFAULT_AVATAR,
      settings: DEFAULT_SETTINGS,
    })
    .returning();
  const [course] = await db.select().from(s.courses).limit(1);
  if (course) {
    await db
      .insert(s.enrollments)
      .values({ userId: created.id, courseId: course.id })
      .onConflictDoNothing();
  }
  await db
    .insert(s.gameProfiles)
    .values({
      userId: created.id,
      avatar: DEFAULT_AVATAR,
      position: { scene: "world", region: "javascript-forest", x: 0.14, y: 0.86 },
      inventory: [{ id: "title-novice", name: "Novice Coder", kind: "title" }],
    })
    .onConflictDoNothing();
  return created;
}

/**
 * Demo accounts ship with a small, clearly labelled sample history so that the
 * dashboards can be evaluated without waiting for real study time. New
 * accounts always start empty.
 */
async function seedDemo(): Promise<void> {
  const student = await upsertUser("student@runtime.academy", "Ada Okonkwo", "student");
  const instructor = await upsertUser("instructor@runtime.academy", "Grace Mensah", "instructor");
  await upsertUser("admin@runtime.academy", "Platform Admin", "admin");
  const ben = await upsertUser("ben.carter@runtime.academy", "Ben Carter", "student");
  const chidi = await upsertUser("chidi.nwosu@runtime.academy", "Chidi Nwosu", "student");

  const [existingClass] = await db
    .select()
    .from(s.classrooms)
    .where(eq(s.classrooms.code, "NODE12"))
    .limit(1);
  if (existingClass) return;

  const [classroom] = await db
    .insert(s.classrooms)
    .values({
      name: "Year 12 Software Engineering",
      code: "NODE12",
      description: "Demo class. Join code NODE12. Students work through JavaScript Forest and Async Station.",
      instructorId: instructor.id,
    })
    .returning();

  for (const user of [student, ben, chidi]) {
    await db
      .insert(s.classroomMembers)
      .values({ classroomId: classroom.id, userId: user.id })
      .onConflictDoNothing();
  }

  const firstModule = MODULES[0];
  const lessonRows = await db.select().from(s.lessons);
  const bySlug = new Map(lessonRows.map((l) => [l.slug, l]));
  const assessmentRows = await db.select().from(s.assessments);
  const assessmentByLesson = new Map(assessmentRows.map((a) => [a.lessonId, a]));
  const exerciseRows = await db.select().from(s.exercises);
  const exerciseByLesson = new Map(exerciseRows.map((e) => [e.lessonId, e]));

  const plan: { user: typeof student; completed: number; inProgress: number; score: number }[] = [
    { user: student, completed: 6, inProgress: 1, score: 100 },
    { user: ben, completed: 3, inProgress: 1, score: 60 },
    { user: chidi, completed: 9, inProgress: 0, score: 90 },
  ];

  for (const entry of plan) {
    const lessons = firstModule.topics.slice(0, entry.completed + entry.inProgress);
    let xp = 0;
    let coins = 0;
    for (let i = 0; i < lessons.length; i += 1) {
      const lesson = bySlug.get(lessons[i].slug);
      if (!lesson) continue;
      const done = i < entry.completed;
      const assessment = assessmentByLesson.get(lesson.id);
      const exercise = exerciseByLesson.get(lesson.id);
      if (done && assessment) {
        const score = Math.max(70, entry.score - (i % 2 === 0 ? 0 : 10));
        await db.insert(s.assessmentAttempts).values({
          userId: entry.user.id,
          assessmentId: assessment.id,
          score,
          passed: true,
          answers: {},
        });
        xp += XP.lesson;
        coins += COINS.lesson;
        if (score === 100) {
          xp += XP.perfect;
          coins += COINS.perfect;
        }
        if (exercise) {
          await db.insert(s.codeSubmissions).values({
            userId: entry.user.id,
            exerciseId: exercise.id,
            code: exercise.solutionCode,
            passed: true,
            results: [],
          });
          xp += XP.exercise;
          coins += COINS.exercise;
        }
      } else if (assessment) {
        await db.insert(s.assessmentAttempts).values({
          userId: entry.user.id,
          assessmentId: assessment.id,
          score: 40,
          passed: false,
          answers: {},
        });
      }
      await db.insert(s.lessonProgress).values({
        userId: entry.user.id,
        lessonId: lesson.id,
        status: done ? (entry.score === 100 && exercise ? "mastered" : "completed") : "needs_improvement",
        score: done ? Math.max(70, entry.score - (i % 2 === 0 ? 0 : 10)) : 40,
        exercisesPassed: done && exercise ? 1 : 0,
        timeSpentSeconds: 600 + i * 240,
        completedAt: done ? new Date(Date.now() - (lessons.length - i) * 86_400_000) : null,
      });
    }
    await db.insert(s.xpTransactions).values({
      userId: entry.user.id,
      amount: xp,
      reason: "Sample history from the demo account",
      refType: "demo",
      refId: "seed",
    });
    await db
      .update(s.gameProfiles)
      .set({ xp, coins, level: levelForXp(xp), streakDays: 2, lastActiveDate: new Date().toISOString().slice(0, 10) })
      .where(eq(s.gameProfiles.userId, entry.user.id));
  }

  const firstLessons = firstModule.topics.slice(0, 4).map((t) => t.slug);
  const [assignment] = await db
    .insert(s.assignments)
    .values({
      classroomId: classroom.id,
      title: "JavaScript Forest: first four missions",
      instructions: "Complete the first four lessons of JavaScript Forest and pass their completion checks.",
      kind: "lessons",
      lessonSlugs: firstLessons,
      dueAt: new Date(Date.now() + 7 * 86_400_000),
    })
    .returning();
  const [quiz] = await db
    .insert(s.assignments)
    .values({
      classroomId: classroom.id,
      title: "Module 1 assessment",
      instructions: "Sit the JavaScript Fundamentals assessment. Aim for 80% or higher.",
      kind: "quiz",
      lessonSlugs: [`${firstModule.slug}-assessment`],
      assessmentSlug: `${firstModule.slug}-final`,
      dueAt: new Date(Date.now() + 14 * 86_400_000),
    })
    .returning();

  for (const user of [student, ben, chidi]) {
    await db.insert(s.assignmentSubmissions).values({
      assignmentId: assignment.id,
      userId: user.id,
      status: user.id === chidi.id ? "reviewed" : user.id === student.id ? "submitted" : "in_progress",
      score: user.id === chidi.id ? 90 : null,
      response: user.id === chidi.id ? "Completed all four missions." : "",
      submittedAt: user.id === ben.id ? null : new Date(),
      feedback: user.id === chidi.id ? "Clear working and good use of array methods." : "",
      gradedBy: user.id === chidi.id ? instructor.id : null,
      gradedAt: user.id === chidi.id ? new Date() : null,
    });
    await db.insert(s.assignmentSubmissions).values({
      assignmentId: quiz.id,
      userId: user.id,
      status: "assigned",
    });
  }

  await db.insert(s.announcements).values({
    classroomId: classroom.id,
    authorId: instructor.id,
    body: "Welcome to the demo class. Start with JavaScript Forest and bring your questions to Thursday's session.",
  });
  await db.insert(s.feedbackNotes).values({
    classroomId: classroom.id,
    studentId: ben.id,
    authorId: instructor.id,
    body: "You are doing fine on the basics. Slow down on loops and test your boundary values before submitting.",
  });
}

async function runSeed(): Promise<void> {
  const [version] = await db
    .select()
    .from(s.appMeta)
    .where(and(eq(s.appMeta.key, "content_version")))
    .limit(1);
  if (version?.value !== CONTENT_VERSION) {
    await seedContent();
    await db
      .insert(s.appMeta)
      .values({ key: "content_version", value: CONTENT_VERSION })
      .onConflictDoUpdate({ target: s.appMeta.key, set: { value: CONTENT_VERSION } });
    console.log(`[seed] course content applied (version ${CONTENT_VERSION})`);
  }

  if (process.env.SEED_DEMO_DATA === "true") {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SEED_DEMO_DATA must not be enabled in production.");
    }
    await seedDemo();
  }
}
