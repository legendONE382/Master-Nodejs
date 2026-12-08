import { Client, types } from "pg";
import { SANDBOX_TABLES } from "./sql-schema.ts";
import { isDeepStrictEqual } from "node:util";

// Make sandbox results predictable: counts arrive as numbers, dates as ISO strings.
types.setTypeParser(20, (value: string) => Number(value));
types.setTypeParser(1700, (value: string) => Number(value));
types.setTypeParser(1082, (value: string) => value);
import type { SqlExecutionRequest, SqlExecutionResult } from "./types.ts";

const SANDBOX_DB = process.env.SANDBOX_DB_NAME || "cmn_sandbox";

export const SANDBOX_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS students (
  id integer PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  city text NOT NULL,
  enrolled_on date NOT NULL
);
CREATE TABLE IF NOT EXISTS courses (
  id integer PRIMARY KEY,
  title text NOT NULL,
  credits integer NOT NULL
);
CREATE TABLE IF NOT EXISTS enrollments (
  id integer PRIMARY KEY,
  student_id integer NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  course_id integer NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  score integer NOT NULL,
  UNIQUE (student_id, course_id)
);
`;

export const SANDBOX_SEED_SQL = `
DELETE FROM enrollments;
DELETE FROM students;
DELETE FROM courses;
INSERT INTO students (id, name, email, city, enrolled_on) VALUES
  (1, 'Amara Okafor', 'amara@example.edu', 'Lagos', '2025-01-10'),
  (2, 'Ben Carter', 'ben@example.edu', 'Leeds', '2025-01-12'),
  (3, 'Chidi Nwosu', 'chidi@example.edu', 'Enugu', '2025-02-02'),
  (4, 'Dana Kim', 'dana@example.edu', 'Busan', '2025-02-14'),
  (5, 'Elena Rossi', 'elena@example.edu', 'Milan', '2025-03-01'),
  (6, 'Farid Hassan', 'farid@example.edu', 'Cairo', '2025-03-19'),
  (7, 'Grace Mensah', 'grace@example.edu', 'Accra', '2025-04-05'),
  (8, 'Hugo Silva', 'hugo@example.edu', 'Porto', '2025-04-21');
INSERT INTO courses (id, title, credits) VALUES
  (1, 'JavaScript Foundations', 3),
  (2, 'Node.js Backend Engineering', 4),
  (3, 'Relational Databases', 3),
  (4, 'API Security', 2);
INSERT INTO enrollments (id, student_id, course_id, score) VALUES
  (1, 1, 1, 88), (2, 1, 2, 79), (3, 2, 1, 64), (4, 2, 3, 71),
  (5, 3, 2, 92), (6, 3, 4, 85), (7, 4, 1, 57), (8, 4, 3, 66),
  (9, 5, 2, 81), (10, 5, 4, 90), (11, 6, 1, 73), (12, 6, 2, 68),
  (13, 7, 3, 95), (14, 7, 4, 87), (15, 8, 1, 59), (16, 8, 2, 77);
`;

function sandboxUrl(): string {
  const url = process.env.SQL_SANDBOX_DATABASE_URL;
  if (!url) {
    throw new Error(
      "SQL_SANDBOX_DATABASE_URL is required. Configure a separate database for SQL exercises; never use the application database."
    );
  }
  return url;
}

let ready: Promise<void> | null = null;

export function ensureSandboxDatabase(): Promise<void> {
  if (!ready) {
    ready = setup().catch((error) => {
      ready = null;
      throw error;
    });
  }
  return ready;
}

async function setup(): Promise<void> {
  const client = new Client({ connectionString: sandboxUrl() });
  try {
    await client.connect();
    await client.query(SANDBOX_SCHEMA_SQL);
    const count = await client.query("SELECT count(*)::int AS n FROM students");
    if (count.rows[0].n === 0) await client.query(SANDBOX_SEED_SQL);
  } finally {
    await client.end().catch(() => undefined);
  }
}

interface PgResult {
  fields?: { name: string }[];
  rows?: unknown[];
}

function toMatrix(rows: Record<string, unknown>[]): unknown[][] {
  return rows.map((row) => Object.values(row));
}

function pgMessage(error: unknown): string {
  const e = error as { message?: string; position?: string; hint?: string };
  let text = e.message || String(error);
  if (e.position) text += ` (at character ${e.position})`;
  return text;
}

export async function runSqlInSandbox(req: SqlExecutionRequest): Promise<SqlExecutionResult> {
  const started = Date.now();
  const sandbox = {
    database: SANDBOX_DB,
    role: "sandbox",
    reset: "transaction-rollback" as const,
  };
  try {
    await ensureSandboxDatabase();
  } catch (error) {
    return {
      ok: false,
      passed: false,
      columns: [],
      rows: [],
      error: `The SQL sandbox database is unavailable: ${pgMessage(error)}`,
      durationMs: Date.now() - started,
      sandbox,
    };
  }

  const timeoutMs = Math.min(5000, Math.max(500, req.timeoutMs ?? 2500));
  let client: Client | undefined;
  try {
    client = new Client({ connectionString: sandboxUrl() });
    await client.connect();
    await client.query("BEGIN");
    await client.query(`SET LOCAL statement_timeout = '${timeoutMs}ms'`);
    await client.query("SET LOCAL search_path = public");
    // Reset the fixture inside the transaction so every run starts from the same data.
    await client.query(SANDBOX_SEED_SQL);

    const student = await client.query(req.sql);
    const results = (Array.isArray(student) ? student : [student]) as PgResult[];
    const last = [...results].reverse().find((r) => r.fields && r.fields.length > 0) ?? results[results.length - 1];
    const columns = last?.fields?.map((f) => f.name) ?? [];
    const rows = toMatrix((last?.rows as Record<string, unknown>[]) ?? []);

    let expectedColumns: string[] | undefined;
    let expectedRows: unknown[][] | undefined;
    if (req.expectedRows) {
      expectedRows = req.expectedRows;
    } else if (req.referenceSql) {
      const reference = await client.query(req.referenceSql);
      const refResults = (Array.isArray(reference) ? reference : [reference]) as PgResult[];
      const refLast = [...refResults].reverse().find((r) => r.fields && r.fields.length > 0) ?? refResults[refResults.length - 1];
      expectedColumns = refLast?.fields?.map((f) => f.name) ?? [];
      expectedRows = toMatrix((refLast?.rows as Record<string, unknown>[]) ?? []);
    }

    await client.query("ROLLBACK");

    const passed =
      expectedRows === undefined ||
      (isDeepStrictEqual(rows, expectedRows) &&
        (!expectedColumns || isDeepStrictEqual(columns, expectedColumns)));
    return {
      ok: true,
      passed,
      columns,
      rows,
      expectedColumns,
      expectedRows,
      error: passed
        ? undefined
        : "Your query ran, but the result does not match the expected result. Compare the columns, the number of rows and the order.",
      durationMs: Date.now() - started,
      sandbox,
    };
  } catch (error) {
    if (client) await client.query("ROLLBACK").catch(() => undefined);
    return {
      ok: false,
      passed: false,
      columns: [],
      rows: [],
      error: pgMessage(error),
      durationMs: Date.now() - started,
      sandbox,
    };
  } finally {
    await client?.end().catch(() => undefined);
  }
}

export async function resetSandboxDatabase(): Promise<void> {
  await ensureSandboxDatabase();
  const client = new Client({ connectionString: sandboxUrl() });
  await client.connect();
  try {
    await client.query(SANDBOX_SEED_SQL);
  } finally {
    await client.end();
  }
}

export { SANDBOX_TABLES };
