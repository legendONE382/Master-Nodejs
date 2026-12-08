# Come & Master Node.js

An interactive learning platform that takes a learner from their first line of JavaScript to deploying a tested, secure full-stack application with Node.js, Express, PostgreSQL and React.

It contains two experiences that share one curriculum, one assessment engine and one record of progress:

- **Professional Academy** – structured lessons, a code playground, graded assessments, instructor tools and a classroom presentation mode.
- **Game Academy** – a playable 2D world (Phaser) where each region is a module and each mission is a lesson.

## Architecture

| Layer | Technology |
| --- | --- |
| Application | Next.js 16 (App Router), TypeScript, Tailwind CSS 4 |
| Database | PostgreSQL through Drizzle ORM (`src/db/schema.ts`) |
| Authentication | Scrypt password hashing, database-backed sessions, HTTP-only cookies, origin/CSRF checks |
| Lesson engine | Structured content blocks (`src/lib/types.ts`), shared by lessons, presentation mode and game missions |
| Code editor | CodeMirror 6 (`@uiw/react-codemirror`) |
| Code execution | Pluggable providers in `src/lib/execution` (isolated Node process by default, remote runner optional) |
| SQL exercises | A separately configured sandbox database, reset per run inside a transaction |
| Game | Phaser 3 with procedurally generated textures; React overlays for dialogue and missions |
| PWA | `public/manifest.webmanifest` and `public/sw.js` (static assets cache-first, pages network-first) |

### Code execution security

Learner code never runs in the application process. The default `local` provider:

1. writes a per-run wrapper into a temporary directory,
2. starts a **separate Node.js process** with the permission model (`--permission`), granting file access only to that directory,
3. runs it inside a **private network namespace** (`unshare -rn`) when available,
4. passes a clean environment (no `DATABASE_URL`, no secrets),
5. applies memory (`--max-old-space-size`) and wall-clock limits and kills the process group on timeout,
6. applies a module lockdown as defence in depth (network, child processes, workers, `process.kill`, `process.exit`, native addons),
7. deletes the directory afterwards.

`EXECUTION_PROVIDER=remote` forwards submissions to an external container runner (`EXECUTION_API_URL`, `EXECUTION_API_TOKEN`). `EXECUTION_PROVIDER=disabled` refuses execution.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL connection string for the application database |
| `DATABASE_URL_POOLED` | recommended | Neon pooled connection string for application requests; falls back to `DATABASE_URL` |
| `SITE_ADMIN_EMAIL` | yes for production | The only account allowed to have the admin role |
| `SITE_ADMIN_PASSWORD` | yes for production | Bootstrap password for the admin account; use at least 12 characters |
| `SQL_SANDBOX_DATABASE_URL` | for SQL exercises | Connection string for a separate, isolated database used only for SQL exercises |
| `EXECUTION_PROVIDER` | no | `local` (default), `remote` or `disabled` |
| `EXECUTION_API_URL`, `EXECUTION_API_TOKEN` | for `remote` | External isolated runner |
| `SANDBOX_DB_NAME` | no | Display name for the SQL sandbox (defaults to `cmn_sandbox`) |
| `SEED_DEMO_DATA` | no | Seeds sample accounts only when `true` outside production; leave `false` for deployment |

Session cookies are marked `Secure` automatically when the request arrives over HTTPS.

## Neon and Vercel

1. Copy `.env.example` to `.env` for local work and fill in the Neon direct and pooled URLs. Never commit `.env`.
2. In Vercel Project Settings → Environment Variables, set `DATABASE_URL` to the Neon direct URL, `DATABASE_URL_POOLED` to the pooled URL, and `SITE_ADMIN_EMAIL` / `SITE_ADMIN_PASSWORD` for the sole administrator. Keep these values server-only (do not prefix them with `NEXT_PUBLIC_`).
3. Configure `SQL_SANDBOX_DATABASE_URL` with a separate Neon database/branch dedicated to SQL exercises. The application creates the fixture tables there on first use. Do not point it at the application database or reuse its credentials.
4. Deploy. Startup applies migrations using the direct URL, provisions the configured administrator, and uses the pooled URL for normal application queries. All courses start unlocked and can be locked from the admin dashboard. Only the configured admin email can hold the admin role; other admin roles are demoted on startup.

The SQL exercise sandbox is deliberately separate because learner SQL must never run with access to application data. Without `SQL_SANDBOX_DATABASE_URL`, SQL exercise execution reports a configuration error; JavaScript exercises and the rest of the application remain available.

## Database

- Schema: `src/db/schema.ts`; generated SQL migrations: `drizzle/`.
- On server start, `src/instrumentation.ts` applies pending migrations and seeds the course when `CONTENT_VERSION` in `src/content/index.ts` changes.
- Commands: `npx drizzle-kit generate`, `npx drizzle-kit push`, `npx tsx scripts/bootstrap.ts`.

## Tests

```bash
npm test                                       # sandbox, grading and curriculum integrity
npx tsx scripts/verify-exercises.ts           # every reference solution must pass its own tests
```

Demo data is disabled by default and cannot be seeded in production. For local-only previews, set `SEED_DEMO_DATA=true` in a development environment.
