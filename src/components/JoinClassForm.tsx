"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/client";

export function JoinClassForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const data = await apiFetch<{ classroom: { name: string }; alreadyJoined?: boolean }>("/api/classrooms/join", {
        method: "POST",
        body: JSON.stringify({ code }),
      });
      setMessage({
        text: data.alreadyJoined ? `You are already in ${data.classroom.name}.` : `Joined ${data.classroom.name}.`,
        ok: true,
      });
      setCode("");
      router.refresh();
    } catch (error) {
      setMessage({ text: (error as Error).message, ok: false });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex gap-2">
      <label className="sr-only" htmlFor="join-code">
        Class join code
      </label>
      <input
        id="join-code"
        className="input font-mono uppercase"
        placeholder="Join code"
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())}
        maxLength={12}
        required
      />
      <button type="submit" className="btn btn-secondary" disabled={busy}>
        {busy ? "Joining…" : "Join"}
      </button>
      {message && (
        <p className={`text-sm self-center ${message.ok ? "text-[var(--accent)]" : "text-[var(--danger)]"}`}>
          {message.text}
        </p>
      )}
    </form>
  );
}
