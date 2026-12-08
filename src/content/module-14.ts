import { ex, mcq, order, predict, test, tf, topic, type ModuleSpec } from "./author.ts";

export const module14: ModuleSpec = {
  slug: "deployment-and-production",
  title: "Deployment and Production",
  description:
    "Ship and run the application: development versus production, environment variables, production databases, migrations, hosting, domains, CORS, HTTPS, logging, monitoring, health checks, graceful shutdown, crash handling, backups, Git and GitHub, branching, collaboration, CI/CD and Docker.",
  order: 14,
  region: {
    slug: "deployment-mountain",
    name: "Deployment Mountain",
    tagline: "The summit is a running application.",
    theme: { ground: "#6a6f7a", groundAlt: "#5c616b", path: "#e6e9ee", accent: "#ffffff", water: "#2f6f8f", prop: "peaks" },
    mentor: { name: "Guide Summit", role: "Mountain Guide", color: "#5a6a80" },
    world: { x: 0.88, y: 0.84 },
  },
  topics: [
    topic("development-vs-production", "Development vs production", "The differences that matter when real users arrive.", {
      objectives: ["List production differences", "Disable debug features", "Use production data carefully"],
      text: [
        "Development is optimised for speed of change: verbose errors, hot reload, test data, relaxed CORS, a local database. **Production** is optimised for reliability and security: no stack traces to users, structured logs, real secrets, HTTPS, strict CORS, a managed database and a restricted database role.",
        "The same build should run in both, configured entirely by environment variables. Never ship debug routes, test accounts or development credentials, and never point development tools at the production database.",
      ],
      diagram: { kind: "compare", title: "Two environments", nodes: [{ label: "Development", note: "hot reload, verbose errors, local data", tone: "neutral" }, { label: "Production", note: "HTTPS, strict CORS, real secrets, monitoring", tone: "good" }] },
      code: { code: `function appSettings(env) {
  const production = env.NODE_ENV === "production";
  return {
    debug: !production,
    prettyLogs: !production,
    secureCookies: production,
    corsOrigins: production ? ["https://app.example.edu"] : ["http://localhost:5173"],
  };
}
console.log(appSettings({ NODE_ENV: "production" }));`, explanation: ["One function derives all environment-specific settings.", "Production enables secure cookies and strict CORS.", "Development keeps debugging aids."] },
      mistake: { title: "Leaving debug endpoints in production", body: "Routes that dump data or bypass auth are a serious risk. Remove them or gate them behind admin auth." },
      checks: [mcq("What should change between development and production?", ["The code", "Configuration: debug output, CORS, cookies, secrets and data", "The language", "Nothing"], 1, "The build stays the same; configuration changes.", "Configuration only."), tf("Stack traces may be shown to users in production.", false, "They reveal internals. Log them and show a generic message.", "Hide internals.")],
    }),
    topic("production-environment-variables", "Production environment variables", "Configure the application from the platform, not from files.", {
      objectives: ["Set variables in the platform", "Validate at startup", "Separate secrets from config"],
      text: [
        "In production, environment variables are set by the hosting platform (Vercel, Render, Fly.io, Railway, AWS) or a secret manager, not by a `.env` file in the repository. Store secrets (database URL, session secret, API keys) as encrypted secrets, and keep non-secret configuration (port, log level) as plain variables.",
        "Validate every required variable at startup and fail fast with a clear message. Rotate secrets periodically and immediately if they are exposed.",
      ],
      code: { code: `function loadConfig(env) {
  const required = ["DATABASE_URL", "SESSION_SECRET"];
  const missing = required.filter((name) => !env[name]);
  if (missing.length) throw new Error("Missing environment variables: " + missing.join(", "));
  return {
    databaseUrl: env.DATABASE_URL,
    sessionSecret: env.SESSION_SECRET,
    port: Number(env.PORT ?? 8080),
    logLevel: env.LOG_LEVEL ?? "info",
  };
}
try {
  loadConfig({ PORT: "8080" });
} catch (error) {
  console.log(error.message);
}`, explanation: ["Missing required variables throw at startup.", "The error names exactly what is missing.", "Non-secret values have defaults."] },
      mistake: { title: "Discovering a missing variable from a user report", body: "Validate at boot so a misconfigured deployment fails immediately and visibly." },
      checks: [mcq("When should required environment variables be validated?", ["On the first request", "At startup, failing fast", "In the browser", "At build time only"], 1, "Failing at startup makes misconfiguration obvious before users are affected.", "Fail fast."), mcq("Where do production secrets come from?", ["A committed .env file", "The platform's secret store or a secret manager", "The client bundle", "A comment in code"], 1, "Platform secrets are encrypted and not in version control.", "Platform secrets.")],
    }),
    topic("application-preparation", "Application preparation", "Make the application ready to run unattended.", {
      objectives: ["Define a start script", "Handle signals", "Remove development-only code"],
      text: [
        "A production-ready application has a `start` script that runs the built code, listens on the port the platform provides (`PORT`), and does not depend on a file watcher or development server. It logs to standard output, responds to a health check, shuts down gracefully and does not crash on an unhandled error.",
        "Remove or gate development-only code (seed endpoints, debug routes, test accounts), make sure the build step is reproducible (`npm ci && npm run build`), and pin the Node.js version in `engines` and in the platform settings.",
      ],
      code: { language: "json", code: `{
  "scripts": {
    "build": "next build",
    "start": "next start",
    "test": "node --test",
    "db:migrate": "drizzle-kit migrate"
  },
  "engines": { "node": ">=22" }
}`, explanation: ["build and start are the commands the platform runs.", "test runs in CI.", "engines pins the Node.js version."], runnable: false },
      mistake: { title: "Running the development server in production", body: "Development servers are slow, verbose and often insecure. Run the production build." },
      checks: [mcq("Which script does the platform run to start the app?", ["dev", "start", "test", "watch"], 1, "npm start runs the production start script.", "start."), tf("The application should read its port from the environment.", true, "Platforms assign a port through PORT.", "PORT from the environment.")],
    }),
    topic("production-database-configuration", "Production database configuration", "Connect to a managed database securely and efficiently.", {
      objectives: ["Use a managed database", "Require TLS", "Configure pooling for production"],
      text: [
        "Production databases are usually managed (Neon, Supabase, RDS, Cloud SQL): the provider handles backups, patching and replication. Connect over TLS (`?sslmode=require`), with a dedicated application role that has only the privileges it needs, and keep the connection string in the platform's secrets.",
        "Configure the pool for production: a modest `max` (the database limits connections), a connection timeout, and an idle timeout. Many serverless platforms open a new connection per invocation, so a pooler (PgBouncer, or the provider's pooler) is often needed.",
      ],
      code: { code: `const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: true } : false,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});
console.log(typeof pool.query);`, explanation: ["TLS is required in production.", "A small pool protects the database.", "Timeouts prevent requests from hanging."] },
      mistake: { title: "Connecting to the production database from a laptop without TLS", body: "Credentials can be intercepted. Require TLS and restrict access by IP where possible." },
      checks: [mcq("Why use a managed database in production?", ["It is cheaper always", "The provider handles backups, patching and availability", "It removes the need for SQL", "It is faster"], 1, "Managed databases handle operational work and reliability.", "Operational burden."), mcq("What does sslmode=require do?", ["Compresses traffic", "Requires an encrypted TLS connection", "Enables pooling", "Changes the port"], 1, "It requires TLS so credentials and data are encrypted in transit.", "Encrypted connection.")],
    }),
    topic("database-migrations-in-production", "Database migrations in production", "Apply schema changes safely while the application is running.", {
      objectives: ["Run migrations as a deploy step", "Avoid breaking changes", "Plan rollbacks"],
      text: [
        "Run migrations as an explicit step in the deployment pipeline (before or as the new version starts), not automatically on every request. Use the same migration files as in development, applied in order, and make each change safe for the currently running version.",
        "Avoid breaking changes: add a nullable column first, backfill, then make it required; rename a column by adding the new one and writing to both until the old code is gone. For large tables, use `CREATE INDEX CONCURRENTLY` and batched updates to avoid long locks. Always have a rollback or a forward-fix plan.",
      ],
      diagram: { kind: "flow", title: "Safe column change", nodes: [{ label: "Add nullable column", tone: "accent" }, { label: "Deploy code that writes both", tone: "good" }, { label: "Backfill existing rows" }, { label: "Make it required", tone: "warn" }] },
      code: { language: "bash", code: `# In the deployment pipeline, before starting the new version
$ npm ci --omit=dev
$ npm run db:migrate
$ npm run start`, explanation: ["Dependencies are installed from the lock file.", "Migrations run once, in order, as a deploy step.", "The new version starts after the schema is ready."], runnable: false },
      mistake: { title: "Adding a required column with a default to a huge table", body: "On large tables this can lock the table for a long time. Add nullable, backfill in batches, then enforce." },
      checks: [mcq("When should production migrations run?", ["On every request", "As an explicit step in the deployment pipeline", "Manually by each developer", "At build time only"], 1, "A dedicated deploy step runs migrations once, in order.", "Deploy step."), mcq("How do you safely make a column required?", ["Add it with NOT NULL immediately", "Add nullable, backfill, then enforce", "Delete the table", "Rename another column"], 1, "A staged change avoids breaking the running version.", "Add, backfill, enforce.")],
    }),
    topic("backend-hosting", "Backend hosting", "Choose where and how the API runs.", {
      objectives: ["Compare hosting models", "Understand scaling", "Configure processes"],
      text: [
        "Options for hosting a Node.js API: **PaaS** platforms (Render, Railway, Fly.io, Heroku) that build and run your app with little configuration; **containers** on Kubernetes or ECS for control; **serverless functions** (Vercel, AWS Lambda) that scale to zero but have cold starts and short execution limits; and **virtual machines** for full control.",
        "For most applications, a PaaS with a managed database is the right start. Make the app stateless (sessions in a shared store), so it can scale horizontally by running several instances behind a load balancer.",
      ],
      diagram: { kind: "compare", title: "Hosting models", nodes: [{ label: "PaaS", note: "simple, managed", tone: "good" }, { label: "Containers", note: "portable, more work" }, { label: "Serverless", note: "scales to zero, cold starts" }, { label: "VMs", note: "full control, most work", tone: "muted" }] },
      code: { code: `// Why stateless matters: any instance can handle any request
const requirements = [
  "sessions stored in Redis or the database, not in memory",
  "uploads stored in object storage, not on local disk",
  "no in-process caches that must be shared",
  "the health check endpoint returns quickly",
];
console.log(requirements.join("\\n"));`, explanation: ["In-memory sessions break with multiple instances.", "Local disk uploads are lost when an instance is replaced.", "A fast health check keeps the load balancer accurate."] },
      mistake: { title: "Storing sessions in memory on a multi-instance deployment", body: "Users are logged out randomly as requests hit different instances. Use a shared session store." },
      checks: [mcq("What does stateless mean for scaling?", ["The app has no state at all", "Any instance can handle any request, so you can add instances", "The database is removed", "Sessions are disabled"], 1, "A stateless app scales horizontally because instances are interchangeable.", "Interchangeable instances."), mcq("What is a serverless cold start?", ["A crash", "The delay while a new function instance starts", "A database restart", "A deployment"], 1, "Serverless functions may need to start before handling a request, adding latency.", "Startup delay.")],
    }),
    topic("frontend-deployment", "Frontend deployment", "Ship the interface as static files or a server-rendered app.", {
      objectives: ["Deploy static front ends", "Understand SSR and SSG", "Configure caching"],
      text: [
        "A React app built with Vite becomes static files (HTML, JS, CSS) that can be served by any static host or CDN (Vercel, Netlify, Cloudflare Pages, S3 + CloudFront). The browser loads the page and then calls your API. Frameworks such as Next.js can also render on the server (SSR) or at build time (SSG), which improves first load and SEO but needs a Node.js server or an edge runtime.",
        "Give static assets long cache lifetimes with content-hashed filenames, and configure the CDN to serve `index.html` for unknown paths (single-page app routing). Set `VITE_API_URL` or `NEXT_PUBLIC_API_URL` at build time or through the platform's environment.",
      ],
      code: { code: `// The deployment shape of a single-page app
const deployment = {
  build: "vite build",
  output: "dist/ (HTML, JS, CSS with hashed names)",
  cache: "immutable, one year for hashed assets; no-cache for index.html",
  routing: "unknown paths serve index.html",
  api: "the browser calls https://api.example.edu",
};
console.log(Object.entries(deployment).map(([k, v]) => \`\${k}: \${v}\`).join("\\n"));`, explanation: ["Hashed filenames allow long caching.", "index.html must not be cached for long.", "The API is a separate origin or path."] },
      mistake: { title: "Caching index.html for a year", body: "Users keep loading the old HTML, which references deleted asset files. Keep index.html uncached." },
      checks: [mcq("Why do hashed asset filenames allow long caching?", ["They are smaller", "A changed file gets a new name, so cached copies stay valid", "They are encrypted", "Browsers ignore hashes"], 1, "Content hashing means a new version has a new URL.", "Immutable URLs."), mcq("What should a static host return for an unknown path in a single-page app?", ["404", "index.html", "The API response", "Nothing"], 1, "Serving index.html lets the client-side router handle the path.", "Client routing.")],
    }),
    topic("domain-configuration", "Frontend and backend domain configuration", "Connect domains, DNS and routing.", {
      objectives: ["Configure DNS records", "Choose same-origin or separate origins", "Set up redirects"],
      text: [
        "A domain is configured through DNS records: an `A` or `CNAME` record points a hostname at your host, and a `TXT` record proves ownership for certificates. Many teams serve the frontend from `app.example.edu` and the API from `api.example.edu`, or put both behind one domain with `/api` routed to the backend, which avoids CORS entirely.",
        "Same-origin deployments simplify cookies and CORS; separate origins need CORS headers, `SameSite` considerations and a shared parent domain for cookies (`Domain=.example.edu`). Always redirect HTTP to HTTPS and decide on a canonical domain (with or without `www`).",
      ],
      diagram: { kind: "flow", title: "One domain, two services", nodes: [{ label: "app.example.edu", note: "static front end", tone: "accent" }, { label: "example.edu/api", note: "proxied to the API", tone: "good" }, { label: "database", tone: "warn" }] },
      code: { code: `// Two routing options
const options = {
  separate: { frontend: "https://app.example.edu", api: "https://api.example.edu", needsCors: true },
  sameOrigin: { frontend: "https://example.edu", api: "https://example.edu/api", needsCors: false },
};
console.log(options.sameOrigin);`, explanation: ["Separate origins need CORS headers.", "Same-origin routing needs no CORS and simplifies cookies.", "A reverse proxy can route /api to the backend."] },
      mistake: { title: "Mixing http and https on one page", body: "Browsers block mixed content. Serve everything over HTTPS." },
      checks: [mcq("What is the main advantage of serving the API on the same origin?", ["Faster DNS", "No CORS needed and simpler cookies", "Cheaper hosting", "No HTTPS"], 1, "Same-origin requests avoid CORS and cookie complications.", "No CORS."), mcq("Which DNS record points a hostname at another hostname?", ["MX", "CNAME", "TXT", "NS"], 1, "A CNAME aliases one hostname to another.", "CNAME.")],
    }),
    topic("production-cors", "Production CORS", "Allow exactly the origins that need access.", {
      objectives: ["Configure an origin allow-list", "Handle preflight", "Avoid wildcard with credentials"],
      text: [
        "In production, list the exact origins allowed to call your API (`https://app.example.edu`) and echo the matching origin in `Access-Control-Allow-Origin` with `Vary: Origin`. Allow only the methods and headers you use, and answer preflight requests quickly.",
        "Do not use `*` together with `credentials: include`: browsers reject it. Do not reflect arbitrary origins. And remember that CORS does not protect the API from non-browser clients, so authentication is still required.",
      ],
      code: { code: `const ALLOWED = new Set(["https://app.example.edu", "https://admin.example.edu"]);

function cors(origin) {
  if (!origin || !ALLOWED.has(origin)) return { vary: "Origin" };
  return {
    vary: "Origin",
    "access-control-allow-origin": origin,
    "access-control-allow-credentials": "true",
    "access-control-allow-methods": "GET,POST,PATCH,DELETE",
    "access-control-allow-headers": "content-type",
  };
}
console.log(cors("https://app.example.edu")["access-control-allow-origin"]);
console.log(cors("https://evil.example"));`, explanation: ["Only allow-listed origins get the header.", "Vary: Origin keeps caches correct.", "Credentials are allowed only for known origins."] },
      mistake: { title: "Allowing every origin with credentials", body: "Any site could make authenticated requests. Use an explicit allow-list." },
      checks: [mcq("Can you use Access-Control-Allow-Origin: * with credentials?", ["Yes", "No, browsers reject it", "Only in development", "Only for GET"], 1, "Credentialed requests require a specific origin, not the wildcard.", "Wildcard plus credentials is invalid."), tf("CORS replaces authentication.", false, "CORS is a browser policy; any client can call the API, so authentication is still needed.", "Browsers only.")],
    }),
    topic("https-and-ssl", "HTTPS and SSL", "Encrypt traffic and prove the server's identity.", {
      objectives: ["Explain TLS", "Use automated certificates", "Redirect HTTP to HTTPS"],
      text: [
        "**HTTPS** is HTTP over **TLS**. TLS encrypts traffic so it cannot be read or modified in transit, and certificates prove that the server really controls the domain. Certificates are issued by certificate authorities; services such as Let's Encrypt issue them free and automate renewal, and most hosting platforms do this for you.",
        "Redirect all HTTP requests to HTTPS, enable HSTS (`Strict-Transport-Security`) so browsers remember to use HTTPS, and use secure cookies. Never disable certificate verification to 'make it work'.",
      ],
      diagram: { kind: "sequence", title: "TLS handshake", nodes: [{ label: "Browser", note: "hello, supported ciphers", tone: "accent" }, { label: "Server", note: "certificate + key exchange", tone: "good" }, { label: "Both", note: "encrypted session keys established" }] },
      code: { code: `// The headers that enforce HTTPS
const headers = {
  "strict-transport-security": "max-age=31536000; includeSubDomains; preload",
  "content-security-policy": "upgrade-insecure-requests",
};
console.log(Object.entries(headers).map(([k, v]) => \`\${k}: \${v}\`).join("\\n"));`, explanation: ["HSTS tells browsers to use HTTPS for a year.", "includeSubDomains covers subdomains.", "CSP upgrade-insecure-requests fixes mixed content."] },
      mistake: { title: "Disabling certificate verification", body: "It removes the protection TLS provides and invites interception. Fix the certificate instead." },
      checks: [mcq("What does TLS provide?", ["Compression", "Encryption and server identity", "Caching", "Rate limiting"], 1, "TLS encrypts traffic and proves the server's identity through certificates.", "Encryption and identity."), mcq("What does HSTS do?", ["Blocks requests", "Tells browsers to always use HTTPS for the domain", "Adds a password", "Enables CORS"], 1, "Strict-Transport-Security makes browsers remember to use HTTPS.", "Force HTTPS.")],
    }),
    topic("logging-in-production", "Logging in production", "Collect logs where you can search and alert on them.", {
      objectives: ["Write structured logs to stdout", "Include request ids", "Avoid logging secrets"],
      text: [
        "In production, write structured logs (JSON) to standard output; the platform collects, indexes and retains them. Include a request id in every log line so a single request can be traced across services, and log at `info` for normal events, `warn` for unusual ones and `error` for failures.",
        "Do not log secrets, tokens, passwords or unnecessary personal data. Set retention policies, and alert on patterns such as a spike in 5xx responses or repeated failed logins.",
      ],
      code: { code: `function logRequest(req, res, ms) {
  console.log(JSON.stringify({
    time: new Date().toISOString(),
    level: res.statusCode >= 500 ? "error" : "info",
    message: "request",
    requestId: req.id,
    method: req.method,
    path: req.path,
    status: res.statusCode,
    ms,
  }));
}
logRequest({ id: "abc", method: "GET", path: "/api/students" }, { statusCode: 200 }, 12);`, explanation: ["One JSON object per request.", "The level reflects the outcome.", "The request id links related log lines."] },
      mistake: { title: "Writing logs only to files on the server", body: "Files disappear when an instance is replaced. Write to stdout and let the platform collect them.", },
      checks: [mcq("Where should a containerised app write logs?", ["A local file", "Standard output", "A database table", "The browser"], 1, "Platforms collect stdout; local files are lost with the instance.", "stdout."), mcq("Why include a request id?", ["For caching", "To trace one request across log lines and services", "For CORS", "To validate input"], 1, "A request id correlates all log entries for a single request.", "Correlation.")],
    }),
    topic("monitoring", "Monitoring", "Know when the application is unhealthy, before users tell you.", {
      objectives: ["Collect metrics", "Set up alerts", "Track errors and latency"],
      text: [
        "**Monitoring** collects data about the running system: error rates, latency percentiles, request volume, CPU and memory, database connections and queue lengths. **Alerting** notifies you when a threshold is crossed, such as a sustained error rate or a failing health check.",
        "Track the four golden signals: latency, traffic, errors and saturation. Add error tracking (Sentry, Rollbar) for exceptions with stack traces and release versions, and synthetic checks that exercise the main flows from outside.",
      ],
      diagram: { kind: "layers", title: "What to watch", nodes: [{ label: "Errors", note: "rate and types", tone: "warn" }, { label: "Latency", note: "p50, p95, p99" }, { label: "Traffic", note: "requests per second" }, { label: "Saturation", note: "CPU, memory, connections", tone: "muted" }] },
      code: { code: `// A simple metrics collector
const metrics = { requests: 0, errors: 0, durations: [] };

function record(status, ms) {
  metrics.requests += 1;
  if (status >= 500) metrics.errors += 1;
  metrics.durations.push(ms);
}

function summary() {
  const sorted = [...metrics.durations].sort((a, b) => a - b);
  const p95 = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
  return { requests: metrics.requests, errorRate: metrics.requests ? metrics.errors / metrics.requests : 0, p95 };
}
record(200, 12); record(500, 80);
console.log(summary());`, explanation: ["Each request is counted with its status and duration.", "The error rate and p95 latency are the key numbers.", "Real systems export these to a metrics service."] },
      mistake: { title: "Alerting on everything", body: "Too many alerts cause alert fatigue and real problems get ignored. Alert on symptoms that affect users." },
      checks: [mcq("What are the four golden signals?", ["CPU, RAM, disk, network", "Latency, traffic, errors, saturation", "Logs, traces, metrics, alerts", "Users, sessions, requests, errors"], 1, "Latency, traffic, errors and saturation are the golden signals of monitoring.", "Golden signals."), mcq("Why track p95 latency rather than the average?", ["It is simpler", "It shows what the slowest 5% of requests experience", "It is lower", "For billing"], 1, "Percentiles reveal tail latency that averages hide.", "Tail latency.")],
    }),
    topic("health-checks", "Health checks", "Let the platform know whether the application can serve traffic.", {
      objectives: ["Implement a health endpoint", "Distinguish liveness and readiness", "Avoid expensive checks"],
      text: [
        "A **health check** endpoint (`/health` or `/api/health`) tells the load balancer and the platform whether the instance is working. A **liveness** check answers 'is the process alive?' and a **readiness** check answers 'can it serve requests now?' (database reachable, migrations applied). The platform restarts instances that fail liveness and removes them from the load balancer when they fail readiness.",
        "Keep the check fast and cheap: return 200 with a small JSON body, and optionally include dependency status. Do not run expensive queries in the health check, or the check itself can cause outages.",
      ],
      code: { code: `async function health(pool) {
  try {
    await pool.query("SELECT 1");
    return { status: 200, body: { ok: true, database: "up" } };
  } catch {
    return { status: 503, body: { ok: false, database: "down" } };
  }
}
console.log(typeof health);`, explanation: ["The check verifies the database with a trivial query.", "Success returns 200; failure returns 503.", "The body is small and machine-readable."] },
      mistake: { title: "Returning 200 even when the database is down", body: "The load balancer keeps sending traffic to an instance that cannot serve it. Report dependency failures." },
      checks: [mcq("What is the difference between liveness and readiness?", ["None", "Liveness: is the process alive; readiness: can it serve requests now", "Readiness is for the browser", "Liveness is for the database"], 1, "Liveness decides restarts; readiness decides whether to send traffic.", "Alive versus ready."), mcq("Why keep health checks cheap?", ["To save money", "An expensive check can itself cause timeouts and outages", "For SEO", "For CORS"], 1, "Health checks run frequently; heavy checks add load and can fail spuriously.", "Cheap and fast.")],
    }),
    topic("graceful-shutdown", "Graceful shutdown", "Stop accepting new work and finish what is in flight.", {
      objectives: ["Handle SIGTERM", "Stop accepting connections", "Close resources and exit"],
      text: [
        "When a platform deploys or scales down, it sends `SIGTERM` and waits a few seconds before `SIGKILL`. A **graceful shutdown** handles `SIGTERM`: stop accepting new connections, finish in-flight requests, close the database pool and other resources, flush logs and exit with code 0.",
        "Without it, in-flight requests are dropped and users see errors on every deployment. Set a timeout so shutdown cannot hang forever.",
      ],
      diagram: { kind: "flow", title: "Graceful shutdown", nodes: [{ label: "SIGTERM received", tone: "accent" }, { label: "Stop accepting connections" }, { label: "Finish in-flight requests", tone: "good" }, { label: "Close database pool and exit", tone: "warn" }] },
      code: { code: `function shutdown(server, pool) {
  let closing = false;
  return async function handle(signal) {
    if (closing) return;
    closing = true;
    console.log(signal + " received, shutting down");
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
}
console.log(typeof shutdown);`, explanation: ["The handler ignores repeated signals.", "server.close stops new connections and waits for in-flight ones.", "The pool is closed before exiting.", "A timeout forces exit if something hangs."] },
      mistake: { title: "Calling process.exit() immediately on SIGTERM", body: "In-flight requests are dropped. Close the server first and let requests finish." },
      checks: [mcq("What should a server do on SIGTERM?", ["Exit immediately", "Stop accepting connections, finish in-flight requests, close resources, exit", "Ignore it", "Restart"], 1, "Graceful shutdown finishes current work before exiting.", "Finish in-flight work."), mcq("Why add a shutdown timeout?", ["For speed", "So a hung connection cannot block shutdown forever", "To drop requests", "For logging"], 1, "A timeout guarantees the process exits even if something never finishes.", "Guarantee exit.")],
    }),
    topic("crash-handling", "Crash handling", "Recover from unexpected failures and keep the service available.", {
      objectives: ["Handle uncaught errors", "Use a process manager", "Avoid running in a broken state"],
      text: [
        "An uncaught exception means the process is in an unknown state. Log the error, close resources if possible and exit; let the platform (or a process manager such as systemd or PM2) restart the process. Do not try to continue running after an uncaught exception.",
        "Unhandled promise rejections should be logged and treated as fatal in modern Node.js. Add `process.on('unhandledRejection')` and `process.on('uncaughtException')` handlers that log and exit. Isolate risky work in separate processes or workers so one crash does not take down everything.",
      ],
      code: { code: `process.on("unhandledRejection", (reason) => {
  console.error(JSON.stringify({ level: "error", message: "unhandledRejection", reason: String(reason) }));
  process.exit(1);
});

process.on("uncaughtException", (error) => {
  console.error(JSON.stringify({ level: "error", message: "uncaughtException", error: error.message }));
  process.exit(1);
});
console.log("handlers registered");`, explanation: ["Both handlers log structured errors.", "The process exits so the platform can restart it cleanly.", "Continuing after an uncaught exception risks corrupted state."] },
      mistake: { title: "Catching uncaught exceptions and continuing", body: "The process may be in a corrupted state. Log, exit and let the platform restart it." },
      checks: [mcq("What should happen after an uncaught exception?", ["Continue running", "Log it and exit so the platform restarts the process", "Ignore it", "Reload the page"], 1, "The process state is unknown, so exit and restart is the safe choice.", "Log and exit."), mcq("What does a process manager do?", ["Writes code", "Restarts the process when it crashes and manages logs", "Replaces the database", "Serves static files"], 1, "Process managers restart crashed processes and manage their lifecycle.", "Restart and supervise.")],
    }),
    topic("database-backups", "Database backups", "Be able to restore data after a mistake or a disaster.", {
      objectives: ["Automate backups", "Test restores", "Understand retention"],
      text: [
        "Backups are the last line of defence against data loss from mistakes, bugs, attacks or hardware failure. Automate them (managed databases do this), keep several generations (daily, weekly, monthly) and store them in a different location from the database.",
        "A backup that has never been restored is a guess. Test the restore process regularly: restore to a separate database, run migrations if needed, and measure how long it takes. That time is your recovery time objective.",
      ],
      code: { language: "bash", code: `# Logical backup and restore with pg_dump
$ pg_dump "$DATABASE_URL" --format=custom --file=backup-$(date +%F).dump
$ pg_restore --clean --if-exists --dbname="$RESTORE_URL" backup-2025-05-01.dump`, explanation: ["pg_dump writes a consistent logical backup.", "--format=custom allows selective restore and compression.", "pg_restore loads it into a target database."], runnable: false },
      mistake: { title: "Never testing a restore", body: "A backup that cannot be restored is worthless. Practice the restore on a schedule." },
      checks: [mcq("Why test restores?", ["To use disk space", "To confirm backups actually work and to measure recovery time", "To speed up the database", "For compliance only"], 1, "An untested backup may be unusable when you need it.", "Verify it works."), mcq("Where should backups be stored?", ["On the same disk as the database", "In a separate location, with several generations", "In memory", "In the repository"], 1, "Separate storage protects against disk failure and accidents.", "Separate and redundant.")],
    }),
    topic("git-and-github", "Git and GitHub", "Version control for your code and its history.", {
      objectives: ["Explain commits and history", "Use a remote repository", "Write good commit messages"],
      text: [
        "**Git** records the history of your project as a series of commits. Each commit is a snapshot with a message, an author and a parent, so you can see what changed, when and why, and revert to any point. **GitHub** (or GitLab, Bitbucket) hosts the repository remotely, enabling collaboration, pull requests, issues and CI.",
        "Commit small, focused changes with messages that explain why ('Fix off-by-one in grade boundaries'), not what ('changes'). Keep the default branch always deployable, and never commit secrets or build output.",
      ],
      code: { language: "bash", code: `$ git status
$ git add src/grades.js
$ git commit -m "Fix off-by-one in grade boundaries"
$ git push origin main`, explanation: ["status shows what has changed.", "add stages the file.", "commit records the snapshot with a message.", "push sends commits to the remote."], runnable: false },
      mistake: { title: "Committing everything in one giant commit", body: "Large commits are hard to review and impossible to revert partially. Commit small, logical changes." },
      checks: [mcq("What does a Git commit record?", ["Only the changed lines", "A snapshot of the project with a message, author and parent", "The database", "The deployment"], 1, "Each commit is a full snapshot with metadata.", "Snapshot plus metadata."), mcq("What should a commit message explain?", ["What changed", "Why the change was made", "The file list", "The time"], 1, "The diff shows what changed; the message should explain why.", "The why.")],
    }),
    topic("branching", "Branching", "Work on features without disturbing the main branch.", {
      objectives: ["Create and switch branches", "Merge and rebase", "Keep branches short-lived"],
      text: [
        "A **branch** is a movable pointer to a commit, so creating one is instant. Create a branch for each feature or fix, commit there, and merge back into the main branch when the work is reviewed and tests pass. `git switch -c feature/grades` creates and switches in one command.",
        "Merge and rebase both integrate changes. Merge preserves history with a merge commit; rebase replays your commits on top of the base branch for a linear history. Rebase only your own unpushed commits; never rebase commits others have based work on. Keep branches short-lived to avoid painful conflicts.",
      ],
      code: { language: "bash", code: `$ git switch -c feature/grade-export
$ git commit -am "Add CSV export for grades"
$ git switch main
$ git merge feature/grade-export
$ git branch -d feature/grade-export`, explanation: ["switch -c creates and moves to a new branch.", "Commits land on the feature branch.", "Merging brings the work into main.", "The merged branch can be deleted."], runnable: false },
      mistake: { title: "Long-lived branches", body: "The longer a branch lives, the more it diverges and the harder the merge. Merge often." },
      checks: [mcq("What is a Git branch?", ["A copy of the repository", "A movable pointer to a commit", "A commit message", "A remote"], 1, "A branch is a lightweight pointer to a commit.", "A pointer."), mcq("When should you rebase?", ["On shared commits", "Only on your own unpushed commits", "Always", "Never"], 1, "Rebasing shared commits rewrites history others depend on.", "Own unpushed commits.")],
    }),
    topic("collaboration", "Collaboration", "Work with other people on one codebase.", {
      objectives: ["Use pull requests", "Review code well", "Resolve conflicts"],
      text: [
        "Collaboration happens through **pull requests** (or merge requests): push a branch, open a PR, get a review, run CI, then merge. A good PR is small, focused, describes the change and its motivation, and includes tests. Reviewers should check correctness, security, tests and clarity, and comment on the code rather than the person.",
        "Merge conflicts happen when two branches change the same lines. Pull the latest main branch, resolve the conflict by choosing the correct combined result, run the tests and continue. Communicate early when two people are working on the same area.",
      ],
      code: { language: "bash", code: `$ git switch feature/grade-export
$ git pull --rebase origin main      # bring in the latest main
$ git push origin feature/grade-export
# open a pull request on GitHub, request a review, merge after CI passes`, explanation: ["Rebasing onto main resolves conflicts before review.", "Push the branch so it can be reviewed.", "CI runs on the pull request.", "Merge after approval."], runnable: false },
      mistake: { title: "Opening a pull request with 2000 changed lines", body: "Large pull requests get rubber-stamped. Small ones get reviewed properly." },
      checks: [mcq("What makes a good pull request?", ["Many files changed", "Small, focused, described and tested", "No description", "No tests"], 1, "Small, described and tested changes are reviewable.", "Small and focused."), mcq("How do you resolve a merge conflict?", ["Delete the branch", "Edit the conflicted file to the correct combined result, test and continue", "Force push", "Ignore it"], 1, "Resolve the conflicting sections manually, then run the tests.", "Resolve, test, continue.")],
    }),
    topic("cicd", "CI/CD", "Test and deploy automatically on every change.", {
      objectives: ["Explain continuous integration and delivery", "Write a CI workflow", "Deploy on merge"],
      text: [
        "**Continuous integration** runs the tests, linting and build on every push and pull request, so problems are found within minutes. **Continuous delivery** makes every passing change deployable, and **continuous deployment** deploys automatically when the pipeline passes. Together they replace manual, error-prone release steps.",
        "A pipeline typically: installs dependencies from the lock file, runs lint and type checks, runs unit and integration tests against a test database, builds the application, applies migrations and deploys. Keep the pipeline fast, cache dependencies, and never store secrets in the workflow file (use the platform's secrets).",
      ],
      diagram: { kind: "flow", title: "A CI/CD pipeline", nodes: [{ label: "Push", tone: "accent" }, { label: "Install, lint, typecheck" }, { label: "Test", tone: "good" }, { label: "Build" }, { label: "Migrate and deploy", tone: "warn" }] },
      code: { language: "bash", code: `# .github/workflows/ci.yml (simplified)
name: ci
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npm run lint
      - run: npm test`, explanation: ["The workflow runs on every push and pull request.", "npm ci installs exactly what the lock file says.", "Lint and tests run before anything is deployed."], runnable: false },
      mistake: { title: "Deploying without running the tests", body: "The pipeline exists to catch problems before users do. Make the tests a required check." },
      checks: [mcq("What does continuous integration do?", ["Deploys to production", "Runs tests and checks on every change", "Writes code", "Manages servers"], 1, "CI validates every change automatically.", "Validate every change."), mcq("Why use npm ci in CI instead of npm install?", ["It is newer", "It installs exactly the lock file and fails on mismatch", "It skips tests", "It updates packages"], 1, "npm ci is deterministic, which makes builds reproducible.", "Deterministic install.")],
    }),
    topic("docker", "Docker", "Package the application and its dependencies into a container image.", {
      objectives: ["Explain images and containers", "Write a Dockerfile", "Use multi-stage builds"],
      text: [
        "**Docker** packages an application with its runtime and dependencies into an **image**; a running instance of an image is a **container**. Containers are isolated, start quickly and behave the same on a laptop and on a server, which removes 'it works on my machine' problems.",
        "A `Dockerfile` describes the image: a base image, the working directory, copied files, installed dependencies, exposed port and the start command. Use a multi-stage build to keep the final image small: build in one stage and copy only the built output into a minimal runtime image. Run as a non-root user and never bake secrets into the image.",
      ],
      diagram: { kind: "flow", title: "From Dockerfile to container", nodes: [{ label: "Dockerfile", tone: "accent" }, { label: "Image", note: "built, immutable" }, { label: "Container", note: "running instance", tone: "good" }] },
      code: { language: "bash", code: `# Dockerfile
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/package*.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
USER node
EXPOSE 8080
CMD ["npm", "start"]`, explanation: ["The build stage installs everything and builds.", "The runtime stage copies only what is needed.", "Production dependencies only.", "The container runs as a non-root user."], runnable: false },
      mistake: { title: "Copying node_modules into the image", body: "It bloats the image and can include host-specific binaries. Install inside the image instead." },
      checks: [mcq("What is the difference between an image and a container?", ["None", "An image is the packaged template; a container is a running instance", "A container is larger", "Images run, containers do not"], 1, "Images are immutable templates; containers are running instances.", "Template versus instance."), mcq("Why use a multi-stage build?", ["To use more disk", "To keep the final image small by copying only the built output", "To avoid Docker", "To run tests"], 1, "Build tools and source are left behind in the first stage.", "Smaller final image.")],
    }),
  ],
  practical: topic("deploy-the-full-stack-application", "Practical: Deploy the complete full-stack application", "Build the production configuration, health check and shutdown logic a deployment needs.", {
    objectives: ["Validate production configuration", "Implement a health check", "Implement graceful shutdown"],
    text: [
      "The last practical prepares an application for production. You will write the three pieces every deployment needs: a configuration loader that validates environment variables, a health check that reports dependency status, and a shutdown handler that finishes in-flight work.",
      "These functions are exactly what the platform depends on: the config loader prevents a broken deployment from starting, the health check keeps traffic away from unhealthy instances, and the shutdown handler makes every deploy smooth.",
    ],
    code: { code: `// What the platform needs from the application
const requirements = [
  "PORT from the environment",
  "DATABASE_URL validated at startup",
  "/health returns 200 when the database is reachable, 503 otherwise",
  "SIGTERM finishes in-flight requests and closes the database pool",
];
console.log(requirements.join("\\n"));`, explanation: ["The port comes from the platform.", "Missing configuration fails fast.", "The health check reports readiness.", "SIGTERM handling makes deploys seamless."] },
    steps: [
      { title: "Load config", body: "Return a config object or throw when a required variable is missing." },
      { title: "Health check", body: "Run a cheap database query and return 200 or 503 with a small body." },
      { title: "Shutdown", body: "Close the server and the pool, then exit 0." },
    ],
    checks: [mcq("Why fail at startup when DATABASE_URL is missing?", ["To save memory", "So a misconfigured deployment is obvious immediately", "To skip migrations", "To enable CORS"], 1, "Failing fast prevents a broken instance from receiving traffic.", "Fail fast.")],
    exercise: ex("m14-production-readiness", "Production configuration and health", "build", "Implement three functions. `loadConfig(env)` returns `{ port, databaseUrl, nodeEnv, secureCookies }` where port is Number(env.PORT ?? 8080), databaseUrl is env.DATABASE_URL, nodeEnv is env.NODE_ENV ?? 'development' and secureCookies is true only when nodeEnv is 'production'; it must throw an Error whose message includes the name of each missing required variable (`DATABASE_URL` is required) and must throw for a PORT that is not a number. `healthCheck(query)` calls `await query('SELECT 1')` and returns `{ status: 200, body: { ok: true, database: 'up' } }` on success or `{ status: 503, body: { ok: false, database: 'down' } }` when the query rejects. `createShutdown({ close, end })` returns an async function that calls `close()` (which may return a promise), then `end()`, and returns the string 'closed'; if `close` throws, it must still call `end()` and rethrow the error.", `function loadConfig(env) {
  // Validate and return the config
}

async function healthCheck(query) {
  // Return { status, body }
}

function createShutdown({ close, end }) {
  return async function shutdown() {
    // Close the server, then the pool; always release resources
  };
}

const shutdown = createShutdown({
  close: () => Promise.resolve(),
  end: () => console.log("pool closed"),
});
shutdown().then(console.log);`, `function loadConfig(env) {
  const missing = [];
  if (!env.DATABASE_URL) missing.push("DATABASE_URL");
  if (missing.length) throw new Error("Missing environment variables: " + missing.join(", "));
  const port = Number(env.PORT ?? 8080);
  if (Number.isNaN(port)) throw new Error("PORT must be a number");
  const nodeEnv = env.NODE_ENV ?? "development";
  return { port, databaseUrl: env.DATABASE_URL, nodeEnv, secureCookies: nodeEnv === "production" };
}

async function healthCheck(query) {
  try {
    await query("SELECT 1");
    return { status: 200, body: { ok: true, database: "up" } };
  } catch {
    return { status: 503, body: { ok: false, database: "down" } };
  }
}

function createShutdown({ close, end }) {
  return async function shutdown() {
    try {
      await close();
    } catch (error) {
      await end();
      throw error;
    }
    await end();
    return "closed";
  };
}

const shutdown = createShutdown({
  close: () => Promise.resolve(),
  end: () => console.log("pool closed"),
});
shutdown().then(console.log);`, [
      test("loads a valid config", "loadConfig({ DATABASE_URL: 'postgres://x', PORT: '3000', NODE_ENV: 'production' })", { port: 3000, databaseUrl: "postgres://x", nodeEnv: "production", secureCookies: true }),
      test("defaults the port", "loadConfig({ DATABASE_URL: 'x' }).port", 8080),
      test("defaults the environment", "loadConfig({ DATABASE_URL: 'x' }).nodeEnv", "development"),
      test("secure cookies only in production", "loadConfig({ DATABASE_URL: 'x', NODE_ENV: 'development' }).secureCookies", false),
      test("throws for a missing database URL", "(() => { try { loadConfig({}); return false; } catch (e) { return e.message.includes('DATABASE_URL'); } })()", true),
      test("throws for a non-numeric port", "(() => { try { loadConfig({ DATABASE_URL: 'x', PORT: 'abc' }); return false; } catch (e) { return e.message.includes('PORT'); } })()", true),
      test("health check reports up", "healthCheck(async () => ({ rows: [{ '?column?': 1 }] }))", { status: 200, body: { ok: true, database: "up" } }),
      test("health check reports down", "healthCheck(async () => { throw new Error('connection refused'); })", { status: 503, body: { ok: false, database: "down" } }),
      test("shutdown closes and ends", "(() => { const calls = []; const s = createShutdown({ close: async () => calls.push('close'), end: async () => calls.push('end') }); return s().then((r) => [r, calls.join(',')]); })()", ["closed", "close,end"]),
      test("shutdown ends even when close fails", "(() => { const calls = []; const s = createShutdown({ close: async () => { throw new Error('boom'); }, end: async () => calls.push('end') }); return s().then(() => 'resolved').catch((e) => [e.message, calls.join(',')]); })()", ["boom", "end"]),
    ], [
      "Collect missing variable names in an array and include them in the message.",
      "Number('abc') is NaN, so validate the port.",
      "Wrap the query in try/catch and return 503 on failure.",
      "Use try/catch/finally so end() always runs.",
    ], "These three functions are the difference between an application that runs on a laptop and one that runs unattended in production: validated configuration, an honest health check and a clean shutdown.", 70),
    minutes: 50,
    quest: { title: "The Last Ascent", briefing: ["You have reached Deployment Mountain. Everything you built is in the pack on your back, but nothing runs outside the workshop.", "Prepare the final ascent: validate the configuration, prove the application is healthy and shut down cleanly. At the summit, the whole academy will see your application running."], success: "The summit is reached and the application is live. You are now a full-stack engineer.", failHint: "Make sure the health check returns 503 when the database query fails, and that shutdown always closes the pool." },
  }),
  assessment: {
    title: "Deployment and Production Assessment",
    passScore: 70,
    questions: [
      mcq("What should change between development and production?", ["The source code", "Configuration: debug output, CORS, cookies, secrets and data", "The language", "Nothing"], 1, "The same build runs in both; configuration differs.", "Configuration."),
      mcq("When should required environment variables be validated?", ["On the first request", "At startup, failing fast", "In the browser", "At build time only"], 1, "Failing at startup makes misconfiguration obvious immediately.", "Fail fast."),
      mcq("What is the difference between liveness and readiness?", ["None", "Liveness: is the process alive; readiness: can it serve requests now", "Readiness is for browsers", "Liveness is for the database"], 1, "Liveness decides restarts; readiness decides whether to send traffic.", "Alive versus ready."),
      mcq("What should a server do on SIGTERM?", ["Exit immediately", "Stop accepting connections, finish in-flight requests, close resources, exit", "Ignore it", "Restart the database"], 1, "Graceful shutdown finishes current work before exiting.", "Finish in-flight work."),
      mcq("What should happen after an uncaught exception?", ["Continue running", "Log it and exit so the platform restarts the process", "Ignore it", "Reload"], 1, "The process state is unknown, so log, exit and restart.", "Log and exit."),
      mcq("Why test backup restores?", ["To use disk space", "To confirm backups work and to measure recovery time", "To speed up queries", "For compliance only"], 1, "An untested backup may be unusable when needed.", "Verify it works."),
      mcq("What does CI do?", ["Deploys to production", "Runs tests and checks on every change", "Writes code", "Manages servers"], 1, "Continuous integration validates every change.", "Validate every change."),
      mcq("Why use a multi-stage Docker build?", ["To use more disk", "To keep the final image small by copying only the built output", "To avoid Docker", "To run tests"], 1, "Build tools and source stay in the first stage.", "Smaller image."),
      mcq("What does HSTS do?", ["Blocks requests", "Tells browsers to always use HTTPS for the domain", "Adds a password", "Enables CORS"], 1, "Strict-Transport-Security makes browsers remember to use HTTPS.", "Force HTTPS."),
      tf("CORS replaces authentication in production.", false, "CORS is a browser policy; authentication is still required.", "Browsers only."),
      order("Arrange a typical CI/CD pipeline.", ["Install dependencies from the lock file", "Run lint, type checks and tests", "Build the application", "Apply migrations and deploy"], [0, 1, 2, 3], "Install, verify, build, then migrate and deploy.", "Verify before deploying."),
      mcq("Why must migrations be safe for the running version?", ["For speed", "Because the old version keeps serving requests while the new one starts", "To avoid indexes", "For CORS"], 1, "During a rolling deploy, old and new code run at the same time against one schema.", "Old and new code coexist."),
    ],
  },
};
