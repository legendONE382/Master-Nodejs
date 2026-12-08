import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import * as s from "@/db/schema";
import { CAPSTONE_MILESTONES } from "@/content";
import { todayIso } from "./format";
import { GLOBAL_COURSE_UNLOCK_SETTING } from "./site-settings";
import type { ProgressStatus, RegionSpec, Role } from "./types";

export interface LessonIndex {
  id: number;
  slug: string;
  title: string;
  summary: string;
  kind: "topic" | "practical" | "assessment";
  order: number;
  estimatedMinutes: number;
  moduleId: number;
  moduleSlug: string;
  moduleTitle: string;
  moduleOrder: number;
  regionSlug: string;
  status: ProgressStatus;
  score: number | null;
  unlocked: boolean;
}

export interface ModuleIndex {
  id: number;
  slug: string;
  title: string;
  description: string;
  order: number;
  region: RegionSpec;
  lessons: LessonIndex[];
  completed: number;
  total: number;
  percent: number;
  unlocked: boolean;
}

export function isDone(status: ProgressStatus): boolean {
  return status === "completed" || status === "mastered";
}

export async function getCurriculumForUser(
  userId: number | null,
  role: Role = "student"
): Promise<{ modules: ModuleIndex[]; lessons: LessonIndex[] }> {
  const moduleRows = await db
    .select({
      id: s.modules.id,
      slug: s.modules.slug,
      title: s.modules.title,
      description: s.modules.description,
      order: s.modules.order,
      region: s.modules.region,
    })
    .from(s.modules)
    .where(eq(s.modules.published, true))
    .orderBy(asc(s.modules.order));
  const lessonRows = await db
    .select({
      id: s.lessons.id,
      slug: s.lessons.slug,
      title: s.lessons.title,
      summary: s.lessons.summary,
      kind: s.lessons.kind,
      order: s.lessons.order,
      estimatedMinutes: s.lessons.estimatedMinutes,
      moduleId: s.lessons.moduleId,
    })
    .from(s.lessons)
    .where(eq(s.lessons.published, true))
    .orderBy(asc(s.lessons.moduleId), asc(s.lessons.order));
  const progress = userId
    ? await db.select().from(s.lessonProgress).where(eq(s.lessonProgress.userId, userId))
    : [];
  const [courseAccess] =
    role === "student" && userId !== null
      ? await db
          .select({ value: s.appMeta.value })
          .from(s.appMeta)
          .where(eq(s.appMeta.key, GLOBAL_COURSE_UNLOCK_SETTING))
          .limit(1)
      : [];
  const allCoursesUnlocked = courseAccess?.value === "true";
  const progressByLesson = new Map(progress.map((p) => [p.lessonId, p]));
  const staff = role === "instructor" || role === "admin";

  const modules: ModuleIndex[] = [];
  const all: LessonIndex[] = [];
  let previousModuleDone = true;

  for (const m of moduleRows) {
    const rows = lessonRows.filter((l) => l.moduleId === m.id);
    const unlocked = staff || allCoursesUnlocked || previousModuleDone;
    const lessons: LessonIndex[] = rows.map((l, index) => {
      const p = progressByLesson.get(l.id);
      const status: ProgressStatus = p?.status ?? "not_started";
      const previous = index > 0 ? lessonsPlaceholder(rows[index - 1], progressByLesson) : true;
      return {
        id: l.id,
        slug: l.slug,
        title: l.title,
        summary: l.summary,
        kind: l.kind,
        order: l.order,
        estimatedMinutes: l.estimatedMinutes,
        moduleId: m.id,
        moduleSlug: m.slug,
        moduleTitle: m.title,
        moduleOrder: m.order,
        regionSlug: m.region.slug,
        status,
        score: p?.score ?? null,
        unlocked: allCoursesUnlocked || (unlocked && previous),
      };
    });
    const completed = lessons.filter((l) => isDone(l.status)).length;
    const assessmentLesson = lessons.find((l) => l.kind === "assessment");
    previousModuleDone = assessmentLesson ? isDone(assessmentLesson.status) : completed === lessons.length;
    modules.push({
      id: m.id,
      slug: m.slug,
      title: m.title,
      description: m.description,
      order: m.order,
      region: m.region,
      lessons,
      completed,
      total: lessons.length,
      percent: lessons.length ? Math.round((completed / lessons.length) * 100) : 0,
      unlocked,
    });
    all.push(...lessons);
  }
  return { modules, lessons: all };
}

