import path from "node:path";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import * as schema from "@/db/schema";

let done: Promise<void> | null = null;

/**
 * Applies the generated SQL migrations on first boot. If the schema was
 * already created by `drizzle-kit push`, the migrator is skipped so that the
 * two tools never conflict.
 */
export function ensureDatabase(): Promise<void> {
  if (!done) {
    done = run().catch((error) => {
      done = null;
      throw error;
    });
  }
  return done;
}

async function run(): Promise<void> {
  const connectionString = process.env.DATABASE_URL ?? process.env.DATABASE_URL_POOLED;
  if (!connectionString) {
    throw new Error("DATABASE_URL or DATABASE_URL_POOLED is required to run migrations");
  }

  const migrationPool = new Pool({ connectionString });
  try {
    const result = await migrationPool.query<{
      users_exists: boolean;
      migrations_exist: boolean;
    }>(`
      SELECT
        to_regclass('public.users') IS NOT NULL AS users_exists,
        to_regclass('drizzle.__drizzle_migrations') IS NOT NULL AS migrations_exist
    `);

    if (result.rows[0]?.users_exists && !result.rows[0]?.migrations_exist) {
      console.log("[boot] existing schema detected; skipping initial migrations");
      return;
    }

    await migrate(drizzle(migrationPool, { schema }), {
      migrationsFolder: path.join(process.cwd(), "drizzle"),
    });
    console.log("[boot] database migrations applied");
  } finally {
    await migrationPool.end();
  }
}
