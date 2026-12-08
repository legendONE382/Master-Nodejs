import type { DiagramNodeTone, DiagramSpec } from "@/lib/types";

const TONE_CLASS: Record<DiagramNodeTone, string> = {
  neutral: "border-[var(--border)] bg-[var(--surface)]",
  accent: "border-[var(--accent)] bg-[var(--accent-soft)]",
  warn: "border-[var(--warn)] bg-[var(--warn-soft)]",
  good: "border-[var(--info)] bg-[var(--info-soft)]",
  muted: "border-[var(--border)] bg-[var(--surface-2)]",
  danger: "border-[var(--danger)] bg-[var(--danger-soft)]",
};

function Arrow({ vertical = false }: { vertical?: boolean }) {
  return (
    <div
      aria-hidden
      className={
        vertical
          ? "mx-auto h-6 w-px bg-[var(--border)] relative after:content-[''] after:absolute after:bottom-0 after:left-1/2 after:-translate-x-1/2 after:border-x-4 after:border-t-6 after:border-x-transparent after:border-t-[var(--muted)]"
          : "hidden md:block w-8 h-px bg-[var(--border)] relative after:content-[''] after:absolute after:right-0 after:top-1/2 after:-translate-y-1/2 after:border-y-4 after:border-l-6 after:border-y-transparent after:border-l-[var(--muted)]"
      }
    />
  );
}

export function Diagram({ diagram, large = false }: { diagram: DiagramSpec; large?: boolean }) {
  const { kind, title, nodes, caption } = diagram;
  const box = (node: (typeof nodes)[number], index: number) => (
    <div
      key={index}
      className={`border rounded-[var(--radius)] px-3 py-2.5 ${TONE_CLASS[node.tone ?? "neutral"]} ${
        large ? "min-w-[180px]" : "min-w-[140px]"
      }`}
    >
      <div className={`font-semibold ${large ? "text-lg" : "text-sm"}`}>{node.label}</div>
      {node.note && <div className="text-xs text-[var(--muted)] mt-0.5">{node.note}</div>}
    </div>
  );

  return (
    <figure className="card p-4 md:p-5">
      <figcaption className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-3">
        {title}
      </figcaption>
      {kind === "layers" && (
        <div className="flex flex-col gap-2">
          {nodes.map((node, index) => (
            <div key={index} className="w-full">
              <div className={`border rounded-[var(--radius)] px-3 py-2.5 ${TONE_CLASS[node.tone ?? "neutral"]}`}>
                <div className={`font-semibold ${large ? "text-lg" : "text-sm"}`}>{node.label}</div>
                {node.note && <div className="text-xs text-[var(--muted)] mt-0.5">{node.note}</div>}
              </div>
              {index < nodes.length - 1 && <Arrow vertical />}
            </div>
          ))}
        </div>
      )}
      {kind === "flow" && (
        <div className="flex flex-col md:flex-row md:items-stretch gap-2 md:gap-0">
          {nodes.map((node, index) => (
            <div key={index} className="flex flex-col md:flex-row md:items-center">
              {box(node, index)}
              {index < nodes.length - 1 && <Arrow />}
              {index < nodes.length - 1 && <div className="md:hidden h-3 w-px bg-[var(--border)] mx-auto" />}
            </div>
          ))}
        </div>
      )}
      {kind === "sequence" && (
        <div className="flex flex-col">
          {nodes.map((node, index) => (
            <div key={index}>
              {box(node, index)}
              {index < nodes.length - 1 && <Arrow vertical />}
            </div>
          ))}
        </div>
      )}
      {kind === "cycle" && (
        <div className="grid gap-2 sm:grid-cols-2">
          {nodes.map((node, index) => (
            <div key={index} className="relative">
              {box(node, index)}
              <span className="absolute -top-2 -left-2 w-5 h-5 rounded-full bg-[var(--ink)] text-[var(--bg)] text-[11px] font-semibold flex items-center justify-center">
                {index + 1}
              </span>
            </div>
          ))}
        </div>
      )}
      {kind === "compare" && (
        <div className="grid gap-2 sm:grid-cols-2">
          {nodes.map((node, index) => box(node, index))}
        </div>
      )}
      {caption && <p className="text-xs text-[var(--muted)] mt-3">{caption}</p>}
    </figure>
  );
}