function lessonsPlaceholder(
  row: { id: number },
  progressByLesson: Map<number, typeof s.lessonProgress.$inferSelect>
): boolean {
  const p = progressByLesson.get(row.id);
  return p ? isDone(p.status) : false;
}

export async function getLessonDetail(slug: string, userId: number | null, role: Role = "student") {
  const curriculum = await getCurriculumForUser(userId, role);
  const index = curriculum.lessons.find((l) => l.slug === slug);
  if (!index) return null;
  const [lesson] = await db.select().from(s.lessons).where(eq(s.lessons.id, index.id)).limit(1);
  const courseModule = curriculum.modules.find((m) => m.id === lesson.moduleId)!;
  const lessonExercises = await db
    .select()
    .from(s.exercises)
    .where(eq(s.exercises.lessonId, lesson.id))
    .orderBy(asc(s.exercises.order));
  const [assessment] = await db
    .select()
    .from(s.assessments)
    .where(eq(s.assessments.lessonId, lesson.id))
    .limit(1);
  const attempts = assessment && userId
    ? await db
        .select()
        .from(s.assessmentAttempts)
        .where(
          and(
            eq(s.assessmentAttempts.userId, userId),
            eq(s.assessmentAttempts.assessmentId, assessment.id)
          )
        )
        .orderBy(desc(s.assessmentAttempts.createdAt))
        .limit(10)
    : [];
  const submissions = userId
    ? await db
        .select()
        .from(s.codeSubmissions)
        .where(
          and(
            eq(s.codeSubmissions.userId, userId),
            inArray(
              s.codeSubmissions.exerciseId,
              lessonExercises.map((e) => e.id)
            )
          )
        )
        .orderBy(desc(s.codeSubmissions.createdAt))
    : [];
  const position = curriculum.lessons.findIndex((l) => l.id === lesson.id);
  const previous = position > 0 ? curriculum.lessons[position - 1] : null;
  const next = position < curriculum.lessons.length - 1 ? curriculum.lessons[position + 1] : null;
  const [quest] = await db.select().from(s.quests).where(eq(s.quests.lessonId, lesson.id)).limit(1);
  return {
    lesson,
    module: courseModule,
    index,
    exercises: lessonExercises,
    assessment: assessment ?? null,
    attempts,
    submissions,
    previous,
    next,
    quest: quest ?? null,
  };
}

