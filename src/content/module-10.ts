import { ex, mcq, order, predict, test, tf, topic, type ModuleSpec } from "./author.ts";

export const module10: ModuleSpec = {
  slug: "api-validation-and-security",
  title: "API Validation and Security",
  description:
    "Protect an API against the attacks that matter: validation, sanitisation, injection, XSS, CSRF, CORS, rate limiting, security headers, secrets, file uploads, dependency risks, safe error handling and the OWASP fundamentals.",
  order: 10,
  region: {
    slug: "security-headquarters",
    name: "Security Headquarters",
    tagline: "Assume every request is hostile until proven otherwise.",
    theme: { ground: "#2f3b4f", groundAlt: "#273244", path: "#c5cedb", accent: "#5ee6b0", water: "#2f6f8f", prop: "screens" },
    mentor: { name: "Inspector Cipher", role: "Chief of Security", color: "#3b6fb5" },
    world: { x: 0.84, y: 0.64 },
  },
  topics: [
    topic("input-validation", "Input validation", "Check every value against a schema before it reaches your logic.", {
      objectives: ["Validate on the server", "Use a schema library", "Return clear 400 errors"],
      text: [
        "**Validation** checks that input has the right shape, type and range. Validate on the server, always: client-side validation is a convenience, not a defence. A schema library such as Zod or Joi turns rules into code you can test and reuse, and produces clear field-level error messages.",
        "Validate at the boundary: parse the request body, params and query with a schema, and pass only the parsed, typed data to the service. Reject unknown fields rather than silently ignoring them when the API is strict.",
      ],
      code: { code: `function validateStudent(input) {
  const errors = [];
  if (typeof input?.name !== "string" || input.name.trim().length < 2) errors.push("name must be at least 2 characters");
  if (typeof input?.score !== "number" || input.score < 0 || input.score > 100) errors.push("score must be a number from 0 to 100");
  return { valid: errors.length === 0, errors, value: errors.length === 0 ? { name: input.name.trim(), score: input.score } : null };
}

console.log(validateStudent({ name: "Ada", score: 92 }));
console.log(validateStudent({ name: "A", score: 200 }).errors);`, explanation: ["Each rule produces a clear message.", "The function returns the cleaned value as well as the errors.", "Services receive only validated data."] },
      mistake: { title: "Validating only in the browser", body: "Anyone can send a request without your form. The server must validate every field." },
      checks: [mcq("Where must validation happen?", ["Only in the browser", "On the server, for every request", "Only in the database", "Only for POST requests"], 1, "The server is the only place a rule cannot be bypassed.", "The server is the boundary."), tf("A schema library lets you define rules once and reuse them.", true, "Schemas are reusable, testable definitions of valid input.", "Define once.")],
    }),
    topic("sanitisation", "Sanitisation", "Clean data for the context where it will be used.", {
      objectives: ["Explain sanitisation", "Escape output for HTML", "Know that context matters"],
      text: [
        "**Sanitisation** transforms data so it is safe in a specific context: trimming whitespace, normalising case, removing HTML tags, or escaping characters. The golden rule is that escaping depends on context: HTML, a URL, a SQL statement and a shell command each need different treatment.",
        "Prefer validation and parameterisation over trying to strip dangerous characters. Store the original data and escape it at the point of output; never modify data on the way in to 'make it safe' for one place, because it will be unsafe elsewhere.",
      ],
      code: { code: `function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

console.log(escapeHtml('<script>alert("x")</script>'));`, explanation: ["Five replacements cover the characters that have meaning in HTML.", "The output is safe to place in an HTML text node.", "For attributes and URLs, additional rules apply."] },
      mistake: { title: "Stripping tags on input", body: "It corrupts data and misses other contexts. Store the original and escape on output." },
      checks: [mcq("Why does escaping depend on context?", ["Because browsers differ", "HTML, URLs, SQL and shells each treat different characters as code", "Because of CORS", "Because of caching"], 1, "Each context has its own special characters, so one escaping function cannot serve all.", "Different contexts, different rules."), mcq("When should data be escaped?", ["When it is stored", "When it is output into a specific context", "Never", "Only for admins"], 1, "Escaping at output preserves the original data and targets the right context.", "Escape on output.")],
    }),
    topic("invalid-requests", "Invalid requests", "Respond to bad input clearly without leaking information.", {
      objectives: ["Return 400 with field errors", "Distinguish 400, 404, 409, 413, 415", "Keep error bodies consistent"],
      text: [
        "A well-behaved API answers invalid requests with a consistent error shape: `{ error: { code, message, details } }`. Use 400 for malformed or invalid input, 404 for a missing resource, 409 for a conflict (duplicate email), 413 for a body that is too large, 415 for an unsupported content type and 422 when the syntax is valid but the content is not.",
        "Error messages should help the developer fix the request without revealing internals. 'score must be between 0 and 100' is useful; a stack trace or a database error is not.",
      ],
      code: { code: `function errorResponse(status, code, message, details) {
  return { status, body: { error: { code, message, ...(details ? { details } : {}) } } };
}

console.log(errorResponse(400, "VALIDATION_ERROR", "Invalid student", { score: "must be between 0 and 100" }));
console.log(errorResponse(404, "NOT_FOUND", "Student not found"));`, explanation: ["Every error uses the same shape.", "Details list the fields that failed.", "Internal information is never included."] },
      mistake: { title: "Returning 500 for bad input", body: "A client error is not a server error. Use 400 and log nothing alarming." },
      checks: [mcq("Which status code fits a duplicate email?", ["400", "404", "409", "500"], 2, "409 Conflict describes a request that conflicts with the current state.", "Conflict."), mcq("What should an error body include?", ["A stack trace", "A consistent code and a helpful message", "The SQL query", "The server's file paths"], 1, "A consistent code and message help clients without leaking internals.", "Useful but not revealing.")],
    }),
    topic("sql-injection", "SQL injection", "Never let user input become SQL code.", {
      objectives: ["Explain how injection happens", "Use parameterised queries", "Apply least privilege"],
      text: [
        "**SQL injection** occurs when user input is concatenated into a query and interpreted as SQL. A search box that builds `WHERE name = '${q}'` can be given `' OR 1=1 --` to return every row, or worse, a statement that drops a table. It has been in the OWASP Top Ten for decades because it is easy to get wrong and easy to exploit.",
        "Use parameterised queries for every value, allow-list identifiers that cannot be parameters, and give the application a database role with only the privileges it needs. Never build SQL with template strings that include user input.",
      ],
      code: { code: `// Vulnerable: input becomes part of the SQL
function unsafeQuery(q) {
  return \`SELECT * FROM students WHERE name = '\${q}'\`;
}

// Safe: the value is a parameter
function safeQuery(q) {
  return { text: "SELECT * FROM students WHERE name = $1", values: [q] };
}

console.log(unsafeQuery("' OR 1=1 --"));
console.log(safeQuery("' OR 1=1 --"));`, explanation: ["The first version changes the meaning of the query.", "The second sends the value separately, so it stays data.", "The safe version works for any input, including quotes."] },
      mistake: { title: "Escaping quotes manually", body: "It is easy to miss a case. Parameterisation solves the problem structurally." },
      checks: [predict("What does the vulnerable query return for this input?", `const q = "' OR 1=1 --";\nconst sql = \`SELECT * FROM students WHERE name = '\${q}'\`;\nconsole.log(sql.includes("OR 1=1"));`, ["false", "true", "undefined", "An error"], 1, "The injected text becomes part of the SQL, so the condition always holds.", "The input becomes code."), mcq("Which database permission limits the damage of injection?", ["Superuser", "Least privilege", "Full schema access", "Public role"], 1, "A role with only the needed privileges cannot drop unrelated tables.", "Limit the blast radius.")],
    }),
    topic("xss", "Cross-site scripting (XSS)", "Stop injected JavaScript from running in your users' browsers.", {
      objectives: ["Explain stored and reflected XSS", "Escape output", "Use Content-Security-Policy"],
      text: [
        "**XSS** happens when attacker-controlled data is placed in a page without escaping, so the browser runs it as JavaScript. Stored XSS comes from the database (a comment containing a script tag), reflected XSS from the URL or a form value echoed back. The script runs with the victim's session and can steal tokens, make requests or rewrite the page.",
        "Defend by escaping every value placed in HTML, using frameworks that escape by default (React does), setting a strict `Content-Security-Policy` header, marking session cookies `HttpOnly`, and never using `innerHTML` or `dangerouslySetInnerHTML` with untrusted data.",
      ],
      diagram: { kind: "flow", title: "Stored XSS", nodes: [{ label: "Attacker", note: "submits a script tag", tone: "warn" }, { label: "Database", note: "stores it" }, { label: "Victim's browser", note: "renders it unescaped and runs it", tone: "danger" }] },
      code: { code: `const escape = (v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const comment = '<img src=x onerror="alert(1)">';
const safe = \`<p>\${escape(comment)}</p>\`;
console.log(safe);
console.log(safe.includes("<img") === false);`, explanation: ["Escaping turns the tag into text.", "The browser displays it instead of running it.", "The onerror handler never executes."] },
      mistake: { title: "Using innerHTML with user data", body: "innerHTML parses HTML and runs scripts. Use textContent, or escape first." },
      checks: [mcq("What does HttpOnly protect against?", ["SQL injection", "JavaScript reading the session cookie during XSS", "CSRF", "Rate limiting"], 1, "An HttpOnly cookie cannot be read by injected scripts, which limits token theft.", "Script access to cookies."), mcq("Which header restricts where scripts can load from?", ["X-Frame-Options", "Content-Security-Policy", "Cache-Control", "ETag"], 1, "Content-Security-Policy defines allowed sources for scripts, styles and other resources.", "It is the policy header.")],
    }),
    topic("csrf", "Cross-site request forgery (CSRF)", "Stop other sites from making requests on behalf of your users.", {
      objectives: ["Explain how CSRF works", "Use SameSite cookies", "Add CSRF tokens"],
      text: [
        "**CSRF** tricks a logged-in user's browser into sending a request to your site from another page. Because browsers attach cookies automatically, the request looks authenticated. A hidden form on an attacker's page that posts to `/transfer` can move money if the session cookie is sent.",
        "Defences: set session cookies to `SameSite=Lax` or `Strict` (which stops most cross-site requests), use a CSRF token that the client must read and send back (double-submit or synchroniser token), require a custom header such as `X-Requested-With` for API calls, and never use GET for state changes.",
      ],
      diagram: { kind: "sequence", title: "CSRF", nodes: [{ label: "Victim", note: "logged in to your site", tone: "accent" }, { label: "Evil page", note: "hidden form posts to your site", tone: "warn" }, { label: "Your server", note: "receives the request with cookies", tone: "danger" }] },
      code: { code: `function isSameOrigin(req) {
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (!origin) return req.headers["x-requested-with"] === "cmn";
  return new URL(origin).host === host;
}

console.log(isSameOrigin({ headers: { origin: "https://app.example.edu", host: "app.example.edu" } }));
console.log(isSameOrigin({ headers: { origin: "https://evil.example", host: "app.example.edu" } }));`, explanation: ["The Origin header is compared with the host.", "A mismatch means the request came from another site.", "A missing Origin is accepted only when a custom header proves it came from your client."] },
      mistake: { title: "Relying on the Referer header alone", body: "It can be missing or stripped. Use SameSite cookies plus a token or origin check." },
      checks: [mcq("What makes CSRF possible?", ["Weak passwords", "Browsers send cookies automatically with cross-site requests", "SQL injection", "Missing HTTPS"], 1, "The browser attaches cookies to requests from other sites, so the request looks authenticated.", "Automatic cookies."), mcq("Which cookie attribute mitigates CSRF?", ["HttpOnly", "SameSite", "Secure", "Path"], 1, "SameSite controls whether cookies are sent on cross-site requests.", "Cross-site control.")],
    }),
    topic("cors-security", "CORS", "Allow only the origins you intend, and never treat CORS as security.", {
      objectives: ["Configure an origin allow-list", "Handle preflight", "Avoid wildcard with credentials"],
      text: [
        "CORS decides which other origins a browser may read responses from. Configure it with an explicit allow-list, echo the allowed origin in `Access-Control-Allow-Origin`, send `Vary: Origin`, and list only the methods and headers you use. Preflight (`OPTIONS`) requests must be answered with the allowed methods and headers.",
        "Remember what CORS is not: it is a browser policy, so it does not stop curl, scripts or other servers from calling your API. Authentication and authorisation are still required.",
      ],
      code: { code: `const ALLOWED = new Set(["https://app.example.edu"]);

function corsHeaders(origin) {
  if (!origin || !ALLOWED.has(origin)) return { vary: "Origin" };
  return {
    vary: "Origin",
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET,POST,PATCH,DELETE",
    "access-control-allow-headers": "content-type,authorization",
    "access-control-allow-credentials": "true",
  };
}

console.log(corsHeaders("https://app.example.edu")["access-control-allow-origin"]);
console.log(corsHeaders("https://evil.example"));`, explanation: ["Only allow-listed origins get the header.", "Vary: Origin keeps caches correct.", "An unknown origin receives no CORS headers."] },
      mistake: { title: "Reflecting any Origin header", body: "Reflecting the request's Origin without checking is equivalent to allowing every site." },
      checks: [mcq("Does CORS protect an API from non-browser clients?", ["Yes", "No, it is a browser policy only", "Only over HTTPS", "Only for GET"], 1, "CORS is enforced by browsers; servers and scripts can send any request.", "Browsers only."), mcq("Why send Vary: Origin with a CORS response?", ["To enable caching", "So caches do not serve one origin's response to another", "To allow credentials", "To block preflight"], 1, "The response depends on the Origin header, so caches must key on it.", "Cache correctness.")],
    }),
    topic("rate-limiting", "Rate limiting", "Limit how often a client can call an endpoint.", {
      objectives: ["Explain why rate limiting matters", "Choose limits per endpoint", "Return 429 with Retry-After"],
      text: [
        "**Rate limiting** caps the number of requests a client may make in a time window. It slows brute-force login attempts, protects expensive endpoints, prevents abuse and keeps one client from exhausting shared resources. Apply strict limits to login, registration and password reset, and looser limits to read endpoints.",
        "Identify clients by IP (and by user id when authenticated), store counters in a shared store such as Redis when running several servers, and respond with 429 Too Many Requests and a `Retry-After` header. Use sliding windows or token buckets rather than fixed windows that allow bursts at the boundary.",
      ],
      code: { code: `function createLimiter(limit, windowMs) {
  const hits = new Map();
  return function allow(key, now = Date.now()) {
    const bucket = hits.get(key);
    if (!bucket || bucket.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return { allowed: true, remaining: limit - 1 };
    }
    if (bucket.count >= limit) {
      return { allowed: false, retryAfter: Math.ceil((bucket.resetAt - now) / 1000) };
    }
    bucket.count += 1;
    return { allowed: true, remaining: limit - bucket.count };
  };
}

const limiter = createLimiter(2, 60000);
console.log(limiter("ip1", 0), limiter("ip1", 100), limiter("ip1", 200));`, explanation: ["The first two calls are allowed.", "The third is refused with a retry time.", "After the window resets, calls are allowed again."] },
      mistake: { title: "Rate limiting only by IP", body: "Many users can share one IP (schools, offices), and attackers can rotate IPs. Combine IP and user limits." },
      checks: [mcq("Which status code and header should a rate-limited request return?", ["400 with Location", "429 with Retry-After", "503 with Retry", "403 with X-Limit"], 1, "429 Too Many Requests with Retry-After tells the client when to try again.", "Too many requests."), tf("Login endpoints need stricter limits than read endpoints.", true, "Login is a target for brute force, so it needs a tight limit.", "Protect the sensitive ones.")],
    }),
    topic("security-headers", "Security headers", "Tell browsers how to treat your pages and responses.", {
      objectives: ["Set the important headers", "Use helmet", "Understand CSP"],
      text: [
        "Security headers instruct browsers to behave safely: `Content-Security-Policy` (where scripts, styles and images may load from), `Strict-Transport-Security` (HTTPS only), `X-Content-Type-Options: nosniff` (do not guess content types), `X-Frame-Options` or CSP `frame-ancestors` (prevent clickjacking), `Referrer-Policy` and `Permissions-Policy`.",
        "The `helmet` package sets a sensible set for Express. A strict Content-Security-Policy is the most valuable and the most likely to break things, so introduce it with reporting (`Content-Security-Policy-Report-Only`) before enforcing.",
      ],
      code: { code: `const headers = {
  "content-security-policy": "default-src 'self'; img-src 'self' data:; script-src 'self'",
  "strict-transport-security": "max-age=31536000; includeSubDomains",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "no-referrer",
};
console.log(Object.keys(headers).join("\\n"));`, explanation: ["CSP limits where scripts and resources come from.", "HSTS forces HTTPS.", "nosniff prevents MIME guessing.", "X-Frame-Options prevents framing."] },
      mistake: { title: "Setting a CSP that allows 'unsafe-inline'", body: "unsafe-inline scripts defeat much of the purpose of a CSP. Use nonces or hashes instead." },
      checks: [mcq("Which header prevents a page from being framed?", ["X-Frame-Options", "Referrer-Policy", "Cache-Control", "ETag"], 0, "X-Frame-Options (or CSP frame-ancestors) stops clickjacking.", "Anti-framing."), mcq("Which header forces HTTPS for a period of time?", ["Strict-Transport-Security", "X-Content-Type-Options", "Permissions-Policy", "Vary"], 0, "HSTS tells browsers to use HTTPS only for the given max-age.", "Transport security.")],
    }),
    topic("password-protection", "Password protection", "Store, verify and reset passwords safely.", {
      objectives: ["Hash with Argon2id or bcrypt", "Enforce sensible rules", "Protect the reset flow"],
      text: [
        "Password protection combines slow salted hashing (Argon2id or bcrypt), length-based rules (at least 8 characters, no arbitrary composition rules), a check against known breached passwords, rate-limited login, generic error messages and a secure reset flow with single-use expiring tokens.",
        "Support password managers: allow long passwords, paste and autofill, and do not truncate silently. Never log passwords, never send them by email and never store them in plain text.",
      ],
      code: { code: `function passwordProblems(password) {
  const problems = [];
  if (typeof password !== "string" || password.length < 8) problems.push("Use at least 8 characters");
  if (password === "password" || password === "12345678") problems.push("This password is too common");
  if (password.length > 128) problems.push("Use at most 128 characters");
  return problems;
}
console.log(passwordProblems("password"), passwordProblems("correct horse battery staple"));`, explanation: ["Length is the most important rule.", "A small blocklist catches the worst choices.", "An upper limit prevents hashing abuse."] },
      mistake: { title: "Requiring symbols and digits", body: "Composition rules lead to predictable patterns like 'Password1!'. Length and breach checks are more effective." },
      checks: [mcq("Which password rule is most effective?", ["Requiring a symbol", "A minimum length and a breach check", "Forcing monthly changes", "Requiring uppercase"], 1, "Length and checks against known breaches prevent far more compromises than composition rules.", "Length matters most."), tf("Passwords may be logged for debugging as long as they are masked later.", false, "Never log passwords or tokens, in any form.", "Never log secrets.")],
    }),
    topic("protected-endpoints", "Protected endpoints", "Every endpoint needs an explicit decision about who may call it.", {
      objectives: ["Classify endpoints", "Apply authentication and authorisation", "Test the protected surface"],
      text: [
        "Classify each endpoint: public (health, login), authenticated (the user's own data) or privileged (admin actions). Apply middleware accordingly, and make the default deny: an endpoint with no explicit rule should not be reachable.",
        "Test the whole surface: anonymous, authenticated, wrong role and correct role for each endpoint. Also check that resource-level authorisation holds: a student may read their own record but not another student's.",
      ],
      code: { code: `const policy = {
  "GET /health": "public",
  "POST /login": "public",
  "GET /me": "authenticated",
  "GET /students/:id": "owner-or-admin",
  "DELETE /students/:id": "admin",
};

function allowed(rule, user, resource) {
  if (rule === "public") return true;
  if (rule === "authenticated") return Boolean(user);
  if (rule === "admin") return user?.role === "admin";
  if (rule === "owner-or-admin") return user?.role === "admin" || resource?.ownerId === user?.id;
  return false;
}
console.log(allowed(policy["DELETE /students/:id"], { role: "teacher" }, null));
console.log(allowed(policy["GET /students/:id"], { id: 1 }, { ownerId: 1 }));`, explanation: ["Each route has an explicit rule.", "The default is deny.", "Ownership is checked against the resource."] },
      mistake: { title: "Assuming an endpoint is hidden because the UI does not show it", body: "Attackers read the JavaScript bundle and call endpoints directly." },
      checks: [mcq("What should the default policy be for an endpoint with no rule?", ["Allow", "Deny", "Allow for logged-in users", "Depends on the method"], 1, "Default deny prevents accidental exposure.", "Deny by default."), tf("A student should be able to read another student's record by changing the id.", false, "Resource-level authorisation must check ownership.", "Check ownership.")],
    }),
    topic("secrets-and-api-keys", "Secrets and API keys", "Keep credentials out of code, logs and the client bundle.", {
      objectives: ["Store secrets in the environment", "Avoid leaking keys to the browser", "Rotate compromised keys"],
      text: [
        "Secrets include database passwords, API keys, session secrets and signing keys. Store them in environment variables or a secret manager, never in source code, never in the client bundle (anything prefixed `NEXT_PUBLIC_` is public), and never in logs or error messages.",
        "Give each service a key with the smallest scope and a way to rotate it. If a secret is committed or leaked, rotate it immediately: removing it from Git history does not make it safe again. Add secret scanning to CI.",
      ],
      code: { code: `// server-only: read from the environment
function loadSecrets(env) {
  const required = ["DATABASE_URL", "SESSION_SECRET", "MAIL_API_KEY"];
  const missing = required.filter((name) => !env[name]);
  if (missing.length) throw new Error("Missing secrets: " + missing.join(", "));
  return { databaseUrl: env.DATABASE_URL, sessionSecret: env.SESSION_SECRET, mailApiKey: env.MAIL_API_KEY };
}

console.log(loadSecrets({ DATABASE_URL: "x", SESSION_SECRET: "y", MAIL_API_KEY: "z" }).databaseUrl);`, explanation: ["The function fails fast when a secret is missing.", "Secrets are read only on the server.", "Nothing is hard-coded."] },
      mistake: { title: "Putting an API key in a NEXT_PUBLIC_ variable", body: "That exposes it to every visitor. Keep third-party keys on the server and call the API through your own route." },
      checks: [mcq("Where should a third-party API key live?", ["In client code", "On the server, in an environment variable", "In the URL", "In localStorage"], 1, "Server-side environment variables keep the key out of the browser.", "Server only."), tf("Deleting a committed secret from Git makes it safe.", false, "It remains in history and may already be copied. Rotate the secret.", "Rotate, do not just delete.")],
    }),
    topic("environment-security", "Environment security", "Separate development, staging and production safely.", {
      objectives: ["Use separate environments", "Set production flags", "Avoid production data in development"],
      text: [
        "Run separate environments with separate databases, keys and credentials. Development should use test data and fake email services; production should use real secrets, HTTPS, strict CORS and a restricted database role. A staging environment that mirrors production lets you test migrations and configuration before release.",
        "Set `NODE_ENV=production` so frameworks disable debug features and stack traces. Never copy production data into development without anonymising it, and never point a development tool at the production database.",
      ],
      code: { code: `function describeEnvironment(env) {
  const nodeEnv = env.NODE_ENV ?? "development";
  return {
    environment: nodeEnv,
    debug: nodeEnv !== "production",
    secureCookies: nodeEnv === "production",
    stackTraces: nodeEnv !== "production",
  };
}
console.log(describeEnvironment({ NODE_ENV: "production" }));
console.log(describeEnvironment({}));`, explanation: ["Production disables debug output and enables secure cookies.", "Development keeps stack traces for debugging.", "The same code behaves differently per environment."] },
      mistake: { title: "Using production credentials locally", body: "A mistake in development then affects real data. Use separate credentials and a separate database." },
      checks: [mcq("What should NODE_ENV=production change?", ["Nothing", "Disable debug features and stack traces", "The database schema", "The port"], 1, "Production mode turns off debugging output and enables secure defaults.", "Harden the app."), tf("Production data can be copied to development without concern.", false, "Personal data must be anonymised before it is used outside production.", "Protect real data.")],
    }),
    topic("file-upload-validation", "File upload validation", "Accept only the files you expect, and never trust the filename.", {
      objectives: ["Validate type, size and content", "Store uploads outside the web root", "Use random names"],
      text: [
        "File uploads are a common attack surface. Validate the size (reject large files), the MIME type declared by the client (a hint, not proof), the file extension against an allow-list and, for images, the actual file signature (magic bytes). Store uploads outside the web root with random names, and serve them with a safe `Content-Type` and `Content-Disposition`.",
        "Never execute or serve uploaded files as scripts, never trust the original filename (path traversal such as `../../etc/passwd`), and scan uploads for malware when the stakes are high.",
      ],
      code: { code: `const ALLOWED = new Map([["image/png", ".png"], ["image/jpeg", ".jpg"], ["application/pdf", ".pdf"]]);

function validateUpload(file) {
  const errors = [];
  if (!ALLOWED.has(file.type)) errors.push("Unsupported file type");
  if (file.size > 5 * 1024 * 1024) errors.push("File is larger than 5 MB");
  if (/[\\\\/]/.test(file.name)) errors.push("Invalid file name");
  return { valid: errors.length === 0, errors, extension: ALLOWED.get(file.type) };
}

console.log(validateUpload({ name: "photo.png", type: "image/png", size: 1024 }));
console.log(validateUpload({ name: "../evil.sh", type: "text/plain", size: 10 }).errors);`, explanation: ["The type is checked against an allow-list.", "The size limit protects storage and memory.", "Path separators in the name are rejected."] },
      mistake: { title: "Trusting the client-supplied MIME type", body: "A client can claim any type. Check the file signature for sensitive use." },
      checks: [mcq("Why store uploads with random names?", ["To save space", "To prevent path traversal and collisions and to avoid executing user-chosen names", "To speed up downloads", "To compress them"], 1, "Random names avoid traversal, collisions and predictable URLs.", "Never trust the filename."), tf("The MIME type sent by the client is proof of the file's real type.", false, "It is only a hint; the client can send anything. Check the file signature when it matters.", "A hint, not proof.")],
    }),
    topic("unauthorised-access", "Unauthorised access", "Prevent users from reaching data and actions that are not theirs.", {
      objectives: ["Enforce authorisation per request", "Check ownership in the service", "Avoid insecure direct object references"],
      text: [
        "**Unauthorised access** happens when a user reads or changes data they should not: another student's grades, an admin endpoint, a file belonging to someone else. The cause is usually a missing check or a check that trusts client input. An **insecure direct object reference (IDOR)** is the classic case: changing `/students/3` to `/students/4` and seeing the other record.",
        "Authorise every request against the authenticated user, check ownership where the data belongs to a user, use unpredictable identifiers where appropriate and never rely on the client to hide ids.",
      ],
      code: { code: `function canReadGrade(user, grade) {
  if (!user) return false;
  if (user.role === "admin") return true;
  if (user.role === "teacher") return grade.teacherId === user.id;
  return grade.studentId === user.id;
}
console.log(canReadGrade({ id: 1, role: "student" }, { studentId: 1, teacherId: 9 }));
console.log(canReadGrade({ id: 2, role: "student" }, { studentId: 1, teacherId: 9 }));`, explanation: ["The check uses the authenticated user, never a client-supplied id.", "Each role has its own rule.", "Ownership is compared with the loaded resource."] },
      mistake: { title: "Checking the id in the URL against a client-sent user id", body: "The client can send any id. Compare with the server-side session user." },
      checks: [mcq("What is an IDOR?", ["A slow query", "Accessing another user's record by changing an id in the request", "A type of XSS", "A rate limit bypass"], 1, "An insecure direct object reference exposes records when ids are changed.", "Changing the id."), tf("Ownership checks belong in the service layer where the resource is loaded.", true, "The check needs the resource, so it happens where the resource is fetched.", "Check where data is loaded.")],
    }),
    topic("dependency-vulnerabilities", "Dependency vulnerabilities", "Keep third-party code from becoming your weakest link.", {
      objectives: ["Run audits regularly", "Update in small steps", "Review new packages"],
      text: [
        "Most of your application is code you did not write. Vulnerabilities in dependencies are disclosed constantly, and automated scanners find them quickly. Run `npm audit` in CI, update dependencies regularly in small steps, and review new packages before adding them (maintenance, downloads, dependencies, licence).",
        "Remove packages you no longer use. Prefer well-maintained packages with few dependencies, and be careful with packages that run install scripts or request network access at install time.",
      ],
      code: { language: "bash", code: `$ npm audit --omit=dev
$ npm outdated
$ npm ls --depth=0`, explanation: ["audit --omit=dev checks production dependencies.", "outdated shows available updates.", "ls shows what is actually installed."], runnable: false },
      mistake: { title: "Ignoring audit warnings for years", body: "Small, regular updates are easy; a five-year jump is a project in itself." },
      checks: [mcq("How often should dependencies be audited and updated?", ["Never", "Regularly, in small steps, with tests", "Only when something breaks", "Once a year"], 1, "Frequent small updates keep risk low and are easy to test.", "Little and often."), tf("A package with no recent releases and few downloads is a safe choice.", false, "It is unmaintained and less reviewed; prefer actively maintained packages.", "Maintenance matters.")],
    }),
    topic("error-handling-security", "Error handling", "Report failures without revealing how the system works.", {
      objectives: ["Return safe error messages", "Log details on the server", "Handle unexpected failures"],
      text: [
        "Errors are for two audiences. The client needs a code and a short message; the developer needs the full error, stack and context in the logs. Return the first, record the second. Never send stack traces, SQL, file paths or library versions to clients in production.",
        "Catch errors where you can do something useful and let the rest reach a central error handler. An unhandled error must not crash the process: Express error middleware and process-level handlers (`uncaughtException`, `unhandledRejection`) should log and, for servers, shut down gracefully.",
      ],
      code: { code: `function toClientError(error, isProduction) {
  const status = error.status ?? 500;
  if (status >= 500) console.error("[error]", error);
  return {
    status,
    body: { error: { code: error.code ?? "INTERNAL_ERROR", message: status >= 500 && isProduction ? "Something went wrong" : error.message } },
  };
}

console.log(toClientError(Object.assign(new Error("connection refused to db"), { code: "DB_DOWN" }), true));`, explanation: ["The server logs the full error.", "The client receives a generic message for 5xx errors.", "4xx errors keep their helpful message."] },
      mistake: { title: "Swallowing errors with empty catch blocks", body: "The failure disappears and the system limps on with bad data. Log it and decide explicitly." },
      checks: [mcq("What may a production error response include?", ["A stack trace", "A code and a short message", "The SQL query", "File paths"], 1, "Only a code and a short message; details go to the logs.", "Minimal information."), tf("An unhandled promise rejection should be ignored.", false, "It should be logged and handled; in modern Node.js it can terminate the process.", "Handle rejections.")],
    }),
    topic("owasp-security-fundamentals", "OWASP security fundamentals", "A checklist for the most common web application risks.", {
      objectives: ["Name the main OWASP risks", "Map defences to risks", "Keep learning"],
      text: [
        "The **OWASP Top Ten** lists the most critical web application security risks: broken access control, cryptographic failures, injection, insecure design, security misconfiguration, vulnerable and outdated components, identification and authentication failures, software and data integrity failures, security logging and monitoring failures, and server-side request forgery.",
        "Most of this module maps directly to that list: access control (authorisation, IDOR), cryptographic failures (password hashing, secrets), injection (SQL, XSS), misconfiguration (headers, CORS, environment), components (audits), authentication (sessions, tokens) and logging (safe errors). Use the list as a review checklist before every release.",
      ],
      diagram: { kind: "layers", title: "Defence in depth", nodes: [{ label: "Design", note: "least privilege, deny by default", tone: "accent" }, { label: "Code", note: "validation, parameterisation, escaping" }, { label: "Configuration", note: "headers, CORS, secrets", tone: "good" }, { label: "Operations", note: "audits, logs, updates", tone: "warn" }] },
      code: { code: `const checklist = [
  "Every endpoint has an explicit access rule",
  "All input is validated on the server",
  "All SQL uses parameters",
  "All output is escaped for its context",
  "Passwords use Argon2id or bcrypt",
  "Secrets come from the environment",
  "Security headers are set",
  "Dependencies are audited",
  "Errors do not leak internals",
];
console.log(checklist.map((item, i) => \`\${i + 1}. \${item}\`).join("\\n"));`, explanation: ["The checklist is short enough to review on every release.", "Each item maps to a risk in the OWASP Top Ten.", "Security is a habit, not a one-off task."] },
      mistake: { title: "Treating security as a final step", body: "Security decisions are made in design, code review and configuration. A last-minute review finds problems that are expensive to fix." },
      checks: [mcq("What is the OWASP Top Ten?", ["A ranking of programming languages", "A list of the most critical web application security risks", "A database standard", "A CSS framework"], 1, "OWASP publishes the most critical web application security risks.", "A risk list."), tf("Broken access control is at the top of the OWASP list.", true, "Broken access control has been the number one risk in recent editions.", "Access control first.")],
    }),
  ],
  practical: topic("secure-an-existing-api", "Practical: Secure an existing API against common vulnerabilities", "Add validation, output escaping and rate limiting to an unsafe API.", {
    objectives: ["Validate and reject bad input", "Escape values placed in HTML", "Enforce a rate limit and return 429"],
    text: [
      "This practical takes an unsafe endpoint and makes it safe. The endpoint accepts a student submission and returns an HTML confirmation. In its current form it trusts everything: the name is placed straight into HTML, the score is not validated and nothing limits how often it can be called.",
      "Implement three functions: `validateSubmission(input)` returning `{ valid, errors, value }`, `renderConfirmation(student)` returning escaped HTML, and `createSecureHandler(limit, windowMs)` returning a handler that rate limits, validates, responds 400 on invalid input, 429 when limited, and 201 with escaped HTML on success.",
    ],
    code: { code: `// Unsafe: name goes straight into HTML, nothing is validated or limited
function unsafeHandler(input) {
  return { status: 201, body: \`<p>Added \${input.name}</p>\` };
}`, explanation: ["An attacker can inject a script tag through the name.", "Invalid scores are accepted.", "The endpoint can be called without limit."] },
    steps: [
      { title: "Validate", body: "name must be a string of 2 to 60 characters; score a number from 0 to 100." },
      { title: "Escape", body: "Every value placed in HTML is escaped." },
      { title: "Limit", body: "Track calls per key and return 429 with Retry-After when the limit is exceeded." },
    ],
    checks: [mcq("Why escape the name in the confirmation HTML?", ["To make it shorter", "Because the name is untrusted and could contain a script tag", "To validate it", "To encrypt it"], 1, "Untrusted values placed in HTML can run as scripts unless escaped.", "XSS defence.")],
    exercise: ex("m10-secure-api", "Secure an API endpoint", "build", "Implement three functions. `validateSubmission(input)` returns `{ valid: true, errors: [], value: { name, score } }` for a valid input, where name is a string that trims to between 2 and 60 characters and score is a number from 0 to 100; otherwise it returns `{ valid: false, errors: [...] }` with messages `name must be 2 to 60 characters` and `score must be a number from 0 to 100` as applicable. `renderConfirmation(student)` returns the string `<p>Added NAME with score SCORE</p>` where NAME is the name with the characters & < > \" ' escaped as &amp; &lt; &gt; &quot; &#39; and SCORE is the numeric score. `createSecureHandler(limit, windowMs)` returns `handler(key, input, now)` that returns `{ status: 429, headers: { 'retry-after': seconds }, body: { error: 'Too many requests' } }` when the key has already made `limit` calls within the window, `{ status: 400, body: { error: errors } }` for invalid input, and `{ status: 201, headers: { 'content-type': 'text/html' }, body: renderConfirmation(value) }` on success. Count a call only when it is not rate limited.", `function validateSubmission(input) {
  // Return { valid, errors, value }
}

function renderConfirmation(student) {
  // Return escaped HTML
}

function createSecureHandler(limit, windowMs) {
  const hits = new Map();
  return function handler(key, input, now = Date.now()) {
    // Rate limit, validate, respond
  };
}

const handler = createSecureHandler(2, 60000);
console.log(handler("ip1", { name: "Ada", score: 92 }, 0));`, `function validateSubmission(input) {
  const errors = [];
  const name = typeof input?.name === "string" ? input.name.trim() : "";
  const score = input?.score;
  if (name.length < 2 || name.length > 60) errors.push("name must be 2 to 60 characters");
  if (typeof score !== "number" || Number.isNaN(score) || score < 0 || score > 100) {
    errors.push("score must be a number from 0 to 100");
  }
  return errors.length ? { valid: false, errors } : { valid: true, errors, value: { name, score } };
}

function renderConfirmation(student) {
  const escaped = String(student.name).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[c]));
  return \`<p>Added \${escaped} with score \${student.score}</p>\`;
}

function createSecureHandler(limit, windowMs) {
  const hits = new Map();
  return function handler(key, input, now = Date.now()) {
    const bucket = hits.get(key);
    if (bucket && bucket.resetAt > now && bucket.count >= limit) {
      return {
        status: 429,
        headers: { "retry-after": String(Math.ceil((bucket.resetAt - now) / 1000)) },
        body: { error: "Too many requests" },
      };
    }
    if (!bucket || bucket.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
    } else {
      bucket.count += 1;
    }
    const result = validateSubmission(input);
    if (!result.valid) return { status: 400, body: { error: result.errors } };
    return { status: 201, headers: { "content-type": "text/html" }, body: renderConfirmation(result.value) };
  };
}

const handler = createSecureHandler(2, 60000);
console.log(handler("ip1", { name: "Ada", score: 92 }, 0));`, [
      test("accepts a valid submission", "validateSubmission({ name: 'Ada', score: 92 })", { valid: true, errors: [], value: { name: "Ada", score: 92 } }),
      test("trims the name", "validateSubmission({ name: '  Ada  ', score: 50 }).value.name", "Ada"),
      test("rejects a short name", "validateSubmission({ name: 'A', score: 50 }).errors", ["name must be 2 to 60 characters"]),
      test("rejects an out-of-range score", "validateSubmission({ name: 'Ada', score: 200 }).errors", ["score must be a number from 0 to 100"]),
      test("reports both problems", "validateSubmission({ name: '', score: 'x' }).errors.length", 2),
      test("escapes HTML in the confirmation", "renderConfirmation({ name: '<script>', score: 10 })", "<p>Added &lt;script&gt; with score 10</p>"),
      test("escapes quotes and ampersands", "renderConfirmation({ name: `A&B\"'`, score: 1 })", "<p>Added A&amp;B&quot;&#39; with score 1</p>"),
      test("handler returns 201", "(() => { const h = createSecureHandler(5, 1000); return h('a', { name: 'Ada', score: 90 }, 0).status; })()", 201),
      test("handler returns 400 for invalid input", "(() => { const h = createSecureHandler(5, 1000); return h('a', { name: 'A' }, 0).status; })()", 400),
      test("handler rate limits", "(() => { const h = createSecureHandler(1, 1000); h('a', { name: 'Ada', score: 1 }, 0); return h('a', { name: 'Ada', score: 1 }, 10).status; })()", 429),
      test("rate limit response has retry-after", "(() => { const h = createSecureHandler(1, 1000); h('a', { name: 'Ada', score: 1 }, 0); return h('a', { name: 'Ada', score: 1 }, 500).headers['retry-after']; })()", "1"),
      test("rate limit resets after the window", "(() => { const h = createSecureHandler(1, 1000); h('a', { name: 'Ada', score: 1 }, 0); return h('a', { name: 'Ada', score: 1 }, 2000).status; })()", 201),
      test("keys are independent", "(() => { const h = createSecureHandler(1, 1000); h('a', { name: 'Ada', score: 1 }, 0); return h('b', { name: 'Ada', score: 1 }, 0).status; })()", 201),
    ], [
      "Trim the name first, then check its length.",
      "Use a replacement map for the five HTML characters.",
      "Store a bucket per key with a count and a reset time.",
      "Check the limit before counting the new call.",
    ], "Validation, escaping and rate limiting are the three cheapest defences in this module, and together they stop the most common attacks against a public endpoint.", 70),
    minutes: 50,
    quest: { title: "The Unlocked Doors", briefing: ["Security Headquarters has been breached. The front door accepts any input, prints it straight onto the wall and never says no.", "Lock it down: validate what comes in, escape what goes out and limit how often anyone can knock."], success: "The doors hold, the logs are clean and the inspectors can sleep again.", failHint: "Check the escaping table and make sure the rate limit counts only successful calls." },
  }),
  assessment: {
    title: "API Validation and Security Assessment",
    passScore: 70,
    questions: [
      mcq("What is the primary defence against SQL injection?", ["Escaping quotes", "Parameterised queries", "HTTPS", "Input length limits"], 1, "Parameters keep data separate from SQL code.", "Separate data from code."),
      mcq("What does HttpOnly protect against?", ["CSRF", "JavaScript reading the session cookie during XSS", "SQL injection", "Rate limit bypass"], 1, "An HttpOnly cookie cannot be read by injected scripts.", "Script access to cookies."),
      mcq("Which cookie attribute mitigates CSRF?", ["HttpOnly", "SameSite", "Secure", "Path"], 1, "SameSite limits cross-site cookie sending.", "Cross-site control."),
      mcq("What should a rate-limited request return?", ["400", "429 with Retry-After", "503", "403"], 1, "429 Too Many Requests with Retry-After.", "Too many requests."),
      mcq("Which header restricts where scripts may load from?", ["X-Frame-Options", "Content-Security-Policy", "Referrer-Policy", "ETag"], 1, "CSP defines allowed sources for scripts and other resources.", "The policy header."),
      mcq("What is an IDOR?", ["A slow query", "Accessing another user's record by changing an id", "A type of XSS", "A rate limit"], 1, "Insecure direct object references expose records when ids are changed.", "Changing the id."),
      mcq("Where should a third-party API key live?", ["In client code", "In a server-side environment variable", "In the URL", "In a cookie"], 1, "Server-side environment variables keep keys out of the browser.", "Server only."),
      mcq("What may a production 500 response include?", ["A stack trace", "A generic message and a code", "The SQL query", "File paths"], 1, "Only a generic message; details go to the server logs.", "Minimal information."),
      tf("CORS protects an API from requests made with curl.", false, "CORS is enforced by browsers only.", "Browsers only."),
      order("Arrange these defences from the request inward.", ["Rate limit the endpoint", "Validate the input", "Parameterise the query", "Escape the output"], [0, 1, 2, 3], "Limit, validate, query safely, then escape what is returned.", "Each layer protects the next."),
      mcq("Why must uploaded file names never be trusted?", ["They may be too long", "They can contain path traversal or executable names", "They slow the server", "They break JSON"], 1, "A name such as ../../etc/passwd can escape the upload folder.", "Path traversal."),
    ],
  },
};
