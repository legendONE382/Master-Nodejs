import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type {
  AchievementCriteria,
  Avatar,
  Block,
  ExerciseMode,
  ExerciseSpec,
  GameInventoryItem,
  GamePosition,
  ProgressStatus,
  Question,
  QuestStep,
  QuestStory,
  RegionSpec,
  Role,
  TestCase,
  UserSettings,
} from "../lib/types";

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    name: text("name").notNull(),
    role: text("role").$type<Role>().notNull().default("student"),
    avatar: jsonb("avatar").$type<Avatar>().notNull(),
    settings: jsonb("settings").$type<UserSettings>().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("users_email_idx").on(t.email)]
);

export const sessions = pgTable(
  "sessions",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("sessions_token_idx").on(t.tokenHash), index("sessions_user_idx").on(t.userId)]
);

export const appMeta = pgTable("app_meta", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

export const courses = pgTable(
  "courses",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    published: boolean("published").notNull().default(true),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("courses_slug_idx").on(t.slug)]
);

export const modules = pgTable(
  "modules",
  {
    id: serial("id").primaryKey(),
    courseId: integer("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    order: integer("order").notNull(),
    region: jsonb("region").$type<RegionSpec>().notNull(),
    published: boolean("published").notNull().default(true),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("modules_slug_idx").on(t.slug), index("modules_course_idx").on(t.courseId)]
);

export const lessons = pgTable(
  "lessons",
  {
    id: serial("id").primaryKey(),
    moduleId: integer("module_id")
      .notNull()
      .references(() => modules.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    kind: text("kind").$type<"topic" | "practical" | "assessment">().notNull().default("topic"),
    order: integer("order").notNull(),
    objectives: jsonb("objectives").$type<string[]>().notNull().default([]),
    content: jsonb("content").$type<Block[]>().notNull().default([]),
    instructorNotes: text("instructor_notes").notNull().default(""),
    estimatedMinutes: integer("estimated_minutes").notNull().default(15),
    published: boolean("published").notNull().default(true),
    prerequisites: jsonb("prerequisites").$type<string[]>().notNull().default([]),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("lessons_slug_idx").on(t.slug),
    index("lessons_module_idx").on(t.moduleId, t.order),
  ]
);

export const exercises = pgTable(
  "exercises",
  {
    id: serial("id").primaryKey(),
    lessonId: integer("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    kind: text("kind").$type<"js" | "node" | "sql">().notNull().default("js"),
    mode: text("mode").$type<ExerciseMode>().notNull().default("build"),
    instructions: text("instructions").notNull(),
    starterCode: text("starter_code").notNull(),
    solutionCode: text("solution_code").notNull(),
    hints: jsonb("hints").$type<string[]>().notNull().default([]),
    tests: jsonb("tests").$type<TestCase[]>().notNull().default([]),
    points: integer("points").notNull().default(20),
    explanation: text("explanation").notNull().default(""),
    expectedRows: jsonb("expected_rows").$type<unknown[][] | null>(),
    order: integer("order").notNull().default(1),
  },
  (t) => [uniqueIndex("exercises_slug_idx").on(t.slug), index("exercises_lesson_idx").on(t.lessonId)]
);

export const assessments = pgTable(
  "assessments",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    kind: text("kind").$type<"lesson" | "module" | "final">().notNull().default("lesson"),
    lessonId: integer("lesson_id").references(() => lessons.id, { onDelete: "cascade" }),
    moduleId: integer("module_id").references(() => modules.id, { onDelete: "cascade" }),
    passScore: integer("pass_score").notNull().default(70),
    questions: jsonb("questions").$type<Question[]>().notNull().default([]),
    published: boolean("published").notNull().default(true),
  },
  (t) => [uniqueIndex("assessments_slug_idx").on(t.slug), index("assessments_lesson_idx").on(t.lessonId)]
);

export const enrollments = pgTable(
  "enrollments",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    courseId: integer("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("enrollments_user_course_idx").on(t.userId, t.courseId)]
);

export const lessonProgress = pgTable(
  "lesson_progress",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    lessonId: integer("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    status: text("status").$type<ProgressStatus>().notNull().default("in_progress"),
    score: integer("score"),
    exercisesPassed: integer("exercises_passed").notNull().default(0),
    timeSpentSeconds: integer("time_spent_seconds").notNull().default(0),
    lastSeenAt: timestamp("last_seen_at").defaultNow().notNull(),
    completedAt: timestamp("completed_at"),
  },
  (t) => [
    uniqueIndex("lesson_progress_user_lesson_idx").on(t.userId, t.lessonId),
    index("lesson_progress_user_idx").on(t.userId),
  ]
);

export const assessmentAttempts = pgTable(
  "assessment_attempts",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    assessmentId: integer("assessment_id")
      .notNull()
      .references(() => assessments.id, { onDelete: "cascade" }),
    score: integer("score").notNull(),
    passed: boolean("passed").notNull(),
    answers: jsonb("answers").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("attempts_user_assessment_idx").on(t.userId, t.assessmentId)]
);

export const codeSubmissions = pgTable(
  "code_submissions",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    exerciseId: integer("exercise_id")
      .notNull()
      .references(() => exercises.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    passed: boolean("passed").notNull(),
    results: jsonb("results").$type<unknown>().notNull().default([]),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("submissions_user_exercise_idx").on(t.userId, t.exerciseId)]
);

export const classrooms = pgTable(
  "classrooms",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    code: text("code").notNull(),
    description: text("description").notNull().default(""),
    instructorId: integer("instructor_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    archived: boolean("archived").notNull().default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("classrooms_code_idx").on(t.code), index("classrooms_instructor_idx").on(t.instructorId)]
);

export const classroomMembers = pgTable(
  "classroom_members",
  {
    id: serial("id").primaryKey(),
    classroomId: integer("classroom_id")
      .notNull()
      .references(() => classrooms.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    joinedAt: timestamp("joined_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("classroom_members_idx").on(t.classroomId, t.userId)]
);

export const assignments = pgTable(
  "assignments",
  {
    id: serial("id").primaryKey(),
    classroomId: integer("classroom_id")
      .notNull()
      .references(() => classrooms.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    instructions: text("instructions").notNull().default(""),
    kind: text("kind").$type<"lessons" | "module" | "quiz">().notNull().default("lessons"),
    lessonSlugs: jsonb("lesson_slugs").$type<string[]>().notNull().default([]),
    moduleSlug: text("module_slug"),
    assessmentSlug: text("assessment_slug"),
    dueAt: timestamp("due_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("assignments_classroom_idx").on(t.classroomId)]
);

export const assignmentSubmissions = pgTable(
  "assignment_submissions",
  {
    id: serial("id").primaryKey(),
    assignmentId: integer("assignment_id")
      .notNull()
      .references(() => assignments.id, { onDelete: "cascade" }),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: text("status")
      .$type<"assigned" | "in_progress" | "submitted" | "reviewed">()
      .notNull()
      .default("assigned"),
    score: integer("score"),
    response: text("response").notNull().default(""),
    submittedAt: timestamp("submitted_at"),
    feedback: text("feedback").notNull().default(""),
    gradedBy: integer("graded_by").references(() => users.id, { onDelete: "set null" }),
    gradedAt: timestamp("graded_at"),
  },
  (t) => [uniqueIndex("assignment_submissions_idx").on(t.assignmentId, t.userId)]
);

export const announcements = pgTable(
  "announcements",
  {
    id: serial("id").primaryKey(),
    classroomId: integer("classroom_id")
      .notNull()
      .references(() => classrooms.id, { onDelete: "cascade" }),
    authorId: integer("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("announcements_classroom_idx").on(t.classroomId)]
);

export const feedbackNotes = pgTable(
  "feedback_notes",
  {
    id: serial("id").primaryKey(),
    classroomId: integer("classroom_id").references(() => classrooms.id, { onDelete: "cascade" }),
    studentId: integer("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    authorId: integer("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("feedback_student_idx").on(t.studentId)]
);

export const gameProfiles = pgTable(
  "game_profiles",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    xp: integer("xp").notNull().default(0),
    level: integer("level").notNull().default(1),
    coins: integer("coins").notNull().default(0),
    avatar: jsonb("avatar").$type<Avatar>().notNull(),
    position: jsonb("position").$type<GamePosition>().notNull(),
    inventory: jsonb("inventory").$type<GameInventoryItem[]>().notNull().default([]),
    equippedTitle: text("equipped_title").notNull().default("Novice Coder"),
    streakDays: integer("streak_days").notNull().default(0),
    lastActiveDate: text("last_active_date").notNull().default(""),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("game_profiles_user_idx").on(t.userId)]
);

export const xpTransactions = pgTable(
  "xp_transactions",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    amount: integer("amount").notNull(),
    reason: text("reason").notNull(),
    refType: text("ref_type").notNull().default(""),
    refId: text("ref_id").notNull().default(""),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("xp_user_idx").on(t.userId)]
);

export const achievements = pgTable(
  "achievements",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    icon: text("icon").notNull().default("star"),
    xpReward: integer("xp_reward").notNull().default(0),
    coinsReward: integer("coins_reward").notNull().default(0),
    criteria: jsonb("criteria").$type<AchievementCriteria>().notNull(),
  },
  (t) => [uniqueIndex("achievements_slug_idx").on(t.slug)]
);

export const userAchievements = pgTable(
  "user_achievements",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    achievementId: integer("achievement_id")
      .notNull()
      .references(() => achievements.id, { onDelete: "cascade" }),
    earnedAt: timestamp("earned_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("user_achievements_idx").on(t.userId, t.achievementId)]
);

export const quests = pgTable(
  "quests",
  {
    id: serial("id").primaryKey(),
    lessonId: integer("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    moduleId: integer("module_id")
      .notNull()
      .references(() => modules.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    story: jsonb("story").$type<QuestStory>().notNull(),
    steps: jsonb("steps").$type<QuestStep[]>().notNull().default([]),
    boss: boolean("boss").notNull().default(false),
    order: integer("order").notNull().default(1),
    xpReward: integer("xp_reward").notNull().default(50),
    coinsReward: integer("coins_reward").notNull().default(10),
  },
  (t) => [uniqueIndex("quests_slug_idx").on(t.slug), uniqueIndex("quests_lesson_idx").on(t.lessonId)]
);

export const questProgress = pgTable(
  "quest_progress",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    questId: integer("quest_id")
      .notNull()
      .references(() => quests.id, { onDelete: "cascade" }),
    status: text("status").$type<"available" | "active" | "completed">().notNull().default("active"),
    stepsDone: jsonb("steps_done").$type<string[]>().notNull().default([]),
    completedAt: timestamp("completed_at"),
  },
  (t) => [uniqueIndex("quest_progress_idx").on(t.userId, t.questId)]
);

export const certificates = pgTable(
  "certificates",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    kind: text("kind").$type<"course" | "module">().notNull().default("course"),
    title: text("title").notNull(),
    meta: jsonb("meta").$type<Record<string, unknown>>().notNull().default({}),
    issuedAt: timestamp("issued_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("certificates_code_idx").on(t.code), index("certificates_user_idx").on(t.userId)]
);

export const capstoneMilestones = pgTable(
  "capstone_milestones",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    status: text("status")
      .$type<"locked" | "open" | "submitted" | "approved" | "needs_work">()
      .notNull()
      .default("open"),
    repoUrl: text("repo_url").notNull().default(""),
    notes: text("notes").notNull().default(""),
    submittedAt: timestamp("submitted_at"),
    reviewedBy: integer("reviewed_by").references(() => users.id, { onDelete: "set null" }),
    feedback: text("feedback").notNull().default(""),
    reviewedAt: timestamp("reviewed_at"),
  },
  (t) => [uniqueIndex("capstone_user_key_idx").on(t.userId, t.key)]
);

export const dailyChallenges = pgTable(
  "daily_challenges",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    date: text("date").notNull(),
    exerciseSlug: text("exercise_slug").notNull(),
    completed: boolean("completed").notNull().default(false),
  },
  (t) => [uniqueIndex("daily_user_date_idx").on(t.userId, t.date)]
);

export type ExerciseRow = typeof exercises.$inferSelect;
export type ExerciseSpecShape = ExerciseSpec;
