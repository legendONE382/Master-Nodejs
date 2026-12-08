import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getSessionUser } from "@/lib/auth";
import { DEMO_PASSWORD } from "@/lib/seed";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) redirect("/academy");
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-12 gap-6">
      <Link href="/" className="font-display text-xl">
        Come &amp; Master Node.js
      </Link>
      <Suspense fallback={<div className="card p-6 w-full max-w-md">Loading…</div>}>
        <AuthForm mode="login" />
      </Suspense>
      <section className="card-flat p-4 w-full max-w-md text-sm">
        <h2 className="font-semibold mb-2">Demo accounts</h2>
        <p className="text-[var(--muted)] mb-2">
          These accounts include a small sample learning history so the dashboards can be explored straight away.
          Password for all three: <code className="font-mono">{DEMO_PASSWORD}</code>
        </p>
        <ul className="space-y-1 font-mono text-xs">
          <li>student@runtime.academy</li>
          <li>instructor@runtime.academy</li>
          <li>admin@runtime.academy</li>
        </ul>
      </section>
    </main>
  );
}
