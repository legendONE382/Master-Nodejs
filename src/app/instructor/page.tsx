import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Presentation, Users } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { CreateClassForm } from "@/components/instructor/CreateClassForm";
import { CapstoneReviews } from "@/components/instructor/CapstoneReviews";
import { getSessionUser } from "@/lib/auth";
import { getCurriculumForUser, getInstructorOverview } from "@/lib/queries";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function InstructorPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/instructor");
  if (user.role === "student") redirect("/academy");
  const overview = await getInstructorOverview(user.id);
  const curriculum = await getCurriculumForUser(user.id, user.role);

  return (
    <>
      <SiteHeader user={{ name: user.name, role: user.role }} />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-10">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">Teaching</p>
          <h1 className="font-display text-3xl sm:text-4xl">Instructor dashboard</h1>
          <p className="text-[var(--muted)]">
            Create classes, assign work, review submissions and teach any lesson in presentation mode.
          </p>
        </header>

        <section className="grid gap-6 lg:grid-cols-[1.3fr_1fr] items-start">
          <div className="space-y-4">
            <h2 className="font-display text-2xl">Your classes</h2>
            {overview.classes.length === 0 ? (
              <p className="card p-5 text-sm text-[var(--muted)]">You have not created a class yet.</p>
            ) : (
              <ul className="space-y-3">
                {overview.classes.map((classroom) => {
                  const members = overview.members.filter((m) => m.classroomId === classroom.id);
                  const classAssignments = overview.assignments.filter((a) => a.classroomId === classroom.id);
                  const submissions = overview.submissions.filter((s) =>
                    classAssignments.some((a) => a.id === s.assignmentId)
                  );
                  const awaiting = submissions.filter((s) => s.status === "submitted").length;
                  return (
                    <li key={classroom.id} className="card p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="font-display text-xl">{classroom.name}</h3>
                          <p className="text-sm text-[var(--muted)]">{classroom.description || "No description"}</p>
                        </div>
                        <span className="badge font-mono">Join code {classroom.code}</span>
                      </div>
                      <dl className="grid grid-cols-3 gap-3 mt-4 text-sm">
                        <div>
                          <dt className="text-[var(--muted)] flex items-center gap-1">
                            <Users className="w-3.5 h-3.5" /> Students
                          </dt>
                          <dd className="font-semibold text-lg">{members.length}</dd>
                        </div>
                        <div>
                          <dt className="text-[var(--muted)]">Assignments</dt>
                          <dd className="font-semibold text-lg">{classAssignments.length}</dd>
                        </div>
                        <div>
                          <dt className="text-[var(--muted)]">Awaiting review</dt>
                          <dd className="font-semibold text-lg">{awaiting}</dd>
                        </div>
                      </dl>
                      <div className="flex flex-wrap items-center gap-3 mt-4">
                        <Link href={`/instructor/classrooms/${classroom.id}`} className="btn btn-primary btn-sm">
                          Open class
                          <ArrowRight className="w-4 h-4" />
                        </Link>
                        <span className="text-xs text-[var(--muted)]">Created {formatDate(classroom.createdAt)}</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <CreateClassForm />
        </section>

        <section className="card p-5 space-y-3">
          <h2 className="font-display text-xl">Capstone reviews</h2>
          <CapstoneReviews />
        </section>

        <section className="space-y-4">
          <h2 className="font-display text-2xl">Teach a lesson</h2>
          <p className="text-sm text-[var(--muted)]">
            Presentation mode opens any lesson full screen with large type, step-by-step code reveals and your private
            notes.
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {curriculum.modules.map((module) => (
              <div key={module.id} className="card p-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">Module {module.order}</p>
                <h3 className="font-display text-lg">{module.title}</h3>
                <ul className="space-y-1">
                  {module.lessons.slice(0, 4).map((lesson) => (
                    <li key={lesson.id}>
                      <Link
                        href={`/academy/present/${lesson.slug}`}
                        className="text-sm hover:underline inline-flex items-center gap-1.5"
                      >
                        <Presentation className="w-3.5 h-3.5 text-[var(--muted)]" />
                        {lesson.title}
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link href={`/academy/modules/${module.slug}`} className="text-sm underline">
                  All {module.lessons.length} lessons
                </Link>
              </div>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
