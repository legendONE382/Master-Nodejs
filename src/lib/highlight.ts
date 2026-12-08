import type { CodeLanguage } from "./types";

export interface Token {
  type: "keyword" | "string" | "number" | "comment" | "function" | "punct" | "plain" | "flag";
  value: string;
}

const JS_KEYWORDS = new Set([
  "const", "let", "var", "function", "return", "if", "else", "for", "while", "do", "switch", "case",
  "break", "continue", "default", "try", "catch", "finally", "throw", "new", "class", "extends",
  "import", "export", "from", "async", "await", "of", "in", "typeof", "instanceof", "true", "false",
  "null", "undefined", "this", "super", "static", "get", "set", "yield", "void", "delete",
]);

const SQL_KEYWORDS = new Set([
  "select", "from", "where", "insert", "into", "values", "update", "set", "delete", "create", "table",
  "alter", "drop", "add", "primary", "key", "foreign", "references", "constraint", "unique", "not",
  "null", "default", "order", "by", "group", "having", "limit", "offset", "join", "inner", "left",
  "right", "full", "outer", "on", "as", "and", "or", "between", "like", "in", "is", "distinct", "count",
  "sum", "avg", "min", "max", "asc", "desc", "begin", "commit", "rollback", "transaction", "index",
  "returning", "with", "case", "when", "then", "else", "end", "exists", "union", "all", "integer",
  "text", "boolean", "date", "timestamp", "serial", "uuid", "numeric", "varchar", "grant", "revoke",
  "true", "false", "cascade", "if", "column", "constraint",
]);

const JS_PATTERN =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|(\b\d+(?:\.\d+)?(?:e[+-]?\d+)?n?\b|\b0x[0-9a-fA-F]+\b)|([A-Za-z_$][\w$]*)|([{}()[\];,.:?<>=!+\-*/%&|^~]+)/g;

const SQL_PATTERN =
  /(--[^\n]*|\/\*[\s\S]*?\*\/)|('(?:''|[^'])*'|"(?:[^"])*")|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][\w$]*)|([(),.;=<>!+*/-]+)/g;

const BASH_PATTERN = /(#[^\n]*)|("(?:\\.|[^"\\])*"|'[^']*')|(\s-{1,2}[A-Za-z][\w-]*)|(\$\{?[A-Za-z_][\w]*\}?)|(\b\d+\b)|([A-Za-z_][\w-]*)|([|&;()<>]+)/g;

const JSON_PATTERN = /("(?:\\.|[^"\\])*")(\s*:)?|(-?\b\d+(?:\.\d+)?\b)|(\btrue\b|\bfalse\b|\bnull\b)|([{}[\],:])/g;

function pushPlain(tokens: Token[], text: string) {
  if (text) tokens.push({ type: "plain", value: text });
}

export function tokenize(code: string, language: CodeLanguage): Token[] {
  const tokens: Token[] = [];
  if (language === "html") {
    return [{ type: "plain", value: code }];
  }
  const pattern = language === "sql" ? SQL_PATTERN : language === "bash" ? BASH_PATTERN : language === "json" ? JSON_PATTERN : JS_PATTERN;
  const keywords = language === "sql" ? SQL_KEYWORDS : JS_KEYWORDS;
  let lastIndex = 0;
  pattern.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(code)) !== null) {
    pushPlain(tokens, code.slice(lastIndex, match.index));
    lastIndex = match.index + match[0].length;
    const [full, g1, g2, g3, g4, g5] = match;
    if (language === "json") {
      if (g1 !== undefined) {
        tokens.push({ type: g2 ? "function" : "string", value: g1 });
        if (g2) tokens.push({ type: "punct", value: g2 });
      } else if (g3 !== undefined) tokens.push({ type: "number", value: g3 });
      else if (g4 !== undefined) tokens.push({ type: "keyword", value: g4 });
      else if (g5 !== undefined) tokens.push({ type: "punct", value: g5 });
      continue;
    }
    if (g1 !== undefined) tokens.push({ type: "comment", value: full });
    else if (g2 !== undefined) tokens.push({ type: "string", value: full });
    else if (g3 !== undefined) tokens.push({ type: language === "bash" ? "flag" : "number", value: full });
    else if (g4 !== undefined) {
      if (language === "bash") tokens.push({ type: "function", value: full });
      else if (keywords.has(g4.toLowerCase())) tokens.push({ type: "keyword", value: full });
      else if (code[lastIndex] === "(") tokens.push({ type: "function", value: full });
      else tokens.push({ type: "plain", value: full });
    } else if (g5 !== undefined) tokens.push({ type: "punct", value: full });
  }
  pushPlain(tokens, code.slice(lastIndex));
  return tokens;
}
