import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { AdminPanel } from "@/components/admin/AdminPanel";
import { getSessionUser } from "@/lib/auth";
import { getAdminOverview } from "@/lib/queries";
import { getConfiguredAdminEmail } from "@/lib/site-settings";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "admin") redirect("/academy");
  const data = await getAdminOverview();

  return (
    <>
      <SiteHeader user={{ name: user.name, role: user.role }} />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">Administration</p>
          <h1 className="font-display text-3xl sm:text-4xl">Platform administration</h1>
          <p className="text-[var(--muted)]">
            Manage the curriculum, users and certificates. Changes to lessons take effect immediately in both academies.
          </p>
        </header>
        <AdminPanel
          stats={data.stats}
          allCoursesUnlocked={data.allCoursesUnlocked}
          configuredAdminEmail={getConfiguredAdminEmail()}
          users={data.users.map((u) => ({ ...u, createdAt: u.createdAt.toISOString() }))}
          modules={data.curriculum.modules.map((m) => ({
            id: m.id,
            slug: m.slug,
            title: m.title,
            description: m.description,
            order: m.order,
            regionName: m.region.name,
            lessons: m.lessons.map((l) => {
              const completion = data.completionByLesson.get(l.id);
              return {
                id: l.id,
                slug: l.slug,
                title: l.title,
                summary: l.summary,
                kind: l.kind,
                order: l.order,
                published: data.detailsById.get(l.id)?.published ?? true,
                instructorNotes: data.detailsById.get(l.id)?.instructorNotes ?? "",
                content: data.detailsById.get(l.id)?.content ?? [],
                completed: Number(completion?.completed ?? 0),
                average: completion?.average ? Number(completion.average) : null,
              };
            }),
          }))}
          certificates={data.certificates.map((c) => ({ ...c, issuedAt: c.issuedAt.toISOString() }))}
        />
      </main>
    </>
  );
}
