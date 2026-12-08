"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/client";
import { CAPSTONE_MILESTONES } from "@/content";
import { formatDateTime } from "@/lib/format";

interface Pending {
  id: number;
  key: string;
  status: string;
  repoUrl: string;
  notes: string;
  submittedAt: string | null;
  student: string;
  studentId: number;
}

export function CapstoneReviews() {
  const [pending, setPending] = useState<Pending[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Record<number, string>>({});
  const [busyId, setBusyId] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ pending: Pending[] }>("/api/capstone")
      .then((data) => setPending(data.pending))
      .catch((e) => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, []);

  async function review(item: Pending, status: "approved" | "needs_work") {
    setBusyId(item.id);
    setError(null);
    try {
      const data = await apiFetch<{ certificate: string | null }>("/api/capstone", {
        method: "PUT",
        body: JSON.stringify({
          action: "review",
          studentId: item.studentId,
          key: item.key,
          status,
          feedback: feedback[item.id] || (status === "approved" ? "Approved." : "Please revise and resubmit."),
        }),
      });
      setPending((prev) => prev.filter((p) => p.id !== item.id));
      setNotice(data.certificate ? `Certificate issued: ${data.certificate}` : "Review saved.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <p className="text-sm text-[var(--muted)]">Loading capstone submissions…</p>;
  return (
    <div className="space-y-3">
      {notice && <p className="text-sm text-[var(--accent)]">{notice}</p>}
      {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
      {pending.length === 0 && <p className="text-sm text-[var(--muted)]">No capstone milestones are waiting for review.</p>}
      {pending.map((item) => (
        <div key={item.id} className="card p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-medium">
              {item.student} · {CAPSTONE_MILESTONES.find((m) => m.key === item.key)?.title ?? item.key}
            </p>
            <span className="badge">{item.status.replace("_", " ")}</span>
          </div>
          <p className="text-sm">
            <Link href={item.repoUrl} target="_blank" rel="noreferrer" className="underline break-all">
              {item.repoUrl}
            </Link>
          </p>
          <p className="text-sm text-[var(--muted)]">{item.notes}</p>
          <p className="text-xs text-[var(--muted)]">Submitted {formatDateTime(item.submittedAt)}</p>
          <input
            className="input"
            placeholder="Feedback for the student"
            value={feedback[item.id] ?? ""}
            onChange={(e) => setFeedback((prev) => ({ ...prev, [item.id]: e.target.value }))}
          />
          <div className="flex gap-2">
            <button type="button" className="btn btn-primary btn-sm" onClick={() => review(item, "approved")} disabled={busyId === item.id}>
              Approve
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => review(item, "needs_work")} disabled={busyId === item.id}>
              Needs work
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
