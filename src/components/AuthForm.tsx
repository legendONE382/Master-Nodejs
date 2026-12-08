"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { apiFetch } from "@/lib/client";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const search = useSearchParams();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"student" | "instructor">("student");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const body = mode === "login" ? { email, password } : { name, email, password, role };
      const data = await apiFetch<{ user: { role: string } }>(`/api/auth/${mode}`, {
        method: "POST",
        body: JSON.stringify(body),
      });
      const next = search.get("next");
      router.push(next || (data.user.role === "instructor" ? "/instructor" : "/academy"));
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="card p-6 space-y-4 w-full max-w-md">
      <h1 className="font-display text-2xl">{mode === "login" ? "Sign in" : "Create your account"}</h1>
      {mode === "register" && (
        <div>
          <label className="label" htmlFor="name">
            Name
          </label>
          <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} autoComplete="name" />
        </div>
      )}
      <div>
        <label className="label" htmlFor="email">
          Email
        </label>
        <input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
      </div>
      <div>
        <label className="label" htmlFor="password">
          Password
        </label>
        <input
          id="password"
          type="password"
          className="input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={mode === "register" ? 8 : 1}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
        />
        {mode === "register" && <p className="text-xs text-[var(--muted)] mt-1">At least 8 characters.</p>}
      </div>
      {mode === "register" && (
        <fieldset>
          <legend className="label">I am joining as</legend>
          <div className="grid grid-cols-2 gap-2">
            {(["student", "instructor"] as const).map((value) => (
              <label
                key={value}
                className={`border rounded-[var(--radius)] p-2.5 text-sm cursor-pointer ${
                  role === value ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--border)]"
                }`}
              >
                <input type="radio" name="role" className="sr-only" checked={role === value} onChange={() => setRole(value)} />
                <span className="font-medium capitalize">{value}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {error && (
        <p role="alert" className="text-sm text-[var(--danger)]">
          {error}
        </p>
      )}
      <button type="submit" className="btn btn-primary w-full" disabled={busy}>
        {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
      </button>
      <p className="text-sm text-[var(--muted)]">
        {mode === "login" ? (
          <>
            New here?{" "}
            <Link href="/register" className="underline">
              Create an account
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link href="/login" className="underline">
              Sign in
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
