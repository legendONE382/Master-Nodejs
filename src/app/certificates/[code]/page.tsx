import Link from "next/link";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import * as s from "@/db/schema";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function CertificatePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const [certificate] = await db
    .select({
      code: s.certificates.code,
      title: s.certificates.title,
      issuedAt: s.certificates.issuedAt,
      name: s.users.name,
    })
    .from(s.certificates)
    .innerJoin(s.users, eq(s.users.id, s.certificates.userId))
    .where(eq(s.certificates.code, code.toUpperCase()))
    .limit(1);

  if (!certificate) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4">
        <div className="card p-8 max-w-md text-center space-y-3">
          <h1 className="font-display text-2xl">Certificate not found</h1>
          <p className="text-sm text-[var(--muted)]">No certificate matches the code {code}.</p>
          <Link href="/" className="btn btn-secondary">
            Back to the platform
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-12">
      <article className="card p-8 sm:p-12 max-w-2xl w-full text-center space-y-6 border-2">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--muted)]">Certificate of completion</p>
        <h1 className="font-display text-3xl sm:text-4xl">{certificate.name}</h1>
        <p className="text-[var(--muted)]">has completed the course</p>
        <p className="font-display text-2xl">{certificate.title}</p>
        <p className="text-sm text-[var(--muted)]">
          Awarded for passing every module assessment and all ten capstone milestones.
        </p>
        <div className="flex flex-wrap justify-center gap-6 text-sm pt-4 border-t border-[var(--border)]">
          <div>
            <p className="text-[var(--muted)]">Issued</p>
            <p className="font-medium">{formatDate(certificate.issuedAt)}</p>
          </div>
          <div>
            <p className="text-[var(--muted)]">Verification code</p>
            <p className="font-mono font-medium">{certificate.code}</p>
          </div>
        </div>
      </article>
    </main>
  );
}
