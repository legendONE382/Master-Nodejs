import Link from "next/link";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import * as s from "@/db/schema";
import { SiteHeader } from "@/components/SiteHeader";
import { ProfileForm } from "@/components/ProfileForm";
import { getSessionUser } from "@/lib/auth";
import { ensureGameProfile } from "@/lib/progress";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/profile");
  const profile = await ensureGameProfile(user.id, user.avatar);
  const certificates = await db.select().from(s.certificates).where(eq(s.certificates.userId, user.id));

  return (
    <>
      <SiteHeader user={{ name: user.name, role: user.role }} />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">Account</p>
          <h1 className="font-display text-3xl sm:text-4xl">Profile and preferences</h1>
        </header>
        <ProfileForm
          name={user.name}
          email={user.email}
          avatar={profile.avatar}
          settings={user.settings}
          titles={profile.inventory}
          equippedTitle={profile.equippedTitle}
        />
        <section className="card p-5 space-y-3">
          <h2 className="font-display text-xl">Certificates</h2>
          {certificates.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">
              No certificate yet. Pass every module assessment and have all ten capstone milestones approved to earn
              one.{" "}
              <Link href="/academy/capstone" className="underline">
                Open the capstone
              </Link>
              .
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {certificates.map((certificate) => (
                <li key={certificate.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-medium">{certificate.title}</p>
                    <p className="text-xs text-[var(--muted)]">Issued {formatDate(certificate.issuedAt)}</p>
                  </div>
                  <Link href={`/certificates/${certificate.code}`} className="font-mono text-sm underline">
                    {certificate.code}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}
