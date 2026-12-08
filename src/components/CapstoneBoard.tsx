"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/client";
import { formatDate } from "@/lib/format";

interface Milestone {
  key: string;
  title: string;
  moduleSlug: string;
  requirements: string[];
  status: "locked" | "open" | "submitted" | "approved" | "needs_work";
  repoUrl: string;
  notes: string;
  feedback: string;
  submittedAt: string | null;
}

export function CapstoneBoard({ milestones }: { milestones: Milestone[] }) {
  const router = useRouter();
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [repoUrl, setRepoUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState<{ key: string; text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(key: string) {
    setBusy(true);
    setMessage(null);
    try {
      await apiFetch("/api/capstone", { method: "PUT", body: JSON.stringify({ action: "submit", key, repoUrl, notes }) });
      setMessage({ key, text: "Submitted for review.", ok: true });
      setOpenKey(null);
      setRepoUrl("");
      setNotes("");
      router.refresh();
    } catch (error) {
      setMessage({ key, text: (error as Error).message, ok: false });
    } finally {
      setBusy(false);
    }
  }

  return (
    <ol className="space-y-3">
      {milestones.map((milestone, index) => (
        <li key={milestone.key} className="card p-5 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                Milestone {index + 1}
              </p>
              <h3 className="font-display text-xl">{milestone.title}</h3>
            </div>
            <span
              className={`badge ${
                milestone.status === "approved"
                  ? "badge-accent"
                  : milestone.status === "needs_work"
                    ? "badge-danger"
                    : milestone.status === "submitted"
                      ? "badge-info"
                      : ""
              }`}
            >
              {milestone.status.replace("_", " ")}
            </span>
          </div>
          <ul className="space-y-1 text-sm text-[var(--muted)]">
            {milestone.requirements.map((requirement, i) => (
              <li key={i}>• {requirement}</li>
            ))}
          </ul>
          {milestone.repoUrl && (
            <p className="text-sm">
              Submitted:{" "}
              <a href={milestone.repoUrl} target="_blank" rel="noreferrer" className="underline break-all">
                {milestone.repoUrl}
              </a>
              {milestone.submittedAt && <span className="text-[var(--muted)]"> · {formatDate(milestone.submittedAt)}</span>}
            </p>
          )}
          {milestone.notes && <p className="text-sm text-[var(--muted)]">{milestone.notes}</p>}
          {milestone.feedback && (
            <p className="card-flat p-3 text-sm">
              <span className="font-semibold">Instructor feedback: </span>
              {milestone.feedback}
            </p>
          )}
          {message?.key === milestone.key && (
            <p className={`text-sm ${message.ok ? "text-[var(--accent)]" : "text-[var(--danger)]"}`}>{message.text}</p>
          )}
          {openKey === milestone.key ? (
            <div className="space-y-2 border-t border-[var(--border)] pt-3">
              <label className="label" htmlFor={`repo-${milestone.key}`}>
                Repository or deployment URL
              </label>
              <input id={`repo-${milestone.key}`} className="input" value={repoUrl} onChange={(e) => setRepoUrl(e.target.value)} placeholder="https://github.com/…" />
              <label className="label" htmlFor={`notes-${milestone.key}`}>
                What you built and how to check it
              </label>
              <textarea id={`notes-${milestone.key}`} className="textarea" value={notes} onChange={(e) => setNotes(e.target.value)} />
              <div className="flex gap-2">
                <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => void submit(milestone.key)}>
                  Submit milestone
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpenKey(null)}>
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOpenKey(milestone.key)}>
              {milestone.status === "approved" ? "Resubmit" : "Submit for review"}
            </button>
          )}
        </li>
      ))}
    </ol>
  );
}
