import { tokenize } from "@/lib/highlight";
import type { CodeLanguage } from "@/lib/types";

interface CodeBlockProps {
  code: string;
  language?: CodeLanguage;
  /** Larger type for classroom presentation. */
  size?: "sm" | "md" | "lg";
  /** Limit how many lines are visible until expanded (presentation). */
  revealLines?: number;
  showLineNumbers?: boolean;
  className?: string;
}

export function CodeBlock({
  code,
  language = "javascript",
  size = "md",
  showLineNumbers = true,
  className = "",
}: CodeBlockProps) {
  const lines = code.replace(/\n$/, "").split("\n");
  const fontSize = size === "lg" ? "text-lg md:text-xl" : size === "sm" ? "text-xs" : "text-sm";
  return (
    <div className={`code-surface overflow-x-auto scroll-thin ${className}`}>
      <pre className={`font-mono ${fontSize} leading-relaxed p-4 min-w-full`}>
        <code>
          {lines.map((line, index) => (
            <span key={index} className="block">
              {showLineNumbers && (
                <span className="select-none inline-block w-8 pr-3 text-right text-white/30">
                  {index + 1}
                </span>
              )}
              {tokenize(line, language).map((token, i) => (
                <span key={i} className={`tok-${token.type}`}>
                  {token.value}
                </span>
              ))}
              {line === "" ? " " : ""}
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}
