import Link from "next/link";
import { eq } from "drizzle-orm";
import { ArrowRight, Check, Gamepad2, GraduationCap, Lock, ShieldCheck, Terminal } from "lucide-react";
import { db } from "@/db";
import * as s from "@/db/schema";
import { SiteHeader } from "@/components/SiteHeader";
import { BlockRenderer } from "@/components/BlockRenderer";
import { CodePlayground } from "@/components/CodePlayground";
import { CAPSTONE_MILESTONES, CAPSTONE_RUBRIC } from "@/content";
import { getSessionUser } from "@/lib/auth";
import { getCurriculumForUser } from "@/lib/queries";

export const dynamic = "force-dynamic";

const DEMO_CODE = `// Try it: edit this code and press Run
const students = [
  { name: "Ada", score: 92 },
  { name: "Ben", score: 58 },
  { name: "Chidi", score: 81 },
];

const passed = students.filter((s) => s.score >= 60);
const average = students.reduce((sum, s) => sum + s.score, 0) / students.length;

console.log("Passed:", passed.map((s) => s.name).join(", "));
console.log("Class average:", average);`;

export default async function LandingPage() {
  const user = await getSessionUser();
  const curriculum = await getCurriculumForUser(null);
  const firstLesson = curriculum.lessons[0];
  const [sample] = firstLesson
    ? await db.select().from(s.lessons).where(eq(s.lessons.id, firstLesson.id)).limit(1)
    : [];
  const previewBlocks = sample ? sample.content.filter((b) => b.type === "text" || b.type === "code").slice(0, 2) : [];
  const totalLessons = curriculum.lessons.length;
  const totalExercises = curriculum.lessons.filter((l) => l.kind === "practical").length;

  return (
    <>
      <SiteHeader user={user ? { name: user.name, role: user.role } : null} />
      <main>
        {/* 1. Hero */}
        <section className="border-b border-[var(--border)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 md:py-20 grid gap-10 lg:grid-cols-[1.15fr_1fr] items-start">
            <div className="space-y-6">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                JavaScript · Node.js · Express · PostgreSQL · React
              </p>
              <h1 className="font-display text-4xl sm:text-5xl md:text-6xl leading-[1.05] tracking-tight">
                Stop Watching Tutorials. Start Building.
              </h1>
              <p className="text-lg text-[var(--muted)] max-w-xl">
                Learn JavaScript and Node.js through practical lessons, real coding challenges and an interactive 2D
                adventure. Go from beginner to building and deploying complete full-stack applications.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link href={user ? "/academy" : "/register"} className="btn btn-primary btn-lg">
                  {user ? "Open your dashboard" : "Start learning"}
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link href="/game" className="btn btn-secondary btn-lg">
                  <Gamepad2 className="w-4 h-4" />
                  Explore the game
                </Link>
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-[var(--muted)]">
                <Link href="/register?role=instructor" className="underline">
                  Teach with the platform
                </Link>
                <a href="#schools" className="underline">
                  Schools and institutions
                </a>
                <span>
                  {curriculum.modules.length} modules · {totalLessons} lessons
                </span>
              </div>
            </div>

            <aside className="card p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                  Inside a real lesson
                </span>
                {sample && <span className="badge">{sample.title}</span>}
              </div>
              <BlockRenderer blocks={previewBlocks} codeSize="sm" />
              {sample && (
                <Link href={`/academy/lessons/${sample.slug}`} className="btn btn-secondary btn-sm">
                  Read the full lesson
                </Link>
              )}
            </aside>
          </div>
        </section>

        {/* 2. Professional Academy */}
        <section className="border-b border-[var(--border)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 grid gap-8 lg:grid-cols-[1fr_1.1fr]">
            <div className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">01 · Professional Academy</p>
              <h2 className="font-display text-3xl">A serious place to learn and to teach.</h2>
              <p className="text-[var(--muted)]">
                Structured lessons with objectives, explanations, annotated code, common mistakes, knowledge checks and
                graded coding exercises. Every lesson can be opened in classroom presentation mode with large type,
                keyboard navigation and private instructor notes.
              </p>
              <ul className="space-y-2 text-sm">
                {[
                  "Real progress from the database: not started, in progress, completed, needs improvement, mastered",
                  "A code playground that runs your JavaScript and SQL in an isolated sandbox",
                  "Assessments that explain why an answer was wrong and store every attempt",
                  "Classrooms, join codes, assignments, deadlines and individual student reports",
                ].map((item) => (
                  <li key={item} className="flex gap-2">
                    <Check className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <Link href={user ? "/academy" : "/register"} className="btn btn-primary">
                Open the Professional Academy
              </Link>
            </div>
            <div className="card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                  Lesson structure
                </span>
                <span className="badge badge-accent">Every lesson</span>
              </div>
              <ol className="grid gap-2 sm:grid-cols-2 text-sm">
                {[
                  "Learning objectives",
                  "Concept explained",
                  "Step-by-step teaching",
                  "Annotated code example",
                  "Real-world use cases",
                  "Common mistakes",
                  "Knowledge checks",
                  "Practical exercise",
                  "Completion assessment",
                  "Instructor notes",
                ].map((item, index) => (
                  <li key={item} className="card-flat p-2.5 flex gap-2">
                    <span className="font-mono text-xs text-[var(--muted)]">{String(index + 1).padStart(2, "0")}</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* 3. Game Academy */}
        <section id="game" className="border-b border-[var(--border)] theme-game text-[var(--ink)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-8">
            <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr] items-start">
              <div className="space-y-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">02 · Game Academy</p>
                <h2 className="font-display text-3xl sm:text-4xl">The Runtime Academy</h2>
                <p className="text-[var(--muted)]">
                  A playable 2D world where each region is a part of the curriculum. Walk your character to a mission
                  terminal, talk to the mentor, study the briefing, repair the code and pass the mission assessment to
                  open the path ahead.
                </p>
                <ul className="space-y-2 text-sm text-[var(--muted)]">
                  {[
                    "Keyboard and touch controls, collision, camera, NPCs and scene transitions",
                    "Missions teach the same lessons as the Professional Academy",
                    "XP, coins, badges and titles come from real work, never from opening a page",
                    "Sound, animation and timed challenges can all be switched off",
                  ].map((item) => (
                    <li key={item} className="flex gap-2">
                      <Check className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/game" className="btn btn-primary">
                  <Gamepad2 className="w-4 h-4" />
                  Enter the Runtime Academy
                </Link>
              </div>

              <div className="game-panel p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-3">
                  World map · {curriculum.modules.length} regions
                </p>
                <svg viewBox="0 0 800 420" className="w-full h-auto" role="img" aria-label="World map of the Runtime Academy">
                  <rect width="800" height="420" rx="10" fill="#16123a" />
                  <path
                    d={curriculum.modules
                      .map((m, i) => `${i === 0 ? "M" : "L"} ${40 + m.region.world.x * 720} ${40 + m.region.world.y * 340}`)
                      .join(" ")}
                    fill="none"
                    stroke="#4a4396"
                    strokeWidth="5"
                    strokeDasharray="2 10"
                    strokeLinecap="round"
                  />
                  {curriculum.modules.map((m) => (
                    <g key={m.id} transform={`translate(${40 + m.region.world.x * 720} ${40 + m.region.world.y * 340})`}>
                      <circle r="20" fill={m.region.theme.ground} stroke={m.region.theme.accent} strokeWidth="4" />
                      <text y="5" textAnchor="middle" fontSize="13" fontWeight="700" fill="#ffffff">
                        {m.order}
                      </text>
                      <text y="40" textAnchor="middle" fontSize="12" fill="#e9e4ff">
                        {m.region.name}
                      </text>
                    </g>
                  ))}
                </svg>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-3 text-xs">
                  {curriculum.modules.slice(0, 6).map((m) => (
                    <div key={m.id} className="rounded-[var(--radius)] bg-[var(--surface-2)] p-2">
                      <p className="font-semibold">{m.region.name}</p>
                      <p className="text-[var(--muted)]">Mentor: {m.region.mentor.name}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Curriculum */}
        <section id="curriculum" className="border-b border-[var(--border)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-6">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">03 · Curriculum</p>
              <h2 className="font-display text-3xl">From your first variable to a deployed application.</h2>
              <p className="text-[var(--muted)]">
                {curriculum.modules.length} modules, {totalLessons} lessons and {totalExercises} practical projects.
                Modules unlock in order, so nobody skips the foundations.
              </p>
            </div>
            <ol className="grid gap-3 md:grid-cols-2">
              {curriculum.modules.map((m) => (
                <li key={m.id} className="card p-4">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-sm text-[var(--muted)]">{String(m.order).padStart(2, "0")}</span>
                    <div className="min-w-0">
                      <h3 className="font-display text-lg">{m.title}</h3>
                      <p className="text-sm text-[var(--muted)]">{m.description}</p>
                      <p className="text-xs text-[var(--muted)] mt-2">
                        {m.lessons.length} lessons · region: {m.region.name}
                      </p>
                      <p className="text-xs text-[var(--muted)] mt-1 line-clamp-2">
                        {m.lessons
                          .slice(0, 5)
                          .map((l) => l.title)
                          .join(" · ")}
                        …
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 5. Interactive coding environment */}
        <section className="border-b border-[var(--border)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 grid gap-8 lg:grid-cols-[0.9fr_1.1fr] items-start">
            <div className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">04 · Code playground</p>
              <h2 className="font-display text-3xl">Write code. Run it for real.</h2>
              <p className="text-[var(--muted)]">
                The editor in every lesson runs your JavaScript in an isolated process: no network, no access to
                application files or secrets, a memory limit and a time limit. SQL exercises run against a separate
                sandbox database that is reset for every attempt.
              </p>
              <ul className="space-y-2 text-sm">
                {[
                  "Syntax highlighting, output panel, error messages and reset",
                  "Starter code, progressive hints, test cases and a worked solution",
                  "Submissions are graded and stored in your learning record",
                ].map((item) => (
                  <li key={item} className="flex gap-2">
                    <Terminal className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-[var(--muted)]">
                The demo on the right is the real playground, limited to short snippets. Create an account for the full
                editor and grading.
              </p>
            </div>
            <CodePlayground initialCode={DEMO_CODE} runEndpoint="/api/execute/demo" height={230} />
          </div>
        </section>

        {/* 6. How the journey works */}
        <section className="border-b border-[var(--border)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-6">
            <h2 className="font-display text-3xl">How the learning journey works</h2>
            <ol className="grid gap-3 md:grid-cols-4">
              {[
                { step: "Learn", body: "Read a focused lesson with annotated examples and real-world context." },
                { step: "Practise", body: "Write code in the playground and run it against real test cases." },
                { step: "Prove it", body: "Pass the completion assessment to mark the lesson complete or mastered." },
                { step: "Build", body: "Use each module's skill in the capstone: a full Student Management System." },
              ].map((item, index) => (
                <li key={item.step} className="card p-4">
                  <span className="font-mono text-xs text-[var(--muted)]">Step {index + 1}</span>
                  <h3 className="font-display text-xl mt-1">{item.step}</h3>
                  <p className="text-sm text-[var(--muted)] mt-1">{item.body}</p>
                </li>
              ))}
            </ol>
            <p className="text-sm text-[var(--muted)] max-w-3xl">
              Progress is shared. Complete a lesson in the Professional Academy and the matching mission in the Game
              Academy is already done, and the other way round. There is one curriculum, one assessment engine and one
              record of your progress.
            </p>
          </div>
        </section>

        {/* 7. Schools */}
        <section id="schools" className="border-b border-[var(--border)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 grid gap-8 lg:grid-cols-2">
            <div className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">05 · Schools and instructors</p>
              <h2 className="font-display text-3xl">Built for the classroom as well as the individual.</h2>
              <p className="text-[var(--muted)]">
                Instructors create classes, share a join code, set assignments with deadlines, review submissions and
                see exactly which students are struggling. Presentation mode turns any lesson into a full-screen
                teaching deck with large type and step-by-step code reveals.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link href="/register?role=instructor" className="btn btn-primary">
                  <GraduationCap className="w-4 h-4" />
                  Create an instructor account
                </Link>
                <Link href="/login" className="btn btn-secondary">
                  Try the demo instructor
                </Link>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { title: "Classrooms", body: "Join codes, membership lists and class announcements." },
                { title: "Assignments", body: "Assign lessons, modules or a quiz, with a deadline." },
                { title: "Student reports", body: "Completion, assessment scores, last activity and who needs help." },
                { title: "Presentation mode", body: "Full-screen lessons, keyboard navigation and instructor-only notes." },
              ].map((item) => (
                <div key={item.title} className="card p-4">
                  <h3 className="font-semibold">{item.title}</h3>
                  <p className="text-sm text-[var(--muted)] mt-1">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 8. Capstone */}
        <section className="border-b border-[var(--border)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 space-y-6">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">06 · Capstone</p>
              <h2 className="font-display text-3xl">Build a complete Student Management System.</h2>
              <p className="text-[var(--muted)]">
                Ten milestones, each unlocked by the module that teaches the skill it needs. Instructors review every
                milestone against a measurable rubric.
              </p>
            </div>
            <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
              {CAPSTONE_MILESTONES.map((m, index) => (
                <li key={m.key} className="card p-3">
                  <span className="font-mono text-xs text-[var(--muted)]">{String(index + 1).padStart(2, "0")}</span>
                  <p className="font-medium text-sm mt-1">{m.title}</p>
                </li>
              ))}
            </ol>
            <div className="card p-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wider text-[var(--muted)]">
                    <th className="py-2 pr-4">Rubric criterion</th>
                    <th className="py-2 pr-4">Weight</th>
                    <th className="py-2">What excellent looks like</th>
                  </tr>
                </thead>
                <tbody>
                  {CAPSTONE_RUBRIC.map((row) => (
                    <tr key={row.criterion} className="border-t border-[var(--border)]">
                      <td className="py-2 pr-4 font-medium">{row.criterion}</td>
                      <td className="py-2 pr-4 font-mono">{row.weight}%</td>
                      <td className="py-2 text-[var(--muted)]">{row.excellent}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* 9. Progress and certification */}
        <section className="border-b border-[var(--border)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 grid gap-8 lg:grid-cols-2">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">07 · Progress and certification</p>
              <h2 className="font-display text-3xl">A record you can stand behind.</h2>
              <p className="text-[var(--muted)]">
                A lesson is only complete when its assessment is passed, and mastered when every check and exercise is
                correct. The certificate is issued when all module assessments are passed and all ten capstone
                milestones are approved, and it carries a verification code.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { title: "Five progress states", body: "Not started, in progress, completed, needs improvement, mastered." },
                { title: "Every attempt stored", body: "Assessment scores and code submissions are kept in your record." },
                { title: "Verified certificate", body: "A public page confirms the holder, date and verification code." },
                { title: "Honest rewards", body: "XP, coins and badges come from passing work, never from clicking." },
              ].map((item) => (
                <div key={item.title} className="card p-4">
                  <h3 className="font-semibold flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[var(--accent)]" />
                    {item.title}
                  </h3>
                  <p className="text-sm text-[var(--muted)] mt-1">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 10. CTA */}
        <section>
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center space-y-5">
            <h2 className="font-display text-3xl sm:text-4xl">Start with one lesson.</h2>
            <p className="text-[var(--muted)] max-w-xl mx-auto">
              Create a free account and begin in JavaScript Forest, or step straight into the Runtime Academy and meet
              your first mentor.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link href={user ? "/academy" : "/register"} className="btn btn-primary btn-lg">
                {user ? "Go to your dashboard" : "Start learning"}
              </Link>
              <Link href="/game" className="btn btn-secondary btn-lg">
                Explore the game
              </Link>
            </div>
            <p className="text-xs text-[var(--muted)] flex items-center justify-center gap-1">
              <Lock className="w-3.5 h-3.5" />
              Progress unlocks in order. No shortcuts, no fake streaks.
            </p>
          </div>
        </section>
      </main>
    </>
  );
}
