import { executeJavaScript, runSqlInSandbox } from "./execution";
import type { ExerciseSpecShape } from "@/db/schema";

export interface ExerciseRun {
  passed: boolean;
  kind: "js" | "node" | "sql";
  js?: Awaited<ReturnType<typeof executeJavaScript>>;
  sql?: Awaited<ReturnType<typeof runSqlInSandbox>>;
}

export async function runExercise(
  exercise: {
    kind: "js" | "node" | "sql";
    solutionCode: string;
    tests: ExerciseSpecShape["tests"];
    expectedRows?: unknown[][] | null;
  },
  code: string
): Promise<ExerciseRun> {
  if (exercise.kind === "sql") {
    const sql = await runSqlInSandbox({
      sql: code,
      referenceSql: exercise.solutionCode,
      expectedRows: exercise.expectedRows ?? undefined,
    });
    return { passed: sql.ok && sql.passed, kind: "sql", sql };
  }
  const js = await executeJavaScript({ code, tests: exercise.tests });
  const passed = js.ok && js.tests.length > 0 && js.tests.every((t) => t.passed);
  return { passed, kind: exercise.kind, js };
}
