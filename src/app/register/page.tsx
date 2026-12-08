import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const user = await getSessionUser();
  if (user) redirect("/academy");
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-12 gap-6">
      <Link href="/" className="font-display text-xl">
        Come &amp; Master Node.js
      </Link>
      <Suspense fallback={<div className="card p-6 w-full max-w-md">Loading…</div>}>
        <AuthForm mode="register" />
      </Suspense>
    </main>
  );
}