export async function getDashboard(userId: number) {
  const curriculum = await getCurriculumForUser(userId);
  const lessons = curriculum.lessons;
  const done = lessons.filter((l) => isDone(l.status));
  const inProgress = lessons
    .filter((l) => l.status === "in_progress" || l.status === "needs_improvement")
    .sort((a, b) => (a.status === "needs_improvement" ? -1 : 1) - (b.status === "needs_improvement" ? -1 : 1));
  const notStarted = lessons.filter((l) => l.status === "not_started" && l.unlocked);
  const continueLesson = inProgress[0] ?? notStarted[0] ?? lessons.find((l) => !isDone(l.status)) ?? null;
  const recommended =
    lessons.find((l) => l.status === "needs_improvement") ??
    notStarted[0] ??
    lessons.find((l) => !isDone(l.status) && l.unlocked) ??
    null;
  const upcoming = notStarted.filter((l) => l.slug !== continueLesson?.slug).slice(0, 4);

  const [{ seconds }] = await db
    .select({ seconds: sql<number>`coalesce(sum(${s.lessonProgress.timeSpentSeconds}), 0)` })
    .from(s.lessonProgress)
    .where(eq(s.lessonProgress.userId, userId));

  const recentAttempts = await db
    .select({
      id: s.assessmentAttempts.id,
      score: s.assessmentAttempts.score,
      passed: s.assessmentAttempts.passed,
      createdAt: s.assessmentAttempts.createdAt,
      title: s.assessments.title,
      kind: s.assessments.kind,
      assessmentSlug: s.assessments.slug,
    })
    .from(s.assessmentAttempts)
    .innerJoin(s.assessments, eq(s.assessments.id, s.assessmentAttempts.assessmentId))
    .where(eq(s.assessmentAttempts.userId, userId))
    .orderBy(desc(s.assessmentAttempts.createdAt))
    .limit(5);

  const recentSubmissions = await db
    .select({
      id: s.codeSubmissions.id,
      passed: s.codeSubmissions.passed,
      createdAt: s.codeSubmissions.createdAt,
      title: s.exercises.title,
      slug: s.exercises.slug,
      lessonSlug: s.lessons.slug,
    })
    .from(s.codeSubmissions)
    .innerJoin(s.exercises, eq(s.exercises.id, s.codeSubmissions.exerciseId))
    .innerJoin(s.lessons, eq(s.lessons.id, s.exercises.lessonId))
    .where(eq(s.codeSubmissions.userId, userId))
    .orderBy(desc(s.codeSubmissions.createdAt))
    .limit(5);

  const [{ passedExercises }] = await db
    .select({ passedExercises: sql<number>`count(distinct ${s.codeSubmissions.exerciseId})` })
    .from(s.codeSubmissions)
    .where(and(eq(s.codeSubmissions.userId, userId), eq(s.codeSubmissions.passed, true)));

  const earned = await db
    .select({
      slug: s.achievements.slug,
      title: s.achievements.title,
      description: s.achievements.description,
      icon: s.achievements.icon,
      earnedAt: s.userAchievements.earnedAt,
    })
    .from(s.userAchievements)
    .innerJoin(s.achievements, eq(s.achievements.id, s.userAchievements.achievementId))
    .where(eq(s.userAchievements.userId, userId))
    .orderBy(desc(s.userAchievements.earnedAt));

  const [profile] = await db.select().from(s.gameProfiles).where(eq(s.gameProfiles.userId, userId)).limit(1);
  const classrooms = await db
    .select({
      id: s.classrooms.id,
      name: s.classrooms.name,
      code: s.classrooms.code,
      instructor: s.users.name,
    })
    .from(s.classroomMembers)
    .innerJoin(s.classrooms, eq(s.classrooms.id, s.classroomMembers.classroomId))
    .innerJoin(s.users, eq(s.users.id, s.classrooms.instructorId))
    .where(eq(s.classroomMembers.userId, userId));

  const myAssignments = await db
    .select({
      id: s.assignments.id,
      title: s.assignments.title,
      dueAt: s.assignments.dueAt,
      classroomName: s.classrooms.name,
      status: s.assignmentSubmissions.status,
      score: s.assignmentSubmissions.score,
      feedback: s.assignmentSubmissions.feedback,
    })
    .from(s.assignmentSubmissions)
    .innerJoin(s.assignments, eq(s.assignments.id, s.assignmentSubmissions.assignmentId))
    .innerJoin(s.classrooms, eq(s.classrooms.id, s.assignments.classroomId))
    .where(eq(s.assignmentSubmissions.userId, userId))
    .orderBy(asc(s.assignments.dueAt));

  const feedback = await db
    .select({
      id: s.feedbackNotes.id,
      body: s.feedbackNotes.body,
      createdAt: s.feedbackNotes.createdAt,
      author: s.users.name,
    })
    .from(s.feedbackNotes)
    .innerJoin(s.users, eq(s.users.id, s.feedbackNotes.authorId))
    .where(eq(s.feedbackNotes.studentId, userId))
    .orderBy(desc(s.feedbackNotes.createdAt))
    .limit(3);

  return {
    curriculum,
    totals: {
      lessons: lessons.length,
      completed: done.length,
      percent: lessons.length ? Math.round((done.length / lessons.length) * 100) : 0,
      mastered: lessons.filter((l) => l.status === "mastered").length,
      needsImprovement: lessons.filter((l) => l.status === "needs_improvement").length,
      timeSpentSeconds: Number(seconds) || 0,
      passedExercises: Number(passedExercises) || 0,
    },
    continueLesson,
    recommended,
    upcoming,
    recentAttempts,
    recentSubmissions,
    earned,
    profile: profile ?? null,
    classrooms,
    assignments: myAssignments,
    feedback,
    completedModules: curriculum.modules.filter((m) => m.total > 0 && m.completed === m.total),
  };
}

export interface GameQuest {
  id: number;
  slug: string;
  lessonSlug: string;
  lessonTitle: string;
  moduleSlug: string;
  order: number;
  boss: boolean;
  title: string;
  story: typeof s.quests.$inferSelect.story;
  steps: typeof s.quests.$inferSelect.steps;
  status: "locked" | "available" | "active" | "completed";
  stepsDone: string[];
}

export interface GameRegion {
  moduleSlug: string;
  moduleTitle: string;
  region: RegionSpec;
  unlocked: boolean;
  percent: number;
  completed: number;
  total: number;
  bossPassed: boolean;
  quests: GameQuest[];
}

