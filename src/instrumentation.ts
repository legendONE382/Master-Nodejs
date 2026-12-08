/**
 * Runs once when the Node.js server starts: applies database migrations and
 * seeds the course content if the content version has changed.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  try {
    const { ensureDatabase } = await import("./lib/migrate");
    await ensureDatabase();
    const { ensureConfiguredAdmin, ensureSeeded } = await import("./lib/seed");
    await ensureSeeded();
    await ensureConfiguredAdmin();
  } catch (error) {
    console.error("[boot] database bootstrap failed", error);
    throw error;
  }
}
