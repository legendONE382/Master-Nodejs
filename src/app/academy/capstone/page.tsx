import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { CapstoneBoard } from "@/components/CapstoneBoard";
import { CAPSTONE_RUBRIC } from "@/content";
import { getSessionUser } from "@/lib/auth";
import { getCapstoneState } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function CapstonePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/academy/capstone");
  const state = await getCapstoneState(user.id);
  const approved = state.milestones.filter((m) => m.status === "approved").length;

  return (
    <>
      <SiteHeader user={{ name: user.name, role: user.role }} />
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <header className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">Capstone project</p>
          <h1 className="font-display text-3xl sm:text-4xl">Student Management System</h1>
          <p className="text-[var(--muted)]">
            Build one complete application across the course. Each milestone becomes available when you pass the
            assessment of the module that teaches it, and an instructor reviews every submission.
          </p>
          <p className="text-sm">
            {approved} of {state.milestones.length} milestones approved.
            {state.certificate && (
              <>
                {" "}
                Certificate:{" "}
                <Link href={`/certificates/${state.certificate.code}`} className="font-mono underline">
                  {state.certificate.code}
                </Link>
              </>
            )}
          </p>
        </header>

        <CapstoneBoard
          milestones={state.milestones.map((m) => ({
            ...m,
            submittedAt: m.submittedAt ? m.submittedAt.toISOString() : null,
          }))}
        />

        <section className="card p-5 space-y-3">
          <h2 className="font-display text-2xl">Assessment rubric</h2>
          <p className="text-sm text-[var(--muted)]">
            Instructors grade the finished project against these measurable criteria. A certificate is issued once
            every module assessment is passed and all ten milestones are approved.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-[var(--muted)] border-b border-[var(--border)]">
                  <th className="py-2 pr-4">Criterion</th>
                  <th className="py-2 pr-4">Weight</th>
                  <th className="py-2 pr-4">Excellent</th>
                  <th className="py-2">Acceptable</th>
                </tr>
              </thead>
              <tbody>
                {CAPSTONE_RUBRIC.map((row) => (
                  <tr key={row.criterion} className="border-b border-[var(--border)] last:border-0 align-top">
                    <td className="py-2 pr-4 font-medium">{row.criterion}</td>
                    <td className="py-2 pr-4 font-mono">{row.weight}%</td>
                    <td className="py-2 pr-4">{row.excellent}</td>
                    <td className="py-2 text-[var(--muted)]">{row.acceptable}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </>
  );
}