export async function getDailyChallenge(userId: number) {
  const today = todayIso();
  const [existing] = await db
    .select()
    .from(s.dailyChallenges)
    .where(and(eq(s.dailyChallenges.userId, userId), eq(s.dailyChallenges.date, today)))
    .limit(1);
  const pool = await db.select().from(s.exercises).orderBy(asc(s.exercises.slug));
  if (!pool.length) return null;
  const dayNumber = Math.floor(Date.now() / 86_400_000);
  const pick = pool[dayNumber % pool.length];
  if (existing) {
    const [exercise] = await db
      .select()
      .from(s.exercises)
      .where(eq(s.exercises.slug, existing.exerciseSlug))
      .limit(1);
    return { date: today, completed: existing.completed, exercise: exercise ?? pick };
  }
  await db
    .insert(s.dailyChallenges)
    .values({ userId, date: today, exerciseSlug: pick.slug })
    .onConflictDoNothing();
  return { date: today, completed: false, exercise: pick };
}

export async function getGameState(userId: number) {
  const curriculum = await getCurriculumForUser(userId);
  const questRows = await db.select().from(s.quests).orderBy(asc(s.quests.moduleId), asc(s.quests.order));
  const progressRows = await db.select().from(s.questProgress).where(eq(s.questProgress.userId, userId));
  const progressByQuest = new Map(progressRows.map((p) => [p.questId, p]));
  const lessonById = new Map(curriculum.lessons.map((l) => [l.id, l]));

  const regions: GameRegion[] = curriculum.modules.map((m) => {
    const quests = questRows
      .filter((q) => q.moduleId === m.id)
      .map((q) => {
        const lesson = lessonById.get(q.lessonId);
        const lessonStatus = lesson?.status ?? "not_started";
        const status: GameQuest["status"] = isDone(lessonStatus)
          ? "completed"
          : lesson && lesson.unlocked
            ? lessonStatus === "in_progress" || lessonStatus === "needs_improvement"
              ? "active"
              : "available"
            : "locked";
        return {
          id: q.id,
          slug: q.slug,
          lessonSlug: lesson?.slug ?? "",
          lessonTitle: lesson?.title ?? q.title,
          moduleSlug: m.slug,
          order: q.order,
          boss: q.boss,
          title: q.title,
          story: q.story,
          steps: q.steps,
          status,
          stepsDone: progressByQuest.get(q.id)?.stepsDone ?? [],
        };
      });
    const boss = quests.find((q) => q.boss);
    return {
      moduleSlug: m.slug,
      moduleTitle: m.title,
      region: m.region,
      unlocked: m.unlocked,
      percent: m.percent,
      completed: m.completed,
      total: m.total,
      bossPassed: boss ? boss.status === "completed" : false,
      quests,
    };
  });

  const [profile] = await db.select().from(s.gameProfiles).where(eq(s.gameProfiles.userId, userId)).limit(1);
  const earned = await db
    .select({
      slug: s.achievements.slug,
      title: s.achievements.title,
      description: s.achievements.description,
      icon: s.achievements.icon,
      earnedAt: s.userAchievements.earnedAt,
    })
    .from(s.userAchievements)
    .innerJoin(s.achievements, eq(s.achievements.id, s.userAchievements.achievementId))
    .where(eq(s.userAchievements.userId, userId));
  const daily = await getDailyChallenge(userId);
  return { regions, profile: profile ?? null, earned, daily };
}

export async function getInstructorOverview(userId: number) {
  const classes = await db
    .select()
    .from(s.classrooms)
    .where(eq(s.classrooms.instructorId, userId))
    .orderBy(desc(s.classrooms.createdAt));
  const ids = classes.map((c) => c.id);
  const members = ids.length
    ? await db
        .select({
          classroomId: s.classroomMembers.classroomId,
          userId: s.users.id,
          name: s.users.name,
          email: s.users.email,
        })
        .from(s.classroomMembers)
        .innerJoin(s.users, eq(s.users.id, s.classroomMembers.userId))
        .where(inArray(s.classroomMembers.classroomId, ids))
    : [];
  const assignmentRows = ids.length
    ? await db.select().from(s.assignments).where(inArray(s.assignments.classroomId, ids))
    : [];
  const submissions = ids.length
    ? await db
        .select({
          assignmentId: s.assignmentSubmissions.assignmentId,
          userId: s.assignmentSubmissions.userId,
          status: s.assignmentSubmissions.status,
          score: s.assignmentSubmissions.score,
        })
        .from(s.assignmentSubmissions)
        .innerJoin(s.assignments, eq(s.assignments.id, s.assignmentSubmissions.assignmentId))
        .where(inArray(s.assignments.classroomId, ids))
    : [];
  return { classes, members, assignments: assignmentRows, submissions };
}

