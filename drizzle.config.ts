import "dotenv/config";
import { defineConfig } from "drizzle-kit";

const databaseUrl = process.env.DATABASE_URL ?? process.env.DATABASE_URL_POOLED;

if (!databaseUrl) {
  throw new Error("Set DATABASE_URL or DATABASE_URL_POOLED before running Drizzle commands.");
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: databaseUrl },
});
