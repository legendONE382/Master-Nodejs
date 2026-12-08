import { AlertTriangle, CheckCircle2, Circle, PlayCircle, Sparkles } from "lucide-react";
import type { ProgressStatus } from "@/lib/types";

export const STATUS_TEXT: Record<ProgressStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  completed: "Completed",
  needs_improvement: "Needs improvement",
  mastered: "Mastered",
};

export function StatusBadge({ status }: { status: ProgressStatus }) {
  const tone =
    status === "mastered"
      ? "badge-accent"
      : status === "completed"
        ? "badge-accent"
        : status === "needs_improvement"
          ? "badge-danger"
          : status === "in_progress"
            ? "badge-info"
            : "";
  return <span className={`badge ${tone}`}>{STATUS_TEXT[status]}</span>;
}

export function StatusIcon({ status, className = "w-4 h-4" }: { status: ProgressStatus; className?: string }) {
  switch (status) {
    case "mastered":
      return <Sparkles className={`${className} text-[var(--accent)]`} aria-label="Mastered" />;
    case "completed":
      return <CheckCircle2 className={`${className} text-[var(--accent)]`} aria-label="Completed" />;
    case "needs_improvement":
      return <AlertTriangle className={`${className} text-[var(--danger)]`} aria-label="Needs improvement" />;
    case "in_progress":
      return <PlayCircle className={`${className} text-[var(--info)]`} aria-label="In progress" />;
    default:
      return <Circle className={`${className} text-[var(--muted)]`} aria-label="Not started" />;
  }
}

export function ProgressBar({ value, label }: { value: number; label?: string }) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className="w-full">
      <div
        className="h-2 w-full rounded-full bg-[var(--surface-2)] overflow-hidden border border-[var(--border)]"
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? "Progress"}
      >
        <div className="h-full bg-[var(--accent)]" style={{ width: `${clamped}%` }} />
      </div>
    </div>
  );
}
