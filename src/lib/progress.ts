import { and, count, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import * as s from "@/db/schema";
import { ACHIEVEMENTS, CAPSTONE_MILESTONES } from "@/content";
import { levelForXp } from "./grading";
import { todayIso } from "./format";
import type { Avatar, ProgressStatus, Question } from "./types";
import type { AssessmentGrade } from "./grading";

export const XP = {
  lesson: 40,
  practical: 90,
  moduleAssessment: 150,
  exercise: 30,
  perfect: 25,
  daily: 60,
} as const;

export const COINS = {
  lesson: 10,
  practical: 25,
  moduleAssessment: 40,
  exercise: 8,
  perfect: 10,
  daily: 15,
} as const;

export const DEFAULT_AVATAR: Avatar = {
  skin: "#e8b796",
  hair: "#2f2a3a",
  hairStyle: "short",
  outfit: "#2f7d5b",
  accent: "#f2c14e",
  accessory: "none",
};

export const DEFAULT_SETTINGS = { sound: true, animations: true, timeChallenges: true };

export async function ensureGameProfile(userId: number, avatar: Avatar) {
  const existing = await db
    .select()
    .from(s.gameProfiles)
    .where(eq(s.gameProfiles.userId, userId))
    .limit(1);
  if (existing[0]) return existing[0];
  const [created] = await db
    .insert(s.gameProfiles)
    .values({
      userId,
      avatar,
      position: { scene: "world", region: "javascript-forest", x: 0.14, y: 0.86 },
      inventory: [{ id: "title-novice", name: "Novice Coder", kind: "title" }],
    })
    .onConflictDoNothing()
    .returning();
  if (created) return created;
  const [again] = await db.select().from(s.gameProfiles).where(eq(s.gameProfiles.userId, userId)).limit(1);
  return again;
}

/** Records XP once per reference so repeated actions cannot farm rewards. */
export async function awardXp(
  userId: number,
  amount: number,
  coins: number,
  reason: string,
  refType: string,
  refId: string
): Promise<boolean> {
  if (refType) {
    const existing = await db
      .select({ id: s.xpTransactions.id })
      .from(s.xpTransactions)
      .where(
        and(
          eq(s.xpTransactions.userId, userId),
          eq(s.xpTransactions.refType, refType),
          eq(s.xpTransactions.refId, refId)
        )
      )
      .limit(1);
    if (existing[0]) return false;
  }
  await db.insert(s.xpTransactions).values({ userId, amount, reason, refType, refId });
  const profile = await ensureGameProfile(userId, DEFAULT_AVATAR);
  const xp = profile.xp + amount;
  await db
    .update(s.gameProfiles)
    .set({ xp, level: levelForXp(xp), coins: profile.coins + coins, updatedAt: new Date() })
    .where(eq(s.gameProfiles.userId, userId));
  return true;
}

export async function touchStreak(userId: number): Promise<number> {
  const profile = await ensureGameProfile(userId, DEFAULT_AVATAR);
  const today = todayIso();
  if (profile.lastActiveDate === today) return profile.streakDays;
  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  const streak = profile.lastActiveDate === yesterday ? profile.streakDays + 1 : 1;
  await db
    .update(s.gameProfiles)
    .set({ streakDays: streak, lastActiveDate: today, updatedAt: new Date() })
    .where(eq(s.gameProfiles.userId, userId));
  return streak;
}

export interface StatusInput {
  visited: boolean;
  attempts: number;
  bestScore: number | null;
  passScore: number;
  exercisesTotal: number;
  exercisesPassed: number;
}

export function computeStatus(input: StatusInput): ProgressStatus {
  const passed = input.bestScore !== null && input.bestScore >= input.passScore;
  if (passed) {
    const allExercises = input.exercisesPassed >= input.exercisesTotal;
    return input.bestScore === 100 && allExercises ? "mastered" : "completed";
  }
  if (input.attempts > 0) return "needs_improvement";
  if (input.visited) return "in_progress";
  return "not_started";
}

export async function syncLessonProgress(userId: number, lessonId: number): Promise<ProgressStatus> {
  const [lesson] = await db.select().from(s.lessons).where(eq(s.lessons.id, lessonId)).limit(1);
  if (!lesson) return "not_started";
  const [assessment] = await db
    .select()
    .from(s.assessments)
    .where(eq(s.assessments.lessonId, lessonId))
    .limit(1);
  const attempts = assessment
    ? await db
        .select({ score: s.assessmentAttempts.score })
        .from(s.assessmentAttempts)
        .where(
          and(
            eq(s.assessmentAttempts.userId, userId),
            eq(s.assessmentAttempts.assessmentId, assessment.id)
          )
        )
    : [];
  const lessonExercises = await db
    .select({ id: s.exercises.id })
    .from(s.exercises)
    .where(eq(s.exercises.lessonId, lessonId));
  let exercisesPassed = 0;
  if (lessonExercises.length) {
    const passed = await db
      .selectDistinct({ exerciseId: s.codeSubmissions.exerciseId })
      .from(s.codeSubmissions)
      .where(
        and(
          eq(s.codeSubmissions.userId, userId),
          eq(s.codeSubmissions.passed, true),
          inArray(
            s.codeSubmissions.exerciseId,
            lessonExercises.map((e) => e.id)
          )
        )
      );
    exercisesPassed = passed.length;
  }
  const [existing] = await db
    .select()
    .from(s.lessonProgress)
    .where(and(eq(s.lessonProgress.userId, userId), eq(s.lessonProgress.lessonId, lessonId)))
    .limit(1);
  const bestScore = attempts.length ? Math.max(...attempts.map((a) => a.score)) : null;
  const status = computeStatus({
    visited: Boolean(existing),
    attempts: attempts.length,
    bestScore,
    passScore: assessment?.passScore ?? 70,
    exercisesTotal: lessonExercises.length,
    exercisesPassed,
  });
  const completedAt =
    status === "completed" || status === "mastered" ? existing?.completedAt ?? new Date() : null;
  if (existing) {
    await db
      .update(s.lessonProgress)
      .set({ status, score: bestScore, exercisesPassed, completedAt, lastSeenAt: new Date() })
      .where(eq(s.lessonProgress.id, existing.id));
  } else {
    await db.insert(s.lessonProgress).values({
      userId,
      lessonId,
      status,
      score: bestScore,
      exercisesPassed,
      completedAt,
    });
  }
  return status;
}

export async function touchLesson(userId: number, lessonId: number, seconds = 0): Promise<void> {
  const [existing] = await db
    .select()
    .from(s.lessonProgress)
    .where(and(eq(s.lessonProgress.userId, userId), eq(s.lessonProgress.lessonId, lessonId)))
    .limit(1);
  if (existing) {
    await db
      .update(s.lessonProgress)
      .set({
        lastSeenAt: new Date(),
        timeSpentSeconds: existing.timeSpentSeconds + Math.max(0, Math.min(seconds, 3600)),
        status: existing.status === "not_started" ? "in_progress" : existing.status,
      })
      .where(eq(s.lessonProgress.id, existing.id));
  } else {
    await db.insert(s.lessonProgress).values({
      userId,
      lessonId,
      status: "in_progress",
      timeSpentSeconds: Math.max(0, Math.min(seconds, 3600)),
    });
  }
  await touchStreak(userId);
}

export async function recordExerciseResult(
  userId: number,
  exerciseId: number,
  code: string,
  passed: boolean,
  results: unknown
): Promise<{ firstPass: boolean; status: ProgressStatus; newAchievements: string[]; dailyCompleted: boolean }> {
  const [exercise] = await db.select().from(s.exercises).where(eq(s.exercises.id, exerciseId)).limit(1);
  if (!exercise) throw new Error("Exercise not found");
  const previousPass = await db
    .select({ id: s.codeSubmissions.id })
    .from(s.codeSubmissions)
    .where(
      and(
        eq(s.codeSubmissions.userId, userId),
        eq(s.codeSubmissions.exerciseId, exerciseId),
        eq(s.codeSubmissions.passed, true)
      )
    )
    .limit(1);
  await db.insert(s.codeSubmissions).values({ userId, exerciseId, code, passed, results });
  const firstPass = passed && previousPass.length === 0;
  if (firstPass) {
    await awardXp(userId, XP.exercise, COINS.exercise, `Passed exercise: ${exercise.title}`, "exercise", exercise.slug);
  }
  let dailyCompleted = false;
  if (passed) {
    const today = todayIso();
    const [daily] = await db
      .select()
      .from(s.dailyChallenges)
      .where(and(eq(s.dailyChallenges.userId, userId), eq(s.dailyChallenges.date, today)))
      .limit(1);
    if (daily && !daily.completed && daily.exerciseSlug === exercise.slug) {
      await db.update(s.dailyChallenges).set({ completed: true }).where(eq(s.dailyChallenges.id, daily.id));
      await awardXp(userId, XP.daily, COINS.daily, "Daily challenge completed", "daily", today);
      dailyCompleted = true;
    }
  }
  await touchStreak(userId);
  const status = await syncLessonProgress(userId, exercise.lessonId);
  const newAchievements = await evaluateAchievements(userId);
  return { firstPass, status, newAchievements, dailyCompleted };
}

export async function codeResultsForQuestions(
  userId: number,
  questions: Question[]
): Promise<Record<string, boolean>> {
  const slugs = questions
    .filter((q): q is Extract<Question, { type: "code" }> => q.type === "code")
    .map((q) => q.exerciseSlug);
  const result: Record<string, boolean> = {};
  if (!slugs.length) return result;
  const rows = await db
    .select({ slug: s.exercises.slug, passed: s.codeSubmissions.passed })
    .from(s.codeSubmissions)
    .innerJoin(s.exercises, eq(s.exercises.id, s.codeSubmissions.exerciseId))
    .where(and(eq(s.codeSubmissions.userId, userId), inArray(s.exercises.slug, slugs)));
  for (const row of rows) {
    result[row.slug] = result[row.slug] === true ? true : row.passed;
  }
  return result;
}

export async function recordAssessmentAttempt(
  userId: number,
  assessmentId: number,
  grade: AssessmentGrade,
  answers: Record<string, unknown>
): Promise<{ firstPass: boolean; status: ProgressStatus | null; newAchievements: string[] }> {
  const [assessment] = await db
    .select()
    .from(s.assessments)
    .where(eq(s.assessments.id, assessmentId))
    .limit(1);
  if (!assessment) throw new Error("Assessment not found");
  const previousPass = await db
    .select({ id: s.assessmentAttempts.id })
    .from(s.assessmentAttempts)
    .where(
      and(
        eq(s.assessmentAttempts.userId, userId),
        eq(s.assessmentAttempts.assessmentId, assessmentId),
        eq(s.assessmentAttempts.passed, true)
      )
    )
    .limit(1);
  await db.insert(s.assessmentAttempts).values({
    userId,
    assessmentId,
    score: grade.score,
    passed: grade.passed,
    answers,
  });
  const firstPass = grade.passed && previousPass.length === 0;
  let status: ProgressStatus | null = null;
  if (assessment.lessonId) {
    const [lesson] = await db
      .select()
      .from(s.lessons)
      .where(eq(s.lessons.id, assessment.lessonId))
      .limit(1);
    if (firstPass && lesson) {
      const base =
        lesson.kind === "assessment"
          ? XP.moduleAssessment
          : lesson.kind === "practical"
            ? XP.practical
            : XP.lesson;
      const coins =
        lesson.kind === "assessment"
          ? COINS.moduleAssessment
          : lesson.kind === "practical"
            ? COINS.practical
            : COINS.lesson;
      await awardXp(userId, base, coins, `Completed: ${lesson.title}`, "lesson", lesson.slug);
      if (grade.score === 100) {
        await awardXp(userId, XP.perfect, COINS.perfect, `Perfect score: ${lesson.title}`, "perfect", lesson.slug);
      }
    }
    status = await syncLessonProgress(userId, assessment.lessonId);
  }
  await touchStreak(userId);
  const newAchievements = await evaluateAchievements(userId);
  return { firstPass, status, newAchievements };
}

export async function evaluateAchievements(userId: number): Promise<string[]> {
  const earned = await db
    .select({ slug: s.achievements.slug })
    .from(s.userAchievements)
    .innerJoin(s.achievements, eq(s.achievements.id, s.userAchievements.achievementId))
    .where(eq(s.userAchievements.userId, userId));
  const earnedSlugs = new Set(earned.map((e) => e.slug));
  const pending = ACHIEVEMENTS.filter((a) => !earnedSlugs.has(a.slug));
  if (!pending.length) return [];

  const [{ lessons }] = await db
    .select({ lessons: count() })
    .from(s.lessonProgress)
    .where(
      and(
        eq(s.lessonProgress.userId, userId),
        inArray(s.lessonProgress.status, ["completed", "mastered"])
      )
    );
  const [{ exercises }] = await db
    .select({ exercises: countDistinct() })
    .from(s.codeSubmissions)
    .where(and(eq(s.codeSubmissions.userId, userId), eq(s.codeSubmissions.passed, true)));
  const modulePasses = await db
    .select({ slug: s.modules.slug, best: sql<number>`max(${s.assessmentAttempts.score})` })
    .from(s.assessmentAttempts)
    .innerJoin(s.assessments, eq(s.assessments.id, s.assessmentAttempts.assessmentId))
    .innerJoin(s.modules, eq(s.modules.id, s.assessments.moduleId))
    .where(
      and(
        eq(s.assessmentAttempts.userId, userId),
        eq(s.assessmentAttempts.passed, true),
        eq(s.assessments.kind, "module")
      )
    )
    .groupBy(s.modules.slug);
  const profile = await ensureGameProfile(userId, DEFAULT_AVATAR);
  const [{ approved }] = await db
    .select({ approved: count() })
    .from(s.capstoneMilestones)
    .where(and(eq(s.capstoneMilestones.userId, userId), eq(s.capstoneMilestones.status, "approved")));

  const passedModules = new Set(modulePasses.map((m) => m.slug));
  const perfect = modulePasses.some((m) => Number(m.best) === 100);
  const unlocked: string[] = [];

  for (const achievement of pending) {
    const c = achievement.criteria;
    let matches = false;
    switch (c.type) {
      case "first_lesson":
        matches = lessons >= 1;
        break;
      case "lessons_completed":
        matches = lessons >= (c.count ?? 1);
        break;
      case "first_exercise":
        matches = exercises >= 1;
        break;
      case "exercises_passed":
        matches = exercises >= (c.count ?? 1);
        break;
      case "module_completed":
        matches = c.moduleSlug ? passedModules.has(c.moduleSlug) : false;
        break;
      case "boss":
        matches = passedModules.size >= (c.count ?? 1);
        break;
      case "perfect_assessment":
        matches = perfect;
        break;
      case "streak":
        matches = profile.streakDays >= (c.count ?? 1);
        break;
      case "level":
        matches = profile.level >= (c.count ?? 1);
        break;
      case "capstone":
        matches = approved >= CAPSTONE_MILESTONES.length;
        break;
    }
    if (!matches) continue;
    const [row] = await db
      .select({ id: s.achievements.id })
      .from(s.achievements)
      .where(eq(s.achievements.slug, achievement.slug))
      .limit(1);
    if (!row) continue;
    await db
      .insert(s.userAchievements)
      .values({ userId, achievementId: row.id })
      .onConflictDoNothing();
    await awardXp(
      userId,
      achievement.xpReward,
      achievement.coinsReward,
      `Achievement: ${achievement.title}`,
      "achievement",
      achievement.slug
    );
    const current = await ensureGameProfile(userId, DEFAULT_AVATAR);
    const inventory = [...current.inventory];
    if (!inventory.some((i) => i.id === `title-${achievement.slug}`)) {
      inventory.push({ id: `title-${achievement.slug}`, name: achievement.title, kind: "title" });
    }
    if (!inventory.some((i) => i.id === `trophy-${achievement.slug}`)) {
      inventory.push({ id: `trophy-${achievement.slug}`, name: achievement.title, kind: "trophy" });
    }
    await db
      .update(s.gameProfiles)
      .set({ inventory, updatedAt: new Date() })
      .where(eq(s.gameProfiles.userId, userId));
    unlocked.push(achievement.slug);
  }
  return unlocked;
}

function countDistinct() {
  return sql<number>`count(distinct ${s.codeSubmissions.exerciseId})`;
}

export async function issueCertificateIfEligible(userId: number): Promise<string | null> {
  const existing = await db
    .select()
    .from(s.certificates)
    .where(and(eq(s.certificates.userId, userId), eq(s.certificates.kind, "course")))
    .limit(1);
  if (existing[0]) return existing[0].code;

  const moduleAssessments = await db
    .select({ id: s.assessments.id })
    .from(s.assessments)
    .where(eq(s.assessments.kind, "module"));
  if (!moduleAssessments.length) return null;
  const passed = await db
    .selectDistinct({ assessmentId: s.assessmentAttempts.assessmentId })
    .from(s.assessmentAttempts)
    .where(
      and(
        eq(s.assessmentAttempts.userId, userId),
        eq(s.assessmentAttempts.passed, true),
        inArray(
          s.assessmentAttempts.assessmentId,
          moduleAssessments.map((m) => m.id)
        )
      )
    );
  const [{ approved }] = await db
    .select({ approved: count() })
    .from(s.capstoneMilestones)
    .where(and(eq(s.capstoneMilestones.userId, userId), eq(s.capstoneMilestones.status, "approved")));
  if (passed.length < moduleAssessments.length || approved < CAPSTONE_MILESTONES.length) return null;

  const [user] = await db.select().from(s.users).where(eq(s.users.id, userId)).limit(1);
  const code = `CMN-${userId.toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  await db.insert(s.certificates).values({
    userId,
    code,
    kind: "course",
    title: "Come & Master Node.js — Full-Stack Engineer",
    meta: { name: user?.name ?? "", modules: moduleAssessments.length },
  });
  await evaluateAchievements(userId);
  return code;
}
