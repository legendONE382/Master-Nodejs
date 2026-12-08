"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import { javascript } from "@codemirror/lang-javascript";
import { sql as sqlLanguage } from "@codemirror/lang-sql";

const CodeMirror = dynamic(() => import("@uiw/react-codemirror"), {
  ssr: false,
  loading: () => (
    <div className="code-surface p-4 font-mono text-sm text-white/50 min-h-[160px]">Loading editor…</div>
  ),
});

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language?: "javascript" | "sql";
  height?: number;
  fontSize?: number;
  readOnly?: boolean;
  ariaLabel?: string;
}

export function CodeEditor({
  value,
  onChange,
  language = "javascript",
  height = 260,
  fontSize = 14,
  readOnly = false,
  ariaLabel = "Code editor",
}: CodeEditorProps) {
  const extensions = useMemo(
    () => (language === "sql" ? [sqlLanguage()] : [javascript()]),
    [language]
  );
  return (
    <div className="rounded-[var(--radius)] overflow-hidden border border-white/10" aria-label={ariaLabel}>
      <CodeMirror
        value={value}
        height={`${height}px`}
        theme="dark"
        extensions={extensions}
        editable={!readOnly}
        onChange={onChange}
        basicSetup={{
          lineNumbers: true,
          foldGutter: false,
          highlightActiveLine: !readOnly,
          autocompletion: true,
          bracketMatching: true,
          closeBrackets: true,
        }}
        style={{ fontSize: `${fontSize}px`, fontFamily: "var(--font-mono)" }}
      />
    </div>
  );
}