export async function getClassroomDetail(classroomId: number, instructorId: number) {
  const [classroom] = await db
    .select()
    .from(s.classrooms)
    .where(and(eq(s.classrooms.id, classroomId), eq(s.classrooms.instructorId, instructorId)))
    .limit(1);
  if (!classroom) return null;
  const members = await db
    .select({ userId: s.users.id, name: s.users.name, email: s.users.email, joinedAt: s.classroomMembers.joinedAt })
    .from(s.classroomMembers)
    .innerJoin(s.users, eq(s.users.id, s.classroomMembers.userId))
    .where(eq(s.classroomMembers.classroomId, classroomId));
  const curriculum = await getCurriculumForUser(null, "instructor");
  const totalLessons = curriculum.lessons.length;
  const memberIds = members.map((m) => m.userId);
  const progress = memberIds.length
    ? await db.select().from(s.lessonProgress).where(inArray(s.lessonProgress.userId, memberIds))
    : [];
  const attempts = memberIds.length
    ? await db
        .select({
          userId: s.assessmentAttempts.userId,
          score: s.assessmentAttempts.score,
          passed: s.assessmentAttempts.passed,
          createdAt: s.assessmentAttempts.createdAt,
          title: s.assessments.title,
          kind: s.assessments.kind,
        })
        .from(s.assessmentAttempts)
        .innerJoin(s.assessments, eq(s.assessments.id, s.assessmentAttempts.assessmentId))
        .where(inArray(s.assessmentAttempts.userId, memberIds))
        .orderBy(desc(s.assessmentAttempts.createdAt))
    : [];
  const students = members.map((m) => {
    const own = progress.filter((p) => p.userId === m.userId);
    const completed = own.filter((p) => isDone(p.status)).length;
    const ownAttempts = attempts.filter((a) => a.userId === m.userId);
    const scored = ownAttempts.filter((a) => a.kind === "module");
    const average = scored.length
      ? Math.round(scored.reduce((sum, a) => sum + a.score, 0) / scored.length)
      : null;
    const lastActive = own.reduce<Date | null>(
      (latest, p) => (!latest || p.lastSeenAt > latest ? p.lastSeenAt : latest),
      null
    );
    return {
      ...m,
      completed,
      total: totalLessons,
      percent: totalLessons ? Math.round((completed / totalLessons) * 100) : 0,
      average,
      attempts: ownAttempts.length,
      lastActive,
      struggling: completed > 0 && (average !== null && average < 60),
      needsAttention: own.some((p) => p.status === "needs_improvement"),
      recentAttempts: ownAttempts.slice(0, 5),
    };
  });
  const assignmentRows = await db
    .select()
    .from(s.assignments)
    .where(eq(s.assignments.classroomId, classroomId))
    .orderBy(desc(s.assignments.createdAt));
  const submissions = await db
    .select({
      id: s.assignmentSubmissions.id,
      assignmentId: s.assignmentSubmissions.assignmentId,
      userId: s.assignmentSubmissions.userId,
      status: s.assignmentSubmissions.status,
      score: s.assignmentSubmissions.score,
      response: s.assignmentSubmissions.response,
      feedback: s.assignmentSubmissions.feedback,
      submittedAt: s.assignmentSubmissions.submittedAt,
      student: s.users.name,
    })
    .from(s.assignmentSubmissions)
    .innerJoin(s.users, eq(s.users.id, s.assignmentSubmissions.userId))
    .innerJoin(s.assignments, eq(s.assignments.id, s.assignmentSubmissions.assignmentId))
    .where(eq(s.assignments.classroomId, classroomId));
  const classAnnouncements = await db
    .select({ id: s.announcements.id, body: s.announcements.body, createdAt: s.announcements.createdAt, author: s.users.name })
    .from(s.announcements)
    .innerJoin(s.users, eq(s.users.id, s.announcements.authorId))
    .where(eq(s.announcements.classroomId, classroomId))
    .orderBy(desc(s.announcements.createdAt));
  const notes = await db
    .select({
      id: s.feedbackNotes.id,
      studentId: s.feedbackNotes.studentId,
      body: s.feedbackNotes.body,
      createdAt: s.feedbackNotes.createdAt,
      student: s.users.name,
    })
    .from(s.feedbackNotes)
    .innerJoin(s.users, eq(s.users.id, s.feedbackNotes.studentId))
    .where(eq(s.feedbackNotes.classroomId, classroomId))
    .orderBy(desc(s.feedbackNotes.createdAt));
  return {
    classroom,
    students,
    assignments: assignmentRows.map((a) => ({
      ...a,
      submissions: submissions.filter((sub) => sub.assignmentId === a.id),
    })),
    announcements: classAnnouncements,
    notes,
    curriculum,
  };
}

