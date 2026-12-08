import { ex, mcq, order, predict, test, tf, topic, type ModuleSpec } from "./author.ts";

export const module12: ModuleSpec = {
  slug: "advanced-backend-development",
  title: "Advanced Backend Development",
  description:
    "Add the features real applications need: file uploads, email, pagination, filtering, sorting, search, aggregation, third-party APIs, payments, background jobs, scheduling, logging, WebSockets, caching with Redis and PDF generation.",
  order: 12,
  region: {
    slug: "advanced-engineering-zone",
    name: "Advanced Engineering Zone",
    tagline: "Everything a production application needs beyond the basics.",
    theme: { ground: "#4f5d4a", groundAlt: "#44513f", path: "#d4dcc8", accent: "#f2a65a", water: "#2f6f8f", prop: "pipes" },
    mentor: { name: "Chief Pip", role: "Systems Engineer", color: "#6b8f3a" },
    world: { x: 0.14, y: 0.22 },
  },
  topics: [
    topic("file-uploads", "File uploads", "Receive files safely and store them where they cannot be executed.", {
      objectives: ["Accept multipart uploads", "Validate type and size", "Store files safely"],
      text: [
        "File uploads arrive as `multipart/form-data`, which the server parses into fields and files. Always enforce a size limit, check the declared type and extension against an allow-list, verify the real content where it matters, and store files outside the web root with random names.",
        "Decide early where files live: on the server's disk for small applications, or in object storage (S3, Cloudflare R2, Azure Blob) for anything that must scale. Serve files through a controlled route or a CDN, never by exposing the upload folder as static content.",
      ],
      code: { code: `// The shape of a validated upload
function acceptUpload(file) {
  const allowed = ["image/png", "image/jpeg", "application/pdf"];
  if (!allowed.includes(file.mimetype)) return { ok: false, error: "Unsupported type" };
  if (file.size > 5 * 1024 * 1024) return { ok: false, error: "File too large" };
  const key = \`uploads/\${Date.now()}-\${Math.random().toString(36).slice(2)}\`;
  return { ok: true, key };
}
console.log(acceptUpload({ mimetype: "image/png", size: 2048 }));`, explanation: ["The allow-list rejects anything unexpected.", "The size limit protects memory and storage.", "A random key avoids collisions and traversal."] },
      mistake: { title: "Serving the uploads folder as static content", body: "An uploaded HTML or script file could run in the browser. Serve uploads through a route that sets safe headers." },
      checks: [mcq("Which content type do browsers use for file uploads?", ["application/json", "multipart/form-data", "application/x-www-form-urlencoded", "text/plain"], 1, "File uploads use multipart/form-data.", "Multipart."), mcq("Why store uploads with random names?", ["To save space", "To avoid collisions, traversal and predictable URLs", "To compress them", "To validate them"], 1, "Random names prevent path traversal and collisions.", "Never trust the filename.")],
    }),
    topic("multer", "Multer", "The standard Express middleware for multipart uploads.", {
      objectives: ["Configure multer", "Set size and type limits", "Handle upload errors"],
      text: [
        "**Multer** is the Express middleware for `multipart/form-data`. It parses the request and puts text fields on `req.body` and files on `req.file` (single) or `req.files` (multiple). Configure `limits: { fileSize }`, a `fileFilter` that checks the type, and a storage engine (memory or disk).",
        "Handle Multer errors in the error middleware: `LIMIT_FILE_SIZE` should return 413 and an unsupported type should return 400. Never store the original filename as the path.",
      ],
      code: { code: `const multer = require("multer");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    const allowed = ["image/png", "image/jpeg", "application/pdf"];
    cb(allowed.includes(file.mimetype) ? null : new Error("Unsupported type"), allowed.includes(file.mimetype));
  },
});

app.post("/api/avatar", requireAuth, upload.single("avatar"), (req, res) => {
  res.status(201).json({ size: req.file.size });
});`, explanation: ["memoryStorage keeps the file in memory for validation before upload to object storage.", "limits cap the size and number of files.", "fileFilter rejects unsupported types.", "The route runs only after the upload is parsed."], runnable: false },
      mistake: { title: "Using disk storage with the original filename", body: "A filename such as ../../app.js can escape the folder. Generate your own names." },
      checks: [mcq("Where does multer put a single uploaded file?", ["req.body.file", "req.file", "req.files[0] only", "req.upload"], 1, "upload.single('field') puts the file on req.file.", "req.file."), tf("Multer errors should be handled in the error middleware.", true, "Size and type errors must produce 413 or 400 responses, not 500.", "Map errors to status codes.")],
    }),
    topic("image-and-document-storage", "Image and document storage", "Store, name and serve media files reliably.", {
      objectives: ["Choose a storage strategy", "Store metadata in the database", "Serve files safely"],
      text: [
        "Store file metadata (owner, original name, content type, size, storage key, created at) in the database, and the bytes in object storage or on disk. This lets you list, search, authorise and delete files without listing directories, and keeps the database small.",
        "Serve images with a cacheable URL and documents with `Content-Disposition: attachment` when they should be downloaded rather than rendered. Generate thumbnails asynchronously for large images.",
      ],
      code: { code: `// The record stored for each file
const fileRecord = {
  id: 42,
  ownerId: 7,
  originalName: "transcript.pdf",
  contentType: "application/pdf",
  size: 182_400,
  storageKey: "uploads/2025/05/9f2c-transcript.pdf",
  createdAt: "2025-05-01T10:00:00Z",
};
console.log(Object.keys(fileRecord).join(", "));`, explanation: ["The database holds metadata; the bytes live in storage.", "storageKey points to the object.", "ownerId supports authorisation checks."] },
      mistake: { title: "Storing file bytes in the database", body: "It bloats backups and slows queries. Store bytes in object storage and metadata in the database." },
      checks: [mcq("What should be stored in the database for a file?", ["The bytes", "Metadata such as owner, name, type, size and storage key", "Nothing", "The URL only"], 1, "Metadata supports listing, searching and authorisation; bytes belong in storage.", "Metadata in the database."), mcq("Which header makes a browser download a file instead of displaying it?", ["Content-Type", "Content-Disposition: attachment", "Cache-Control", "ETag"], 1, "Content-Disposition: attachment forces a download.", "Attachment.")],
    }),
    topic("cloud-storage-concepts", "Cloud storage concepts", "Object storage, signed URLs and CDNs.", {
      objectives: ["Describe object storage", "Use signed URLs", "Understand CDNs"],
      text: [
        "**Object storage** (Amazon S3, Cloudflare R2, Azure Blob Storage) stores files as objects in buckets, accessible over HTTP. It is durable, cheap and scalable, and it removes file handling from your server. Your API keeps the metadata and issues **signed URLs**: temporary, signed links that grant access to one object for a limited time.",
        "A **CDN** caches files at edge locations close to users. Upload through your server (or directly from the browser with a signed upload URL), then serve through the CDN with a long cache lifetime.",
      ],
      diagram: { kind: "flow", title: "Upload and serve", nodes: [{ label: "Client", note: "requests an upload URL", tone: "accent" }, { label: "API", note: "issues a signed URL" }, { label: "Object storage", note: "stores the file", tone: "good" }, { label: "CDN", note: "serves it to users", tone: "warn" }] },
      code: { code: `// What a signed URL flow looks like
const plan = {
  step1: "Client asks the API for an upload URL",
  step2: "API checks permission and returns a signed URL valid for 5 minutes",
  step3: "Client uploads directly to object storage",
  step4: "Client tells the API the upload is complete; the API saves metadata",
  step5: "Users download through a CDN URL or a short-lived signed URL",
};
console.log(Object.values(plan).join("\\n"));`, explanation: ["The file never passes through the API server.", "Signed URLs limit access in time and scope.", "The API keeps the metadata and the authorisation."] },
      mistake: { title: "Making buckets public", body: "Public buckets leak private files. Use signed URLs and keep the bucket private." },
      checks: [mcq("What is a signed URL?", ["A public link", "A temporary link granting access to one object for a limited time", "A password", "A CDN"], 1, "Signed URLs authorise access to a specific object until they expire.", "Temporary access."), tf("A CDN caches content close to users.", true, "Edge locations reduce latency for static files.", "Closer to users.")],
    }),
    topic("nodemailer", "Nodemailer", "Send email from Node.js.", {
      objectives: ["Configure a transporter", "Send an email", "Handle errors and retries"],
      text: [
        "**Nodemailer** is the standard library for sending email from Node.js. Create a transporter with your SMTP credentials (from environment variables), then call `transporter.sendMail({ from, to, subject, text, html })`. Use a transactional email provider (Postmark, SendGrid, Mailgun, Resend) rather than a personal mailbox.",
        "Send email asynchronously (a background job) so a slow provider does not block the request, log the result, and never include secrets in emails. In development, use a sandbox such as Mailtrap or a provider's test mode so no real messages are sent.",
      ],
      code: { code: `const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: 587,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
});

async function sendWelcome(to, name) {
  return transporter.sendMail({
    from: "Runtime Academy <no-reply@example.edu>",
    to,
    subject: "Welcome to Runtime Academy",
    text: \`Hello \${name}, your account is ready.\`,
  });
}`, explanation: ["Credentials come from the environment.", "sendMail returns a promise with the delivery result.", "The text version is required for accessibility and spam filters."], runnable: false },
      mistake: { title: "Sending email inside the request handler", body: "A slow provider delays the response and a failure breaks the request. Queue it as a background job." },
      checks: [mcq("Why send email in a background job?", ["To use less code", "So a slow or failing provider does not delay or break the request", "To avoid SMTP", "To bypass spam filters"], 1, "Email is slow and can fail; queue it so the request stays fast and reliable.", "Decouple from the request."), tf("Development should use a sandbox email service.", true, "A sandbox prevents accidental emails to real addresses.", "No real emails in development.")],
    }),
    topic("email-notifications", "Email notifications", "Design notification emails users actually read.", {
      objectives: ["Write clear transactional emails", "Use templates", "Respect preferences"],
      text: [
        "Notification emails should be short, specific and useful: a clear subject, the fact that matters, a single call to action and a plain-text version. Use templates with variables so wording stays consistent, and include an unsubscribe link for non-essential messages.",
        "Respect user preferences (which notifications they want) and rate limits (do not send the same alert ten times). Record what was sent and when, so support can answer questions.",
      ],
      code: { code: `function renderGradeEmail({ name, course, score }) {
  return {
    subject: \`Your \${course} result is ready\`,
    text: \`Hello \${name},\\n\\nYour result for \${course} is \${score}%.\\n\\nView it at https://app.example.edu/grades\\n\`,
  };
}
console.log(renderGradeEmail({ name: "Ada", course: "Node.js", score: 92 }).subject);`, explanation: ["The subject says what happened.", "The text states the fact and the next step.", "The URL points to the relevant page."] },
      mistake: { title: "Sending HTML-only emails", body: "Some clients block HTML, and spam filters penalise it. Always include a plain-text version." },
      checks: [mcq("What should every transactional email include?", ["A long newsletter", "A clear subject, the key fact, one action and a plain-text version", "Attachments", "A survey"], 1, "Clarity, one action and a text version make emails useful and deliverable.", "Clear and specific."), tf("Non-essential emails should include an unsubscribe link.", true, "Users must be able to opt out of notifications they do not want.", "Respect preferences.")],
    }),
    topic("password-reset-emails", "Password reset emails", "Send reset links that are safe and easy to use.", {
      objectives: ["Compose a reset email", "Link to a token URL", "Avoid leaking information"],
      text: [
        "A reset email contains a link with the single-use token: `https://app.example.edu/reset?token=...`. The message should say how long the link is valid, that the request came from the account owner (or not), and what to do if the user did not request it. Never include the password itself.",
        "Respond to the reset request with the same message whether or not the account exists, so the endpoint cannot be used to discover accounts. Rate limit the endpoint and expire the token quickly.",
      ],
      code: { code: `function resetEmail({ name, token, minutes = 60 }) {
  return {
    subject: "Reset your Runtime Academy password",
    text: [
      \`Hello \${name},\`,
      "",
      "We received a request to reset your password.",
      \`Use this link within \${minutes} minutes: https://app.example.edu/reset?token=\${token}\`,
      "",
      "If you did not request this, you can ignore this email.",
    ].join("\\n"),
  };
}
console.log(resetEmail({ name: "Ada", token: "abc123" }).text.split("\\n")[3]);`, explanation: ["The link carries the token.", "The expiry is stated clearly.", "The message explains what to do if the request was not theirs."] },
      mistake: { title: "Sending a new password by email", body: "Email is not a secure channel. Send a reset link, never a password." },
      checks: [mcq("What should a reset email contain?", ["The new password", "A link with a single-use, expiring token", "The old password", "A security question"], 1, "A tokenised link lets the user choose a new password securely.", "Token link."), tf("The reset request response should be the same for known and unknown emails.", true, "A uniform response prevents account enumeration.", "Do not leak existence.")],
    }),
    topic("pagination", "Pagination", "Return large collections in pages.", {
      objectives: ["Implement offset and cursor pagination", "Return pagination metadata", "Validate page parameters"],
      text: [
        "**Pagination** returns a slice of a collection with metadata (`page`, `limit`, `total`, `totalPages`). Offset pagination uses `LIMIT ... OFFSET ...` and is simple and good for small data sets with page numbers. **Cursor pagination** uses a stable sort key (`WHERE id > :lastId ORDER BY id LIMIT n`) and scales to large tables without slow deep offsets.",
        "Clamp `limit` to a maximum, default to a sensible page size, and return the metadata the interface needs. Order by a unique column so pages do not skip or duplicate rows.",
      ],
      code: { code: `function paginate(items, page = 1, limit = 20) {
  const size = Math.min(100, Math.max(1, limit));
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / size));
  const current = Math.min(Math.max(1, page), totalPages);
  const start = (current - 1) * size;
  return { data: items.slice(start, start + size), page: current, limit: size, total, totalPages };
}
console.log(paginate([1, 2, 3, 4, 5], 2, 2));`, explanation: ["The limit is clamped between 1 and 100.", "The page is clamped to a valid range.", "The response includes everything a page control needs."] },
      mistake: { title: "Paginating without a stable order", body: "Without ORDER BY on a unique column, rows can appear on two pages or none." },
      checks: [mcq("Why must paginated queries have a stable ORDER BY?", ["For speed", "So rows are not skipped or duplicated between pages", "For caching", "For CORS"], 1, "A stable order guarantees that each row belongs to exactly one page.", "Consistent pages."), mcq("Which pagination scales best for very large tables?", ["Offset", "Cursor", "Random", "None"], 1, "Cursor pagination avoids the cost of skipping large offsets.", "Cursor-based.")],
    }),
    topic("filtering", "Filtering", "Let clients narrow a collection with query parameters.", {
      objectives: ["Implement filters safely", "Whitelist filterable fields", "Combine filters"],
      text: [
        "Filtering uses query parameters (`?city=Lagos&status=passed`). Map each allowed parameter to a column and an operator, validate the values, and build the WHERE clause with parameter placeholders. Never let the client choose column names directly.",
        "Combine filters with AND by default, support sorting and pagination alongside them, and document which fields are filterable. For complex filtering, consider a small query language (for example `filter[city]=Lagos`) with a strict parser.",
      ],
      code: { code: `function buildFilters(query, allowed) {
  const clauses = [];
  const values = [];
  for (const [key, value] of Object.entries(query)) {
    if (!allowed[key] || value === "" || value === undefined) continue;
    values.push(value);
    clauses.push(\`\${allowed[key]} = $\${values.length}\`);
  }
  return { where: clauses.length ? "WHERE " + clauses.join(" AND ") : "", values };
}

console.log(buildFilters({ city: "Lagos", hack: "x" }, { city: "city" }));`, explanation: ["Only allow-listed keys become conditions.", "Values are collected as parameters.", "Unknown parameters are ignored."] },
      mistake: { title: "Building a WHERE clause from arbitrary keys", body: "A client could filter on any column, including sensitive ones. Allow-list the filterable fields." },
      checks: [mcq("Why allow-list filterable fields?", ["For speed", "To prevent filtering on arbitrary or sensitive columns and to keep the API predictable", "For CORS", "To enable caching"], 1, "An allow-list keeps the API predictable and prevents data exposure.", "Predictable and safe."), tf("Filter values should be passed as query parameters to the SQL statement.", true, "Values must be parameterised to prevent injection.", "Parameterise values.")],
    }),
    topic("sorting", "Sorting", "Let clients order results by allowed fields.", {
      objectives: ["Implement sorting safely", "Map client input to columns", "Handle multi-column sorts"],
      text: [
        "Sorting uses `?sort=name` or `?sort=-score` (descending). Because column names cannot be parameterised, map the client's value to a fixed allow-list and build the ORDER BY from the mapped name. Reject unknown fields with 400.",
        "Always add a unique tiebreaker (such as the id) so that pagination stays stable. For text sorting, consider case-insensitive collation.",
      ],
      code: { code: `const SORTABLE = { name: "name", score: "score", created: "created_at" };

function buildOrder(sort) {
  if (!sort) return "ORDER BY id ASC";
  const direction = sort.startsWith("-") ? "DESC" : "ASC";
  const column = SORTABLE[sort.replace("-", "")];
  if (!column) return { error: "Unknown sort field" };
  return \`ORDER BY \${column} \${direction}, id ASC\`;
}
console.log(buildOrder("-score"), buildOrder("hacker"));`, explanation: ["A leading minus means descending.", "Unknown fields are rejected.", "The id tiebreaker keeps the order stable."] },
      mistake: { title: "Interpolating the sort field into SQL", body: "ORDER BY is an identifier position, so it cannot be parameterised. Use an allow-list." },
      checks: [mcq("Why can sort fields not be query parameters?", ["They are too long", "ORDER BY takes an identifier, not a value", "PostgreSQL does not support it", "For caching"], 1, "Column names are identifiers; only values can be parameters.", "Identifiers cannot be parameters."), tf("A unique tiebreaker column keeps sorted pages stable.", true, "Without it, rows with equal sort values can move between pages.", "Stable pagination.")],
    }),
    topic("search", "Search", "Find records by text.", {
      objectives: ["Use LIKE and ILIKE", "Understand full-text search", "Avoid slow leading-wildcard scans"],
      text: [
        "Simple search uses `ILIKE '%term%'` on one or two columns. It is easy but slow on large tables because a leading wildcard cannot use a B-tree index. For real search, use PostgreSQL full-text search (`to_tsvector`, `to_tsquery`, `ts_rank`) with a GIN index, or a dedicated search engine such as Meilisearch or Elasticsearch.",
        "Always parameterise the search term, escape `%` and `_` if they should be literal, and combine search with filters and pagination. Return results ranked by relevance.",
      ],
      code: { language: "sql", code: `-- Simple search (parameterised)
SELECT id, name FROM students
WHERE name ILIKE $1 OR email ILIKE $1
ORDER BY name LIMIT 20;

-- Full-text search with ranking
SELECT id, name, ts_rank(to_tsvector('english', name), plainto_tsquery($1)) AS rank
FROM students
WHERE to_tsvector('english', name) @@ plainto_tsquery($1)
ORDER BY rank DESC LIMIT 20;`, explanation: ["ILIKE performs a case-insensitive match.", "to_tsvector and plainto_tsquery handle word stemming.", "ts_rank orders results by relevance."] },
      mistake: { title: "Searching with a leading wildcard on a large table", body: "'%term%' cannot use a normal index. Use full-text search with a GIN index for real workloads." },
      checks: [mcq("Why is ILIKE '%term%' slow on large tables?", ["It is case-insensitive", "A leading wildcard prevents the use of a B-tree index", "It locks rows", "It is deprecated"], 1, "The index can only help when the pattern has a fixed prefix.", "No index for leading wildcards."), mcq("Which PostgreSQL feature provides ranked text search?", ["LIKE", "Full-text search with tsvector and GIN", "ORDER BY", "DISTINCT"], 1, "Full-text search with a GIN index supports stemming and ranking.", "tsvector.")],
    }),
    topic("aggregation", "Aggregation", "Summarise data with GROUP BY and aggregate functions.", {
      objectives: ["Use aggregate functions", "Group by one or more columns", "Filter groups with HAVING"],
      text: [
        "Aggregation answers questions such as 'how many students per city' and 'what is the average score per course'. `GROUP BY` forms groups, aggregate functions (`count`, `sum`, `avg`, `min`, `max`) summarise each group, and `HAVING` filters the groups. Every selected non-aggregated column must be in GROUP BY.",
        "Aggregations scan many rows and can be slow; index the grouping and joining columns, and consider materialised views or precomputed summary tables for dashboards that are read often.",
      ],
      code: { language: "sql", code: `SELECT c.title,
       count(*) AS enrolments,
       round(avg(e.score), 1) AS average,
       max(e.score) AS best
FROM courses c
JOIN enrollments e ON e.course_id = c.id
GROUP BY c.title
HAVING count(*) >= 3
ORDER BY average DESC;`, explanation: ["The join brings in the scores.", "GROUP BY forms one row per course.", "HAVING keeps courses with enough data.", "ORDER BY sorts by the computed average."] },
      mistake: { title: "Filtering aggregates with WHERE", body: "WHERE filters rows before grouping. To filter by count or average, use HAVING." },
      checks: [mcq("Which clause filters groups after aggregation?", ["WHERE", "HAVING", "ORDER BY", "LIMIT"], 1, "HAVING applies to groups; WHERE applies to rows.", "Groups use HAVING."), mcq("What does count(*) count?", ["Distinct values", "Rows in the group", "Non-null columns", "Tables"], 1, "count(*) counts rows, including those with NULLs.", "Rows.")],
    }),
    topic("third-party-apis", "Third-party APIs", "Integrate with external services safely and resiliently.", {
      objectives: ["Call an external API with timeouts", "Handle rate limits and retries", "Keep keys on the server"],
      text: [
        "Integrating an external API means dealing with network failures, timeouts, rate limits (429), authentication and changing responses. Set a timeout on every call, retry only idempotent requests with exponential backoff, and respect `Retry-After`. Keep API keys on the server and call the provider through your own endpoint so the browser never sees the key.",
        "Wrap each provider in a small client module that validates the response shape, maps errors to your own error types and logs failures. Cache responses that are expensive and slow-changing.",
      ],
      code: { code: `async function callProvider(url, options = {}, attempt = 0) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(5000) });
  if (response.status === 429 && attempt < 3) {
    const wait = Number(response.headers.get("retry-after") ?? 1) * 1000;
    await new Promise((r) => setTimeout(r, wait));
    return callProvider(url, options, attempt + 1);
  }
  if (!response.ok) throw new Error(\`Provider error: \${response.status}\`);
  return response.json();
}
console.log(typeof callProvider);`, explanation: ["A timeout prevents hanging requests.", "429 responses are retried after the indicated delay.", "Other errors are thrown for the caller to handle."] },
      mistake: { title: "Retrying non-idempotent requests", body: "Retrying a POST that timed out can charge a customer twice. Retry only safe requests, or use an idempotency key." },
      checks: [mcq("Why set a timeout on external calls?", ["To save memory", "So a hanging provider does not block your request forever", "To enable caching", "For CORS"], 1, "A timeout bounds how long your request can wait.", "Bound the wait."), mcq("Which requests are safe to retry automatically?", ["All POST requests", "Idempotent requests such as GET", "Payments", "File uploads"], 1, "Idempotent requests can be repeated without changing the outcome.", "Idempotent only.")],
    }),
    topic("payment-gateway-concepts", "Payment gateway concepts", "Understand how online payments work and what your server must do.", {
      objectives: ["Describe the payment flow", "Use webhooks for confirmation", "Handle idempotency and failures"],
      text: [
        "A payment flow: your server creates a payment intent with the provider (Stripe, Paystack, Flutterwave), the client completes payment with the provider (card details never touch your server), and the provider notifies you through a **webhook**. Treat the webhook as the source of truth, not the browser redirect, because users can close the tab.",
        "Verify webhook signatures, handle duplicate events with idempotency keys, and record the provider's event id so the same payment is never processed twice. Keep payment keys on the server and never trust amounts sent by the client.",
      ],
      diagram: { kind: "sequence", title: "Payment flow", nodes: [{ label: "Server", note: "creates a payment intent", tone: "accent" }, { label: "Client", note: "pays the provider directly" }, { label: "Provider", note: "sends a signed webhook", tone: "good" }, { label: "Server", note: "verifies signature, marks paid" }] },
      code: { code: `// What the webhook handler must do
const steps = [
  "Read the raw request body",
  "Verify the provider's signature",
  "Ignore events already processed (store the event id)",
  "Update the order or subscription status in a transaction",
  "Return 200 quickly; do heavy work in a job",
];
console.log(steps.join("\\n"));`, explanation: ["Signature verification proves the event came from the provider.", "Storing event ids prevents double processing.", "Returning quickly avoids provider retries."] },
      mistake: { title: "Marking an order paid because the browser returned to the success page", body: "The redirect can be faked or skipped. Trust the verified webhook." },
      checks: [mcq("Why verify webhook signatures?", ["For speed", "To prove the event really came from the provider", "To encrypt data", "To enable CORS"], 1, "The signature proves authenticity and prevents forged events.", "Authenticity."), mcq("What prevents a payment being processed twice?", ["A unique event id and idempotency handling", "A faster server", "HTTPS", "A shorter timeout"], 0, "Recording the event id and ignoring duplicates makes processing idempotent.", "Idempotency.")],
    }),
    topic("background-jobs", "Background jobs", "Move slow and unreliable work out of the request.", {
      objectives: ["Explain why jobs exist", "Use a queue and worker", "Handle retries and failures"],
      text: [
        "A **background job** is work that runs after the response is sent: sending email, resizing images, generating reports, calling slow APIs. Moving it to a queue keeps requests fast and lets you retry failures without affecting the user.",
        "A queue (BullMQ with Redis, or a database-backed queue) stores jobs; a worker process picks them up, runs them and reports success or failure. Configure retries with backoff, a dead-letter queue for jobs that keep failing, and idempotent handlers so a retry does not double-process.",
      ],
      diagram: { kind: "flow", title: "Queue and worker", nodes: [{ label: "API", note: "enqueues a job", tone: "accent" }, { label: "Queue", note: "Redis or database" }, { label: "Worker", note: "runs the job, retries on failure", tone: "good" }, { label: "Result", note: "email sent, file ready", tone: "warn" }] },
      code: { code: `// The contract of a job handler
async function sendWelcomeEmail(job) {
  const { userId, email } = job.data;
  const alreadySent = await db.sentEmails.find(userId, "welcome");
  if (alreadySent) return { skipped: true };   // idempotent
  await mailer.send(email, "Welcome");
  await db.sentEmails.insert(userId, "welcome");
  return { sent: true };
}
console.log(typeof sendWelcomeEmail);`, explanation: ["The handler checks whether the work was already done.", "It performs the side effect once.", "It records completion so a retry is harmless."] },
      mistake: { title: "Doing slow work inside the request handler", body: "Users wait, timeouts happen and a failure breaks the response. Enqueue it." },
      checks: [mcq("Why make job handlers idempotent?", ["For speed", "So a retry does not process the same work twice", "To avoid queues", "For CORS"], 1, "Jobs can be retried, so the handler must be safe to run again.", "Safe to repeat."), mcq("What happens to a job that keeps failing?", ["It is lost", "It is retried with backoff and then moved to a dead-letter queue", "It blocks the queue forever", "It restarts the server"], 1, "Retries with backoff, then a dead-letter queue for inspection.", "Retry then dead-letter.")],
    }),
    topic("scheduled-tasks", "Scheduled tasks", "Run work on a timetable.", {
      objectives: ["Schedule recurring jobs", "Avoid overlapping runs", "Handle failures and time zones"],
      text: [
        "**Scheduled tasks** run on a timetable: nightly reports, expiring tokens, sending reminders. Use a scheduler (node-cron, BullMQ repeatable jobs, or your platform's cron) and run it in a single process, or use a distributed lock so two servers do not run the same job at once.",
        "Store schedules in a time zone you control, log every run with its duration and outcome, and make the task safe to run twice (idempotent), because a restart can cause a duplicate run.",
      ],
      code: { code: `// A guarded scheduled task
let running = false;

async function nightlyReport() {
  if (running) return { skipped: true };
  running = true;
  const started = Date.now();
  try {
    await buildReport();
    return { ok: true, ms: Date.now() - started };
  } catch (error) {
    console.error("nightlyReport failed", error);
    return { ok: false };
  } finally {
    running = false;
  }
}
console.log(typeof nightlyReport);`, explanation: ["A guard prevents overlapping runs in one process.", "Duration and outcome are recorded.", "The flag is always released in finally."] },
      mistake: { title: "Running a cron job on every server", body: "With three servers the report runs three times. Use a distributed lock or a single scheduler." },
      checks: [mcq("How do you prevent two servers running the same scheduled job?", ["Run it faster", "Use a distributed lock or a single scheduler process", "Use a longer timeout", "Disable logging"], 1, "A lock or a single scheduler ensures one run per interval.", "One run per interval."), tf("Scheduled tasks should be safe to run twice.", true, "A restart or overlap can cause a duplicate run, so the task must be idempotent.", "Idempotent tasks.")],
    }),
    topic("logging", "Logging", "Record what the application did, in a form you can search.", {
      objectives: ["Use structured logging", "Log levels", "Avoid logging secrets"],
      text: [
        "**Structured logging** writes one JSON object per event with consistent fields: timestamp, level, message, request id, user id, route, duration. It can be searched, filtered and aggregated by log tools, unlike free-form text. Use a library such as pino or winston rather than bare `console.log`.",
        "Choose levels deliberately: `error` for failures that need attention, `warn` for unexpected but handled situations, `info` for important events (startup, completed jobs) and `debug` for development detail. Never log passwords, tokens, full card numbers or personal data you do not need.",
      ],
      code: { code: `const log = (level, message, fields = {}) =>
  console.log(JSON.stringify({ time: new Date().toISOString(), level, message, ...fields }));

log("info", "request completed", { method: "GET", route: "/api/students", status: 200, ms: 12 });
log("error", "database query failed", { error: "connection refused", retryIn: 1000 });`, explanation: ["Each entry is a JSON object with the same fields.", "Request logs include method, route, status and duration.", "Errors include the reason without leaking secrets."] },
      mistake: { title: "Logging whole request bodies", body: "They contain passwords and personal data. Log only the fields you need." },
      checks: [mcq("Why prefer structured logs over plain text?", ["They are shorter", "They can be searched, filtered and aggregated by tools", "They are encrypted", "They are faster to write"], 1, "Consistent fields make logs queryable.", "Searchable fields."), mcq("Which level fits an unexpected but handled situation?", ["error", "warn", "debug", "trace"], 1, "warn records something unusual that did not break the request.", "Warn.")],
    }),
    topic("websockets", "WebSockets", "A persistent two-way connection between client and server.", {
      objectives: ["Explain what WebSockets provide", "Know when to use them", "Handle connection lifecycle"],
      text: [
        "HTTP is request-response; a **WebSocket** is a long-lived, two-way connection that stays open, so the server can push messages to the client at any time. Use it for chat, live notifications, collaborative editing, live dashboards and games. It starts as an HTTP request and upgrades to the WebSocket protocol.",
        "WebSockets add state and complexity: you must handle disconnects, reconnects, authentication, message ordering and scaling (a load balancer needs sticky sessions or a shared message broker). For simple updates, server-sent events or polling are often enough.",
      ],
      diagram: { kind: "compare", title: "HTTP versus WebSocket", nodes: [{ label: "HTTP", note: "client asks, server answers", tone: "neutral" }, { label: "WebSocket", note: "open channel, either side can send", tone: "good" }] },
      code: { code: `// The lifecycle of a connection
const lifecycle = [
  "client sends an HTTP upgrade request",
  "server accepts and the connection stays open",
  "either side sends messages as frames",
  "ping/pong frames keep the connection alive",
  "the connection closes and the client reconnects",
];
console.log(lifecycle.join("\\n"));`, explanation: ["The connection begins as HTTP and is upgraded.", "Both sides can send messages at any time.", "Heartbeats detect dead connections."] },
      mistake: { title: "Using WebSockets for everything", body: "Most data is request-response. Use WebSockets only when the server must push updates." },
      checks: [mcq("What does a WebSocket provide that HTTP does not?", ["Encryption", "A persistent two-way channel so the server can push messages", "Larger payloads", "Caching"], 1, "The open channel lets either side send messages at any time.", "Two-way push."), mcq("Which lifecycle events must you handle?", ["Only messages", "Connect, message, error and close, plus reconnection", "Only errors", "Only close"], 1, "A robust client handles connect, message, error, close and reconnection.", "Full lifecycle.")],
    }),
    topic("socketio", "Socket.IO", "A library that adds rooms, events and fallbacks to WebSockets.", {
      objectives: ["Use Socket.IO events and rooms", "Authenticate connections", "Scale with an adapter"],
      text: [
        "**Socket.IO** builds on WebSockets and adds named events, rooms, automatic reconnection, acknowledgements and a long-polling fallback. The server emits events (`io.emit('message', data)`, `socket.to(room).emit(...)`) and clients listen with `socket.on('message', handler)`. Rooms group connections so a message can be sent to one class or one conversation.",
        "Authenticate the handshake with a token or session cookie before accepting the connection, and validate every incoming event. To run several servers, use the Redis adapter so rooms and events are shared across processes.",
      ],
      code: { code: `// The server-side shape of a chat room
function register(io, socket) {
  socket.on("join", (room) => {
    socket.join(room);
    socket.to(room).emit("joined", { user: socket.data.user.name });
  });
  socket.on("message", ({ room, text }) => {
    io.to(room).emit("message", { user: socket.data.user.name, text });
  });
  socket.on("disconnect", () => console.log("left", socket.id));
}
console.log(typeof register);`, explanation: ["join adds the connection to a room.", "socket.to(room) sends to everyone except the sender.", "io.to(room) sends to everyone in the room.", "disconnect cleans up."], runnable: false },
      mistake: { title: "Trusting events without authentication", body: "A socket connection is not automatically authorised. Verify the user in the handshake and validate every event." },
      checks: [mcq("What do rooms provide in Socket.IO?", ["Encryption", "A way to group connections and broadcast to a subset", "Database storage", "Rate limiting"], 1, "Rooms let you send events to a chosen group of connections.", "Grouped broadcast."), mcq("How do you scale Socket.IO across several servers?", ["Run one server only", "Use a shared adapter such as the Redis adapter", "Increase timeouts", "Disable rooms"], 1, "The Redis adapter shares rooms and events between processes.", "Shared adapter.")],
    }),
    topic("caching", "Caching", "Store expensive results so they can be reused.", {
      objectives: ["Explain caching and cache invalidation", "Choose what to cache", "Set TTLs and headers"],
      text: [
        "A **cache** stores the result of expensive work (a database query, a computed report, a remote API call) so the next request can be served quickly. Caches can live in memory in the process, in a shared store such as Redis, or in the browser through HTTP headers.",
        "The hard part is invalidation: decide how long an entry may live (TTL) and when to remove or refresh it (on write, or by version). Cache data that is read often and changes rarely; do not cache per-user data under a shared key. Measure before caching: a cache that is never hit only adds complexity.",
      ],
      diagram: { kind: "flow", title: "Read-through cache", nodes: [{ label: "Request", tone: "accent" }, { label: "Cache", note: "hit: return; miss: continue", tone: "good" }, { label: "Database", note: "fetch and store in cache", tone: "warn" }] },
      code: { code: `const cache = new Map();

function getCached(key, ttlMs, load) {
  const entry = cache.get(key);
  if (entry && entry.expiresAt > Date.now()) return entry.value;
  const value = load();
  cache.set(key, { value, expiresAt: Date.now() + ttlMs });
  return value;
}

let calls = 0;
const load = () => { calls += 1; return "report"; };
console.log(getCached("r", 1000, load), getCached("r", 1000, load), calls);`, explanation: ["The first call loads and stores the value.", "The second call returns the cached value.", "calls stays at 1, showing the load ran once."] },
      mistake: { title: "Caching without a TTL", body: "Entries never expire and the application serves stale data forever. Always set an expiry." },
      checks: [mcq("What is cache invalidation?", ["Clearing the whole cache", "Deciding when cached data is no longer valid and must be refreshed", "Compressing data", "Encrypting data"], 1, "Invalidation decides when to remove or refresh cached entries.", "When data goes stale."), mcq("Which data is a good caching candidate?", ["Data read often and changed rarely", "Data that changes on every request", "Secrets", "User passwords"], 0, "Frequently read, rarely changing data benefits most from caching.", "Read often, changes rarely.")],
    }),
    topic("redis", "Redis", "An in-memory data store used for caching, sessions and queues.", {
      objectives: ["Describe what Redis is", "Use common data structures", "Know common use cases"],
      text: [
        "**Redis** is an in-memory data structure store. It keeps keys with values that can be strings, hashes, lists, sets and sorted sets, and supports expiry per key. Because it is in memory, it is extremely fast, which makes it ideal for caches, session stores, rate-limit counters, queues and pub/sub.",
        "Redis is not a replacement for your database: data can be lost on restart unless persistence is configured. Use it for data that can be rebuilt, set TTLs, and keep the database as the source of truth.",
      ],
      code: { code: `// The operations a cache layer needs
const redisOps = {
  get: "GET key",
  set: "SET key value EX 60",
  delete: "DEL key",
  increment: "INCR counter",
  hash: "HSET user:1 name Ada",
};
console.log(Object.values(redisOps).join("\\n"));`, explanation: ["SET with EX stores a value with a 60-second expiry.", "INCR is ideal for rate-limit counters.", "Hashes group fields under one key."] },
      mistake: { title: "Using Redis as the only store", body: "It is in memory and can lose data. Keep the database as the source of truth." },
      checks: [mcq("What is Redis mainly used for?", ["Primary data storage", "Caching, sessions, counters and queues", "Serving HTML", "Compiling code"], 1, "Redis is an in-memory store used for caches, sessions, counters and queues.", "Fast, rebuildable data."), tf("Redis keys can have an expiry time.", true, "TTL per key is a core Redis feature and essential for caches.", "Expiry per key.")],
    }),
    topic("pdf-generation", "PDF generation", "Produce downloadable documents from application data.", {
      objectives: ["Choose a PDF approach", "Generate a document from data", "Stream or store the result"],
      text: [
        "PDF generation turns data into a fixed-layout document: invoices, transcripts, certificates, reports. Options include HTML-to-PDF services (render your own template in a headless browser), libraries such as pdfkit (programmatic drawing) or PDFKit-based templates, and cloud services.",
        "Generate PDFs in a background job when they are large or slow, store the result in object storage, and return a link. Design the template with print styles, embed fonts, and include a version and generation date so a document can be traced.",
      ],
      code: { code: `// The data a transcript template needs
function transcriptData(student, courses) {
  return {
    title: "Academic Transcript",
    student: student.name,
    issuedOn: new Date().toISOString().slice(0, 10),
    rows: courses.map((c) => ({ course: c.title, score: c.score })),
    average: courses.length ? Math.round(courses.reduce((s, c) => s + c.score, 0) / courses.length) : 0,
  };
}
console.log(transcriptData({ name: "Ada" }, [{ title: "Node.js", score: 92 }]));`, explanation: ["The template receives plain data, not database rows.", "The issue date makes the document traceable.", "The average is computed once."] },
      mistake: { title: "Generating a large PDF inside the request", body: "It can take seconds and time out. Generate in a background job and return a link." },
      checks: [mcq("Why generate large PDFs in a background job?", ["To save memory", "Because generation is slow and can time out the request", "To avoid templates", "For CORS"], 1, "Slow generation in a request leads to timeouts and a poor experience.", "Move slow work out of the request."), mcq("What should a generated document include for traceability?", ["A password", "A version and generation date", "The server path", "The user's token"], 1, "A version and date make it possible to trace which data produced the document.", "Traceability.")],
    }),
  ],
  practical: topic("add-real-world-features", "Practical: Add real-world features to the existing application", "Implement pagination, search, sorting and CSV export for a student list.", {
    objectives: ["Combine search, filters and sorting", "Paginate results with metadata", "Export the result as CSV"],
    text: [
      "This practical implements the query features every list endpoint needs: search, filter, sort, paginate and export. The functions are pure, so they can be used by an API handler or a background export job.",
      "The CSV export must escape values that contain commas, quotes or newlines, which is the detail that most implementations get wrong.",
    ],
    code: { code: `// A CSV cell with a comma must be quoted
toCsvCell("Lagos, Nigeria") // "Lagos, Nigeria"`, explanation: ["Values with commas, quotes or newlines are wrapped in quotes.", "Internal quotes are doubled.", "This is the RFC 4180 rule."] },
    steps: [
      { title: "Search and filter", body: "Match the search term against name and email, and filter by status." },
      { title: "Sort", body: "Sort by name ascending or score descending, with an id tiebreaker." },
      { title: "Paginate", body: "Return the page slice and metadata." },
      { title: "Export", body: "Build a CSV with a header row and escaped cells." },
    ],
    checks: [mcq("Why quote CSV cells that contain commas?", ["For readability", "So the comma is not treated as a column separator", "To compress the file", "To validate the data"], 1, "An unquoted comma would split the value into two columns.", "Protect the delimiter.")],
    exercise: ex("m12-list-features", "Search, sort, paginate and export", "build", "Implement five functions. `search(students, term)` returns students whose name or email contains the term, case-insensitively. `filterByStatus(students, status)` returns all students for 'all', those with score >= 60 for 'passed' and the rest for 'failed'. `sort(students, field)` returns a new array sorted by 'name' ascending or 'score' descending, with an ascending id tiebreaker; an unknown field returns the original order. `paginate(items, page, pageSize)` returns `{ items, page, limit, total, totalPages }` with limit at least 1 and at most 100 and page clamped to the valid range. `toCsv(students)` returns a CSV string with the header `id,name,email,score` and one row per student; a cell must be wrapped in double quotes with internal quotes doubled when it contains a comma, a quote or a newline.", `function search(students, term) {
  // Match name or email
}

function filterByStatus(students, status) {
  // all | passed | failed
}

function sort(students, field) {
  // name ascending, score descending, id tiebreaker
}

function paginate(items, page, pageSize) {
  // Return the page slice and metadata
}

function toCsv(students) {
  // Header plus escaped rows
}

const students = [
  { id: 1, name: "Ada", email: "ada@example.edu", score: 92 },
  { id: 2, name: "Ben", email: "ben@example.edu", score: 58 },
];
console.log(toCsv(students));
console.log(paginate(sort(search(students, ""), "score"), 1, 1));`, `function search(students, term) {
  const needle = String(term).toLowerCase();
  return students.filter((s) => s.name.toLowerCase().includes(needle) || s.email.toLowerCase().includes(needle));
}

function filterByStatus(students, status) {
  if (status === "passed") return students.filter((s) => s.score >= 60);
  if (status === "failed") return students.filter((s) => s.score < 60);
  return students;
}

function sort(students, field) {
  const copy = [...students];
  if (field === "name") copy.sort((a, b) => a.name.localeCompare(b.name) || a.id - b.id);
  else if (field === "score") copy.sort((a, b) => b.score - a.score || a.id - b.id);
  return copy;
}

function paginate(items, page, pageSize) {
  const limit = Math.min(100, Math.max(1, Math.floor(pageSize) || 1));
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const current = Math.min(Math.max(1, Math.floor(page) || 1), totalPages);
  const start = (current - 1) * limit;
  return { items: items.slice(start, start + limit), page: current, limit, total, totalPages };
}

function toCsv(students) {
  const cell = (value) => {
    const text = String(value);
    return /[",\\n]/.test(text) ? \`"\${text.replace(/"/g, '""')}"\` : text;
  };
  const rows = students.map((s) => [s.id, s.name, s.email, s.score].map(cell).join(","));
  return ["id,name,email,score", ...rows].join("\\n");
}

const students = [
  { id: 1, name: "Ada", email: "ada@example.edu", score: 92 },
  { id: 2, name: "Ben", email: "ben@example.edu", score: 58 },
];
console.log(toCsv(students));
console.log(paginate(sort(search(students, ""), "score"), 1, 1));`, [
      test("searches by name", "search([{name:'Ada',email:'a@x.io',score:1}], 'ad').length", 1),
      test("searches by email", "search([{name:'Ada',email:'ada@x.io',score:1}], 'X.IO').length", 1),
      test("search excludes non-matches", "search([{name:'Ada',email:'a@x.io',score:1}], 'zzz').length", 0),
      test("filters passed", "filterByStatus([{score:90},{score:40}], 'passed').length", 1),
      test("filters failed", "filterByStatus([{score:90},{score:40}], 'failed').length", 1),
      test("all returns everything", "filterByStatus([{score:90},{score:40}], 'all').length", 2),
      test("sorts by score descending", "sort([{id:1,name:'A',score:10},{id:2,name:'B',score:90}], 'score').map((s) => s.id)", [2, 1]),
      test("sorts by name", "sort([{id:1,name:'Cy',score:1},{id:2,name:'Ada',score:1}], 'name').map((s) => s.name)", ["Ada", "Cy"]),
      test("uses the id tiebreaker", "sort([{id:2,name:'A',score:5},{id:1,name:'A',score:5}], 'score').map((s) => s.id)", [1, 2]),
      test("unknown field keeps order", "sort([{id:2,score:1},{id:1,score:9}], 'hacker').map((s) => s.id)", [2, 1]),
      test("paginates", "paginate([1,2,3,4,5], 2, 2).items", [3, 4]),
      test("clamps the page", "paginate([1,2,3], 99, 2).page", 2),
      test("caps the limit", "paginate([1,2,3], 1, 9999).limit", 100),
      test("reports totals", "(() => { const p = paginate([1,2,3], 1, 2); return [p.total, p.totalPages]; })()", [3, 2]),
      test("csv header", "toCsv([])", "id,name,email,score"),
      test("csv rows", "toCsv([{id:1,name:'Ada',email:'a@x.io',score:92}])", "id,name,email,score\n1,Ada,a@x.io,92"),
      test("csv quotes a comma", "toCsv([{id:1,name:'Lagos, NG',email:'a@x.io',score:1}]).split('\\n')[1]", '1,"Lagos, NG",a@x.io,1'),
      test("csv doubles quotes", "toCsv([{id:1,name:'A\"B',email:'a@x.io',score:1}]).split('\\n')[1]", '1,"A""B",a@x.io,1'),
    ], [
      "Lower-case both sides before comparing.",
      "Use localeCompare for names and subtract for numbers; add the id as a tiebreaker.",
      "Clamp the limit to 1..100 and the page to 1..totalPages.",
      "In the CSV cell helper, test for comma, quote or newline and double the quotes.",
    ], "Search, filter, sort, paginate and export are the features that turn a working API into one people can actually use, and each one has a small detail that must be right.", 70),
    minutes: 50,
    quest: { title: "The Zone's Missing Controls", briefing: ["The machines in the zone work, but nobody can find anything. Lists are endless, unsearchable and cannot be exported.", "Add the controls: search, filter, sort, page and export. Then the engineers can finally do their jobs."], success: "Every list can be searched, sorted, paged and exported. The zone is productive again.", failHint: "Check the CSV escaping and the page clamping." },
  }),
  assessment: {
    title: "Advanced Backend Development Assessment",
    passScore: 70,
    questions: [
      mcq("Which middleware parses multipart uploads in Express?", ["morgan", "multer", "helmet", "cors"], 1, "Multer parses multipart/form-data and puts files on req.file.", "Multer."),
      mcq("Why send email in a background job?", ["To use less code", "So a slow or failing provider does not delay or break the request", "To avoid SMTP", "For CORS"], 1, "Queueing decouples email from the request.", "Decouple."),
      mcq("Which pagination scales best for very large tables?", ["Offset", "Cursor", "Random", "None"], 1, "Cursor pagination avoids the cost of deep offsets.", "Cursor-based."),
      mcq("Why can sort fields not be query parameters?", ["They are too long", "ORDER BY takes an identifier, not a value", "PostgreSQL does not support it", "For caching"], 1, "Identifiers cannot be parameterised; use an allow-list.", "Identifiers."),
      mcq("What makes a background job handler safe to retry?", ["It is fast", "It is idempotent", "It logs", "It uses a queue"], 1, "An idempotent handler can run twice without double-processing.", "Idempotent."),
      mcq("What should a webhook handler verify first?", ["The IP address", "The provider's signature", "The user agent", "The referrer"], 1, "Signature verification proves the event came from the provider.", "Signature."),
      mcq("Which level fits an unexpected but handled situation?", ["error", "warn", "debug", "fatal"], 1, "warn records something unusual that did not break the request.", "Warn."),
      mcq("What must a CSV cell containing a comma do?", ["Nothing", "Be wrapped in quotes", "Be removed", "Be replaced"], 1, "Quoting protects the delimiter.", "Quote it."),
      mcq("What does a WebSocket provide that HTTP does not?", ["Encryption", "A persistent two-way channel", "Larger payloads", "Caching"], 1, "Either side can send messages at any time.", "Two-way push."),
      tf("Redis should be the only data store for an application.", false, "Redis is in memory and can lose data; the database is the source of truth.", "Cache, not source of truth."),
      order("Arrange the steps of a signed-URL upload.", ["Client asks the API for an upload URL", "API checks permission and returns a signed URL", "Client uploads directly to object storage", "Client tells the API; the API stores metadata"], [0, 1, 2, 3], "Request, signed URL, direct upload, then metadata.", "The file bypasses the server."),
      mcq("Why must caches have a TTL?", ["To save memory", "So entries expire and stale data is not served forever", "For CORS", "To enable logging"], 1, "Without expiry, stale data can be served indefinitely.", "Avoid stale data."),
    ],
  },
};
