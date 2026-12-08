import "dotenv/config";
import { ensureDatabase } from "../src/lib/migrate";
import { ensureSeeded } from "../src/lib/seed";
import { pool } from "../src/db";

async function main() {
  await ensureDatabase();
  await ensureSeeded();
  const r = await pool.query("select (select count(*) from lessons) lessons, (select count(*) from exercises) exercises, (select count(*) from assessments) assessments, (select count(*) from quests) quests, (select count(*) from achievements) achievements, (select count(*) from users) users");
  console.log(r.rows[0]);
  await pool.end();
}
main().catch((e) => { console.error(e); process.exit(1); });
