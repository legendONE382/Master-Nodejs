import "dotenv/config";
import { pool } from "../src/db";
import { runExercise } from "../src/lib/exercise-runner";

async function main() {
  const { rows } = await pool.query(
    "select slug, title, kind, solution_code, tests, expected_rows from exercises order by slug"
  );
  let failed = 0;
  for (const row of rows) {
    const result = await runExercise(
      {
        kind: row.kind,
        solutionCode: row.solution_code,
        tests: row.tests,
        expectedRows: row.expected_rows,
      },
      row.solution_code
    );
    if (!result.passed) {
      failed += 1;
      console.log("FAIL", row.slug);
      console.log(JSON.stringify(result.js ?? result.sql, null, 1).slice(0, 1200));
    } else {
      console.log("ok  ", row.slug);
    }
  }
  console.log(`${rows.length - failed}/${rows.length} reference solutions pass`);
  await pool.end();
  if (failed) process.exit(1);
}
main().catch((e) => { console.error(e); process.exit(1); });
