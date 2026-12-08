"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/client";

export function CreateClassForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const data = await apiFetch<{ classroom: { id: number } }>("/api/classrooms", {
        method: "POST",
        body: JSON.stringify({ name, description }),
      });
      setName("");
      setDescription("");
      router.push(`/instructor/classrooms/${data.classroom.id}`);
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="card p-5 space-y-3">
      <h2 className="font-display text-xl">Create a class</h2>
      <div>
        <label className="label" htmlFor="class-name">
          Class name
        </label>
        <input id="class-name" className="input" value={name} onChange={(e) => setName(e.target.value)} required minLength={3} maxLength={80} />
      </div>
      <div>
        <label className="label" htmlFor="class-description">
          Description (optional)
        </label>
        <input id="class-description" className="input" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={400} />
      </div>
      {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
      <button type="submit" className="btn btn-primary" disabled={busy}>
        {busy ? "Creating…" : "Create class"}
      </button>
    </form>
  );
}