export async function getAdminOverview() {
  const [{ users }] = await db.select({ users: sql<number>`count(*)` }).from(s.users);
  const [{ lessons }] = await db.select({ lessons: sql<number>`count(*)` }).from(s.lessons);
  const [{ modules }] = await db.select({ modules: sql<number>`count(*)` }).from(s.modules);
  const [{ exercises }] = await db.select({ exercises: sql<number>`count(*)` }).from(s.exercises);
  const [{ attempts }] = await db.select({ attempts: sql<number>`count(*)` }).from(s.assessmentAttempts);
  const [{ submissions }] = await db.select({ submissions: sql<number>`count(*)` }).from(s.codeSubmissions);
  const [{ certificates }] = await db.select({ certificates: sql<number>`count(*)` }).from(s.certificates);
  const [{ classrooms }] = await db.select({ classrooms: sql<number>`count(*)` }).from(s.classrooms);
  const [courseAccess] = await db
    .select({ value: s.appMeta.value })
    .from(s.appMeta)
    .where(eq(s.appMeta.key, GLOBAL_COURSE_UNLOCK_SETTING))
    .limit(1);
  const userRows = await db
    .select({ id: s.users.id, name: s.users.name, email: s.users.email, role: s.users.role, createdAt: s.users.createdAt })
    .from(s.users)
    .orderBy(desc(s.users.createdAt), desc(s.users.id));
  const completion = await db
    .select({
      lessonId: s.lessonProgress.lessonId,
      completed: sql<number>`count(*) filter (where ${s.lessonProgress.status} in ('completed','mastered'))`,
      average: sql<number>`round(avg(${s.lessonProgress.score}))`,
    })
    .from(s.lessonProgress)
    .groupBy(s.lessonProgress.lessonId);
  const completionByLesson = new Map(completion.map((c) => [c.lessonId, c]));
  const curriculum = await getCurriculumForUser(null, "admin");
  const certificateRows = await db
    .select({ id: s.certificates.id, code: s.certificates.code, title: s.certificates.title, issuedAt: s.certificates.issuedAt, user: s.users.name })
    .from(s.certificates)
    .innerJoin(s.users, eq(s.users.id, s.certificates.userId))
    .orderBy(desc(s.certificates.issuedAt));
  const lessonDetails = await db
    .select({
      id: s.lessons.id,
      content: s.lessons.content,
      instructorNotes: s.lessons.instructorNotes,
      published: s.lessons.published,
    })
    .from(s.lessons);
  const detailsById = new Map(lessonDetails.map((l) => [l.id, l]));
  return {
    detailsById,
    stats: {
      users: Number(users),
      lessons: Number(lessons),
      modules: Number(modules),
      exercises: Number(exercises),
      attempts: Number(attempts),
      submissions: Number(submissions),
      certificates: Number(certificates),
      classrooms: Number(classrooms),
    },
    users: userRows,
    allCoursesUnlocked: courseAccess?.value === "true",
    curriculum,
    completionByLesson,
    certificates: certificateRows,
  };
}

export async function getCapstoneState(userId: number) {
  const rows = await db
    .select()
    .from(s.capstoneMilestones)
    .where(eq(s.capstoneMilestones.userId, userId));
  const byKey = new Map(rows.map((r) => [r.key, r]));
  const [certificate] = await db
    .select()
    .from(s.certificates)
    .where(and(eq(s.certificates.userId, userId), eq(s.certificates.kind, "course")))
    .limit(1);
  return {
    milestones: CAPSTONE_MILESTONES.map((m) => {
      const row = byKey.get(m.key);
      return {
        ...m,
        status: row?.status ?? "open",
        repoUrl: row?.repoUrl ?? "",
        notes: row?.notes ?? "",
        feedback: row?.feedback ?? "",
        submittedAt: row?.submittedAt ?? null,
      };
    }),
    certificate: certificate ?? null,
  };
}
