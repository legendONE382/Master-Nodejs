import { ex, mcq, order, predict, test, tf, topic, type ModuleSpec } from "./author.ts";

export const module09: ModuleSpec = {
  slug: "authentication-and-authorisation",
  title: "Authentication and Authorisation",
  description:
    "Identify users and control what they may do: registration, login, password hashing with bcrypt and Argon2, sessions, cookies, JWT, access and refresh tokens, middleware, protected routes, roles and permissions, password reset, email verification and secure cookies.",
  order: 9,
  region: {
    slug: "authentication-fortress",
    name: "Authentication Fortress",
    tagline: "Prove who you are, then prove what you may do.",
    theme: { ground: "#6b5a4a", groundAlt: "#5c4d40", path: "#d9cdbd", accent: "#ff7a6b", water: "#2f6f8f", prop: "rocks" },
    mentor: { name: "Warden Key", role: "Gatekeeper", color: "#a0522d" },
    world: { x: 0.82, y: 0.3 },
  },
  topics: [
    topic("authentication-vs-authorisation", "Authentication vs authorisation", "Two different questions: who are you, and what may you do?", {
      objectives: ["Define authentication and authorisation", "Map them to status codes", "Apply both on the server"],
      text: [
        "**Authentication** answers 'who are you?' by verifying credentials such as a password, a token or a fingerprint. **Authorisation** answers 'what may you do?' by checking whether the authenticated user has permission for the requested action. They happen in that order, and both must be enforced on the server.",
        "The status codes reflect the difference: 401 Unauthorized means the request is not authenticated (in practice, 'not logged in'), and 403 Forbidden means the user is known but not allowed. A logged-in student requesting an admin endpoint should receive 403.",
      ],
      diagram: { kind: "flow", title: "The two checks", nodes: [{ label: "Request", tone: "accent" }, { label: "Authenticate", note: "who? 401 if unknown", tone: "warn" }, { label: "Authorise", note: "allowed? 403 if not", tone: "good" }, { label: "Action" }] },
      code: { code: `function handle(req) {
  if (!req.user) return { status: 401, body: { error: "Not signed in" } };
  if (req.user.role !== "admin") return { status: 403, body: { error: "Forbidden" } };
  return { status: 200, body: { ok: true } };
}
console.log(handle({ user: null }));
console.log(handle({ user: { role: "student" } }));`, explanation: ["Authentication is checked first.", "Authorisation is checked second.", "Each failure has its own status code."] },
      mistake: { title: "Checking roles only in the interface", body: "A hidden button is not security. Every protected endpoint must check the user on the server." },
      checks: [mcq("What does authorisation decide?", ["Who the user is", "What the authenticated user is allowed to do", "How fast the request is", "Which database to use"], 1, "Authorisation checks permissions after authentication.", "Permissions."), mcq("Which status code should a logged-in student get when requesting an admin endpoint?", ["401", "403", "404", "200"], 1, "The user is authenticated but not allowed, so 403 Forbidden.", "Known but not allowed.")],
    }),
    topic("user-registration", "User registration", "Create accounts safely: validate, normalise, hash and handle duplicates.", {
      objectives: ["Validate registration input", "Normalise emails", "Avoid leaking account existence"],
      text: [
        "Registration accepts an email and a password, validates them, checks for duplicates, hashes the password and stores the user. Normalise the email (trim and lower-case) before storing or comparing so that `Ada@Example.edu` and `ada@example.edu` are the same account.",
        "Do not reveal whether an email is already registered on the public form: an attacker can use it to enumerate users. Return a generic message such as 'If that address can be registered, we have sent a confirmation email', and verify ownership of the address before activating the account.",
      ],
      code: { code: `function normaliseEmail(email) {
  return String(email).trim().toLowerCase();
}

function validateRegistration({ email, password }) {
  const errors = [];
  if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(normaliseEmail(email))) errors.push("Enter a valid email address");
  if (typeof password !== "string" || password.length < 8) errors.push("Use at least 8 characters");
  return errors;
}

console.log(normaliseEmail("  Ada@Example.EDU "));
console.log(validateRegistration({ email: "ada@example.edu", password: "short" }));`, explanation: ["The email is trimmed and lower-cased.", "Validation returns a list of problems, not the first one.", "The same rules are applied on the server as in the form."] },
      mistake: { title: "Returning 'email already exists' on a public form", body: "It tells attackers which addresses have accounts. Use a generic message and verify by email." },
      checks: [mcq("Why normalise emails to lower case?", ["To save space", "So the same address cannot create two accounts", "To make hashing faster", "To satisfy the database"], 1, "Normalising prevents duplicate accounts that differ only by case.", "One address, one account."), tf("A registration form should reveal whether an email is already registered.", false, "That allows account enumeration. Use a generic response and verify by email.", "Do not leak account existence.")],
    }),
    topic("login", "Login", "Verify credentials and start an authenticated session.", {
      objectives: ["Implement a login flow", "Return generic errors", "Rate limit attempts"],
      text: [
        "Login looks up the user by normalised email, verifies the password against the stored hash and, on success, creates a session or issues a token. On failure return one generic message ('Email or password is incorrect') so an attacker cannot tell which part was wrong.",
        "Protect the endpoint with rate limiting, and consider locking an account after many failures. Never log passwords or tokens, and never compare passwords with `===` against a stored value.",
      ],
      code: { code: `async function login(users, email, password, verify) {
  const user = users.find((u) => u.email === String(email).trim().toLowerCase());
  const ok = user ? await verify(password, user.passwordHash) : false;
  if (!ok) return { ok: false, error: "Email or password is incorrect" };
  return { ok: true, user: { id: user.id, role: user.role } };
}

const users = [{ id: 1, email: "ada@example.edu", passwordHash: "hashed", role: "student" }];
login(users, "ADA@example.edu", "secret", async (p, h) => p === "secret").then(console.log);`, explanation: ["The email is normalised before lookup.", "Verification is done with a constant-time comparison inside verify.", "The error message does not say which field was wrong."] },
      mistake: { title: "Different errors for unknown email and wrong password", body: "It lets attackers discover which addresses exist. Use one message." },
      checks: [mcq("Why return the same error for unknown email and wrong password?", ["To save code", "So attackers cannot discover which addresses exist", "To make the response faster", "Because the database requires it"], 1, "A single message prevents account enumeration.", "Do not leak information."), tf("Login endpoints should be rate limited.", true, "Rate limiting slows brute-force attempts dramatically.", "Slow down guessing.")],
    }),
    topic("password-hashing", "Password hashing", "Store passwords so that even a database leak does not reveal them.", {
      objectives: ["Explain why hashing is not enough", "Use a salt", "Choose a slow algorithm"],
      text: [
        "Never store passwords in plain text or with a fast hash such as MD5 or SHA-256. A **password hash** must be slow and **salted**: a unique random salt per password means identical passwords produce different hashes and defeats precomputed rainbow tables. Use a memory-hard algorithm designed for passwords: Argon2id (preferred) or bcrypt.",
        "The work factor makes each guess expensive: an attacker with a leaked database can test only a few guesses per second per core. You never decrypt a password; you hash the candidate with the stored salt and compare.",
      ],
      diagram: { kind: "flow", title: "Storing a password", nodes: [{ label: "Password", tone: "accent" }, { label: "Random salt" }, { label: "Argon2id / bcrypt", note: "slow, memory-hard", tone: "good" }, { label: "Store hash + salt" }] },
      code: { code: `const crypto = require("node:crypto");

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return \`scrypt$\${salt}$\${hash}\`;
}

const stored = hashPassword("correct horse battery staple");
console.log(stored.slice(0, 30) + "…");
console.log(stored.includes("correct horse") === false);`, explanation: ["A random salt is generated for every password.", "scrypt is a slow, memory-hard function suitable for passwords.", "The stored value contains the algorithm, salt and hash, never the password."] },
      mistake: { title: "Using SHA-256 for passwords", body: "SHA-256 is designed to be fast, which is exactly wrong for passwords. Use Argon2id or bcrypt." },
      checks: [mcq("Why must each password have a unique salt?", ["To make hashes shorter", "So identical passwords produce different hashes and precomputed tables are useless", "To speed up login", "To compress the database"], 1, "A unique salt defeats rainbow tables and hides which users share a password.", "Unique per password."), mcq("Which algorithms are suitable for passwords?", ["MD5 and SHA-1", "Argon2id and bcrypt", "SHA-256 and SHA-512", "CRC32"], 1, "Argon2id and bcrypt are slow and memory-hard by design.", "Slow and salted.")],
    }),
    topic("password-verification", "Password verification", "Check a candidate password against a stored hash safely.", {
      objectives: ["Verify with the stored salt", "Compare in constant time", "Handle algorithm upgrades"],
      text: [
        "Verification takes the candidate password, extracts the algorithm and salt from the stored value, recomputes the hash and compares. The comparison must be **constant time** (`crypto.timingSafeEqual`) so that an attacker cannot learn the hash by measuring how long comparison takes.",
        "Store the algorithm and parameters with the hash (`$argon2id$v=19$m=65536...`) so you can verify old hashes and upgrade them transparently: when a user logs in with an old algorithm, rehash with the current one.",
      ],
      code: { code: `const crypto = require("node:crypto");

function verifyPassword(password, stored) {
  const [algorithm, salt, key] = String(stored).split("$");
  if (algorithm !== "scrypt" || !salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(key, "hex");
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}

const hash = "scrypt$" + "a1b2" + "$" + crypto.scryptSync("secret", "a1b2", 64).toString("hex");
console.log(verifyPassword("secret", hash), verifyPassword("wrong", hash));`, explanation: ["The stored value is split into algorithm, salt and hash.", "The candidate is hashed with the same salt.", "timingSafeEqual compares without leaking timing information."] },
      mistake: { title: "Comparing hashes with ===", body: "A normal comparison stops at the first difference, which leaks information through timing. Use a constant-time comparison." },
      checks: [mcq("Why use a constant-time comparison?", ["It is faster", "It prevents attackers from learning the hash from response timing", "It uses less memory", "It avoids errors"], 1, "Timing differences can reveal how many bytes matched.", "No timing leak."), tf("The salt is stored together with the hash.", true, "Verification needs the salt, so it is stored alongside the hash.", "The salt must be recoverable.")],
    }),
    topic("bcrypt-and-argon2", "bcrypt and Argon2", "Choose and configure a password hashing library.", {
      objectives: ["Use bcrypt or Argon2 in Node.js", "Choose work factors", "Handle async hashing"],
      text: [
        "Use a well-maintained library: `argon2` (Argon2id) or `bcrypt` (or `bcryptjs`, a pure JavaScript build). Both are slow by design; you choose a work factor that takes roughly 100 to 250 milliseconds on your server. As hardware gets faster, raise the factor.",
        "Both libraries offer async functions that run on the thread pool so hashing does not block the event loop: `await argon2.hash(password)` and `await argon2.verify(hash, password)`. Argon2id is the current recommendation; bcrypt remains widely used and safe, with a 72-byte password limit.",
      ],
      code: { code: `// With the argon2 package
const argon2 = require("argon2");

async function register(password) {
  return argon2.hash(password, { type: argon2.argon2id, memoryCost: 65536, timeCost: 3 });
}

async function check(password, hash) {
  return argon2.verify(hash, password);
}

console.log(typeof register, typeof check);`, explanation: ["hash returns a string that encodes the algorithm, parameters and salt.", "verify compares a candidate against the stored hash.", "Both are async so the event loop stays responsive."], runnable: false },
      mistake: { title: "Choosing the lowest work factor for speed", body: "The cost exists to slow attackers. Tune it so hashing takes a fraction of a second, and raise it over time." },
      checks: [mcq("Which hashing algorithm is currently recommended for passwords?", ["MD5", "SHA-256", "Argon2id", "CRC32"], 2, "Argon2id is memory-hard and is the current recommendation.", "Memory-hard."), tf("Password hashing should be done asynchronously in a server.", true, "Async hashing runs on the thread pool so the event loop is not blocked.", "Keep the loop free.")],
    }),
    topic("sessions", "Sessions", "Keep a user signed in across requests with server-side state.", {
      objectives: ["Explain how sessions work", "Store sessions in a shared store", "Regenerate session ids"],
      text: [
        "A **session** is server-side data identified by a random session id stored in a cookie. On each request the server looks up the session and attaches the user to the request. The cookie contains only the id, so nothing sensitive is exposed to the browser.",
        "Store sessions in a shared store (Redis or a database) when running more than one server. Regenerate the session id on login (`req.session.regenerate`) to prevent session fixation, set an expiry, and destroy the session on logout.",
      ],
      diagram: { kind: "sequence", title: "Session flow", nodes: [{ label: "Browser", note: "POST /login", tone: "accent" }, { label: "Server", note: "creates session, Set-Cookie: sid=…", tone: "good" }, { label: "Browser", note: "GET /me with cookie" }, { label: "Server", note: "looks up session → user" }] },
      code: { code: `// With express-session
const session = require("express-session");

app.use(session({
  name: "sid",
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, secure: true, sameSite: "lax", maxAge: 86400000 },
}));`, explanation: ["The secret signs the cookie so it cannot be forged.", "saveUninitialized: false avoids creating sessions for anonymous visitors.", "The cookie flags protect the session id."], runnable: false },
      mistake: { title: "Keeping the same session id before and after login", body: "An attacker who planted a session id could hijack the session. Regenerate the id on login." },
      checks: [mcq("What does the session cookie contain?", ["The user object", "A random session id", "The password hash", "The user's role"], 1, "Only the id is sent to the browser; the data stays on the server.", "Just an identifier."), tf("Sessions should be regenerated on login to prevent session fixation.", true, "A new id ensures any id planted before login is useless.", "Fixation defence.")],
    }),
    topic("cookies", "Cookies", "Store small values in the browser and protect them.", {
      objectives: ["Set and read cookies", "Use the security attributes", "Choose a lifetime"],
      text: [
        "Cookies are key-value pairs sent with `Set-Cookie` and returned on every request to the same site. They are used for session ids, preferences and CSRF tokens. Attributes: `HttpOnly` (no JavaScript access), `Secure` (HTTPS only), `SameSite` (Lax or Strict to limit cross-site sending), `Path`, `Domain`, `Max-Age`/`Expires`.",
        "Keep cookies small (4 KB limit) and never store secrets or roles in a cookie the client can read: a client can change any cookie value. Sign cookies if they must carry data the server trusts.",
      ],
      code: { code: `res.cookie("sid", sessionId, {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  maxAge: 24 * 60 * 60 * 1000,
  path: "/",
});

res.clearCookie("sid", { path: "/" });`, explanation: ["httpOnly hides the cookie from scripts.", "secure restricts it to HTTPS.", "sameSite limits cross-site sending.", "clearCookie removes it on logout."], runnable: false },
      mistake: { title: "Storing the user's role in a cookie", body: "The client can edit cookies. Keep roles on the server and send only an opaque id." },
      checks: [mcq("Which attribute stops JavaScript from reading a cookie?", ["Secure", "HttpOnly", "SameSite", "Path"], 1, "HttpOnly hides the cookie from document.cookie.", "Not accessible from scripts."), tf("A client can modify any cookie value.", true, "Cookies are stored by the browser and can be edited, so never trust their contents for authorisation.", "Client-controlled data.")],
    }),
    topic("jwt", "JWT", "Signed tokens that carry claims, and their trade-offs.", {
      objectives: ["Describe the structure of a JWT", "Sign and verify tokens", "Know the weaknesses of JWT"],
      text: [
        "A **JSON Web Token** has three base64url parts separated by dots: header, payload and signature. The signature proves the token was issued by someone holding the secret (HMAC) or private key (RSA/ECDSA). The payload holds claims such as `sub` (subject), `exp` (expiry), `iat` (issued at) and custom claims like `role`.",
        "Anyone can read the payload, so never put secrets in it. Always verify the signature, the algorithm and the expiry. Because a JWT cannot be revoked easily, keep its lifetime short and use a refresh token or a server-side deny list for logout.",
      ],
      diagram: { kind: "flow", title: "JWT structure", nodes: [{ label: "header", note: "alg, typ", tone: "accent" }, { label: "payload", note: "claims: sub, exp, role" }, { label: "signature", note: "HMAC or RSA", tone: "good" }] },
      code: { code: `const crypto = require("node:crypto");

function sign(payload, secret) {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto.createHmac("sha256", secret).update(\`\${header}.\${body}\`).digest("base64url");
  return \`\${header}.\${body}.\${signature}\`;
}

const token = sign({ sub: 1, role: "student", exp: Math.floor(Date.now() / 1000) + 900 }, "secret");
console.log(token.split(".").length, JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString()).role);`, explanation: ["The header and payload are base64url-encoded JSON.", "The signature is an HMAC over header and payload.", "The payload is readable by anyone, so it holds no secrets."] },
      mistake: { title: "Trusting the payload without verifying the signature", body: "An attacker can base64-encode any payload. Always verify with a library such as jsonwebtoken or jose." },
      checks: [mcq("Can the payload of a JWT be read by anyone?", ["No, it is encrypted", "Yes, it is only base64url-encoded", "Only the server", "Only with the secret"], 1, "A standard JWT payload is encoded, not encrypted, so anyone can decode it.", "Encoded, not encrypted."), mcq("Why keep JWT lifetimes short?", ["To save bandwidth", "Because a JWT cannot easily be revoked", "To avoid hashing", "Because of CORS"], 1, "A signed token stays valid until it expires, so short lifetimes limit the damage of theft.", "No revocation.")],
    }),
    topic("access-and-refresh-tokens", "Access and refresh tokens", "Pair a short-lived access token with a long-lived refresh token.", {
      objectives: ["Explain the two-token pattern", "Store refresh tokens safely", "Rotate refresh tokens"],
      text: [
        "The common pattern uses two tokens. The **access token** is short-lived (5 to 15 minutes) and sent with every request, often in an `Authorization: Bearer` header or a cookie. The **refresh token** is long-lived (days or weeks), stored securely (an HttpOnly cookie), and used only to obtain a new access token when the old one expires.",
        "Refresh tokens are stored on the server (or hashed in a database) so they can be revoked. Rotate them on every use: issuing a new refresh token and invalidating the old one makes stolen tokens detectable, because the legitimate client and the attacker would both try to use the same token.",
      ],
      diagram: { kind: "sequence", title: "Refresh flow", nodes: [{ label: "Client", note: "access token expired", tone: "accent" }, { label: "POST /refresh", note: "refresh token cookie" }, { label: "Server", note: "verifies, rotates, returns new access token", tone: "good" }] },
      code: { code: `function shouldRefresh(accessToken, now) {
  const payload = decode(accessToken);
  return payload.exp - now < 60; // refresh one minute before expiry
}
console.log(shouldRefresh({ exp: 1000 }, 950), shouldRefresh({ exp: 1000 }, 500));`, explanation: ["The client refreshes shortly before the access token expires.", "A far-from-expiry token is still used.", "This avoids failed requests due to expiry."] },
      mistake: { title: "Storing refresh tokens in localStorage", body: "Any XSS can read localStorage. Keep refresh tokens in HttpOnly cookies." },
      checks: [mcq("Why are access tokens short-lived?", ["To reduce database load", "To limit the window in which a stolen token is useful", "To avoid cookies", "To make hashing faster"], 1, "Short lifetimes limit the damage if a token is stolen.", "Small window."), tf("Refresh tokens should be rotated on every use.", true, "Rotation detects theft and limits the lifetime of a stolen token.", "Rotate and revoke.")],
    }),
    topic("authentication-middleware", "Authentication middleware", "Identify the user on every request before the handler runs.", {
      objectives: ["Write authentication middleware", "Attach the user to the request", "Return 401 correctly"],
      text: [
        "Authentication middleware runs before protected routes. It reads the session cookie or the `Authorization` header, verifies it, loads the user and attaches it to `req.user`. If the credentials are missing or invalid it responds 401 and does not call `next()`.",
        "Keep it small and reusable, and make sure it runs after body parsing and session handling but before the routes it protects. Log authentication failures without logging the token.",
      ],
      code: { code: `async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.sid || req.get("authorization")?.replace("Bearer ", "");
    if (!token) return res.status(401).json({ error: "Not signed in" });
    const session = await sessionStore.get(token);
    if (!session) return res.status(401).json({ error: "Session expired" });
    req.user = await userModel.findById(session.userId);
    if (!req.user) return res.status(401).json({ error: "Not signed in" });
    next();
  } catch (error) {
    next(error);
  }
}

app.use("/api", requireAuth, apiRouter);`, explanation: ["The token is read from a cookie or the Authorization header.", "Missing or expired sessions return 401 without calling next.", "The user is attached to the request for later handlers."], runnable: false },
      mistake: { title: "Attaching the user but never checking it", body: "Attaching req.user is not enough: each protected route must still verify that the user exists and is allowed." },
      checks: [mcq("What should authentication middleware do when credentials are missing?", ["Call next()", "Respond 401 and stop the chain", "Redirect to the home page", "Throw an error"], 1, "It responds 401 and does not call next, so protected handlers never run.", "Stop the chain."), tf("req.user should contain the full user record including the password hash.", false, "Attach only what handlers need (id, role); never the password hash.", "Keep hashes out of the request.")],
    }),
    topic("protected-routes", "Protected routes", "Restrict endpoints to signed-in users and to specific roles.", {
      objectives: ["Protect individual routes", "Protect whole routers", "Return correct status codes"],
      text: [
        "A protected route requires authentication (and often a role). Apply the middleware per route (`app.get('/me', requireAuth, handler)`), per router (`router.use(requireAuth)`) or per mount point (`app.use('/api/admin', requireAuth, requireRole('admin'), adminRouter)`).",
        "Test the protected surface: anonymous requests get 401, authenticated but unauthorised requests get 403, and authorised requests succeed. A route that is not protected by mistake is the most common security bug in web applications.",
      ],
      code: { code: `router.get("/me", requireAuth, (req, res) => res.json(req.user));
router.get("/admin/users", requireAuth, requireRole("admin"), listUsers);

// Whole router
app.use("/api/admin", requireAuth, requireRole("admin"), adminRouter);`, explanation: ["requireAuth must pass before the handler runs.", "requireRole adds the authorisation check.", "Mounting the middleware on a router protects every route inside it."], runnable: false },
      mistake: { title: "Protecting the page but not the API", body: "Hiding a page in the interface does not protect the endpoint. The API must enforce access itself." },
      checks: [mcq("What should an anonymous request to a protected route receive?", ["200", "401", "403", "500"], 1, "Missing authentication is 401.", "Not signed in."), tf("router.use(requireAuth) protects every route defined on that router.", true, "Router-level middleware applies to all the router's routes.", "Whole-router protection.")],
    }),
    topic("role-based-access-control", "Role-based access control", "Assign roles to users and check them on the server.", {
      objectives: ["Define roles", "Check roles in middleware", "Avoid role checks in the client only"],
      text: [
        "**Role-based access control (RBAC)** assigns each user a role (student, teacher, admin) and grants permissions to roles rather than to individuals. Middleware such as `requireRole('admin')` checks `req.user.role` after authentication and returns 403 when the role does not match.",
        "Keep the number of roles small and meaningful. When permissions become fine-grained (a teacher can edit only their own classes), combine roles with ownership checks in the service layer: the middleware checks the role, the service checks that the record belongs to the user.",
      ],
      code: { code: `function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: "Not signed in" });
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: "Forbidden" });
    next();
  };
}

app.patch("/classes/:id", requireRole("teacher", "admin"), updateClass);`, explanation: ["The factory accepts several allowed roles.", "Authentication is checked before the role.", "A user without an allowed role receives 403."], runnable: false },
      mistake: { title: "Trusting a role sent by the client", body: "The role must come from the server-side session or a verified token, never from the request body." },
      checks: [mcq("What does RBAC stand for?", ["Request-based access control", "Role-based access control", "Resource-based access control", "Rule-based account creation"], 1, "RBAC grants permissions to roles and assigns roles to users.", "Roles."), tf("A teacher should be able to edit any class in the school.", false, "Ownership checks are needed: a teacher edits only their own classes.", "Role plus ownership.")],
    }),
    topic("user-permissions", "User permissions", "Model fine-grained permissions and ownership.", {
      objectives: ["Model permissions as actions on resources", "Check ownership", "Avoid scattering checks"],
      text: [
        "Beyond roles, applications often need **permissions**: 'read:students', 'write:grades'. Roles can map to sets of permissions, which keeps role definitions in one place. Ownership rules ('only the class teacher may edit this class') are checked where the data is loaded.",
        "Centralise checks in a policy module: `can(user, action, resource)` returns true or false. Controllers call the policy, the policy is tested on its own, and there are no ad-hoc `if (user.role === ...)` checks scattered across handlers.",
      ],
      code: { code: `const ROLE_PERMISSIONS = {
  student: ["read:own"],
  teacher: ["read:own", "read:class", "write:class"],
  admin: ["read:own", "read:class", "write:class", "write:any"],
};

function can(user, action, resource) {
  const permissions = ROLE_PERMISSIONS[user.role] ?? [];
  if (permissions.includes(action)) return true;
  if (action === "write:class" && resource?.teacherId === user.id) return true;
  return false;
}

console.log(can({ role: "teacher", id: 2 }, "write:class", { teacherId: 2 }));
console.log(can({ role: "teacher", id: 2 }, "write:class", { teacherId: 7 }));`, explanation: ["Roles map to permission lists in one place.", "Ownership is an extra rule checked against the resource.", "The policy is a plain function, easy to test."] },
      mistake: { title: "Scattering role checks across handlers", body: "They drift apart. Put the rules in one policy module and test it thoroughly." },
      checks: [mcq("Where should ownership rules be checked?", ["In the browser", "In a policy module or service, against the loaded resource", "In the URL", "In a cookie"], 1, "Ownership depends on the resource, so it is checked on the server where the resource is loaded.", "Server-side policy."), tf("A policy function such as can(user, action, resource) is easy to unit test.", true, "It is a pure function with no HTTP dependency.", "Pure function.")],
    }),
    topic("admin-and-regular-user-roles", "Admin and regular user roles", "Separate administrative power from everyday use.", {
      objectives: ["Define admin capabilities", "Protect admin routes", "Audit administrative actions"],
      text: [
        "An **admin** role can manage users, content and settings; a **regular user** can only use the application for their own purposes. Keep administrative endpoints on a separate router with strict role checks, and avoid giving admin rights to everyone who helps with support.",
        "Administrative actions should be audited: record who changed what and when. Provide a way to demote an admin and make sure the last admin cannot be removed, so the system cannot be locked out.",
      ],
      code: { code: `const adminRouter = require("express").Router();

adminRouter.use(requireAuth, requireRole("admin"));
adminRouter.get("/users", listUsers);
adminRouter.patch("/users/:id/role", changeRole);
adminRouter.delete("/users/:id", deleteUser);

app.use("/api/admin", adminRouter);`, explanation: ["The whole router requires authentication and the admin role.", "Every admin endpoint is protected by the router-level middleware.", "The mount point makes the boundary visible in the URL."], runnable: false },
      mistake: { title: "Using the same role check for support staff and admins", body: "Give support staff only what they need; reserve destructive operations for admins." },
      checks: [mcq("How should admin endpoints be protected?", ["By hiding them in the UI", "By a router-level role check on the server", "By a secret URL", "By a cookie flag"], 1, "Server-side role checks on a dedicated router protect every admin route.", "Enforce on the server."), tf("Administrative actions should be logged.", true, "An audit trail shows who changed what, which is essential for accountability.", "Auditability.")],
    }),
    topic("password-reset", "Password reset", "Let users recover access without leaking information.", {
      objectives: ["Design a reset flow", "Use single-use expiring tokens", "Avoid account enumeration"],
      text: [
        "A password reset flow: the user submits an email; the server always responds with the same message; if the account exists, it creates a random, single-use, short-lived token, stores its hash, and emails a link containing the token. The user opens the link, submits a new password, and the server verifies the token, updates the hash and invalidates the token and existing sessions.",
        "Store only the hash of the reset token, expire it within an hour, and invalidate it after use. Never send the new password by email.",
      ],
      diagram: { kind: "sequence", title: "Reset flow", nodes: [{ label: "User", note: "requests reset", tone: "accent" }, { label: "Server", note: "stores hashed token, emails link", tone: "good" }, { label: "User", note: "opens link, sets new password" }, { label: "Server", note: "verifies token, updates hash, invalidates sessions" }] },
      code: { code: `const crypto = require("node:crypto");

function createResetToken() {
  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  return { token, tokenHash, expiresAt: Date.now() + 60 * 60 * 1000 };
}

const reset = createResetToken();
console.log(reset.token.length, reset.tokenHash !== reset.token, reset.expiresAt > Date.now());`, explanation: ["The token is random and long enough to be unguessable.", "Only the hash is stored, so a database leak does not expose valid links.", "The token expires after one hour."] },
      mistake: { title: "Storing reset tokens in plain text", body: "Anyone with database access could reset any password. Store the hash and compare." },
      checks: [mcq("What should be stored for a reset token?", ["The token itself", "A hash of the token", "The password", "Nothing"], 1, "Storing the hash means a leak cannot be used to reset passwords.", "Hash it like a password."), mcq("Why respond identically whether or not the email exists?", ["To save time", "To prevent account enumeration", "To avoid sending email", "Because of CORS"], 1, "A uniform response hides which addresses have accounts.", "Do not leak existence.")],
    }),
    topic("email-verification", "Email verification", "Confirm that a new account really owns its address.", {
      objectives: ["Send a verification token", "Verify and activate", "Handle resend and expiry"],
      text: [
        "Email verification confirms that the address belongs to the person registering. Send a link with a random, expiring token; the account stays unverified until the link is opened. Until then, restrict what the account can do.",
        "Offer a resend option with rate limiting, and expire tokens after a day. Verification prevents attackers from registering with someone else's address and protects the password reset flow, which depends on email ownership.",
      ],
      code: { code: `function verifyToken(storedHash, token) {
  const hash = require("node:crypto").createHash("sha256").update(token).digest("hex");
  const a = Buffer.from(hash);
  const b = Buffer.from(storedHash);
  return a.length === b.length && require("node:crypto").timingSafeEqual(a, b);
}

const stored = require("node:crypto").createHash("sha256").update("abc").digest("hex");
console.log(verifyToken(stored, "abc"), verifyToken(stored, "xyz"));`, explanation: ["The submitted token is hashed and compared with the stored hash.", "The comparison is constant time.", "A wrong token returns false."] },
      mistake: { title: "Allowing unverified accounts full access", body: "Limit what an unverified account can do until the address is confirmed." },
      checks: [mcq("What does email verification prove?", ["That the password is strong", "That the user controls the address", "That the user is an admin", "That the browser is modern"], 1, "It confirms ownership of the email address.", "Ownership."), tf("Verification links should expire.", true, "An expiring token limits the window in which a leaked link is useful.", "Short-lived tokens.")],
    }),
    topic("logout", "Logout", "End the session properly on the server and in the browser.", {
      objectives: ["Destroy the server session", "Clear the cookie", "Invalidate tokens"],
      text: [
        "Logout must do three things: destroy the server-side session (or revoke the refresh token), clear the cookie in the browser (`res.clearCookie`), and let the client discard any access token. Clearing only the cookie leaves a valid session on the server that a captured cookie could still use.",
        "After logout, protected endpoints must return 401. For JWTs without server state, keep a short access-token lifetime and revoke the refresh token, or keep a deny list of revoked token ids.",
      ],
      code: { code: `app.post("/logout", requireAuth, async (req, res) => {
  await sessionStore.destroy(req.sessionId);
  res.clearCookie("sid", { path: "/" });
  res.status(204).end();
});`, explanation: ["The server-side session is destroyed first.", "The cookie is cleared in the browser.", "204 indicates success with no body."], runnable: false },
      mistake: { title: "Logging out by deleting the cookie only", body: "The session remains valid on the server. Destroy it there too." },
      checks: [mcq("What must logout do besides clearing the cookie?", ["Nothing else", "Destroy the server-side session or revoke the token", "Reset the password", "Send an email"], 1, "The server-side record must be invalidated, otherwise the session can still be used.", "Invalidate on the server."), tf("After logout, a protected endpoint should return 401.", true, "The session no longer exists, so the request is unauthenticated.", "Session gone.")],
    }),
    topic("secure-cookies", "Secure cookies", "Configure cookies so they cannot be stolen or misused.", {
      objectives: ["Set HttpOnly, Secure and SameSite", "Choose lifetimes", "Use __Host- prefixes"],
      text: [
        "A secure session cookie uses `HttpOnly` (not readable by JavaScript), `Secure` (HTTPS only), `SameSite=Lax` or `Strict` (limits cross-site sending), a `Path` and a bounded `Max-Age`. In production, also consider the `__Host-` prefix, which tells the browser the cookie must be Secure, have no Domain attribute and have Path=/, which prevents subdomain attacks.",
        "Set cookies from the server with `res.cookie` rather than in client JavaScript, so the security attributes can be applied. Rotate session ids on privilege changes and clear cookies with the same attributes used when setting them.",
      ],
      code: { code: `res.cookie("__Host-sid", sessionId, {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/",
  maxAge: 60 * 60 * 1000,
});`, explanation: ["The __Host- prefix enforces Secure, Path=/ and no Domain.", "httpOnly keeps it away from scripts.", "sameSite=lax blocks most cross-site sending.", "maxAge limits the lifetime to an hour."], runnable: false },
      mistake: { title: "Omitting Secure in production", body: "Without Secure the cookie can be sent over plain HTTP and intercepted. Enable it whenever the site is served over HTTPS." },
      checks: [mcq("What does the __Host- cookie prefix enforce?", ["A longer lifetime", "Secure, Path=/ and no Domain attribute", "Encryption", "A signature"], 1, "The prefix makes the cookie host-only and HTTPS-only.", "Host-only and secure."), tf("SameSite=Lax allows the cookie on top-level navigations from other sites.", true, "Lax sends the cookie for safe top-level navigation (such as clicking a link) but not for cross-site POSTs.", "Lax is the balanced default.")],
    }),
  ],
  practical: topic("secure-registration-and-login", "Practical: Implement a secure registration and login system", "Hash passwords with a salt, verify them in constant time and handle duplicates and failures correctly.", {
    objectives: ["Hash passwords with scrypt and a random salt", "Verify with a constant-time comparison", "Implement register and login with safe errors"],
    text: [
      "In this practical you build the core of an authentication system using Node's built-in `crypto` module: `scryptSync` for slow hashing, `randomBytes` for salts and `timingSafeEqual` for constant-time comparison. Production applications would use Argon2id or bcrypt, which follow the same principles.",
      "Implement `register(users, { email, password })` and `login(users, email, password)`. Stored passwords must never appear in plain text, and the login response must not reveal whether the email exists.",
    ],
    code: { code: `const crypto = require("node:crypto");

// Stored format: scrypt$<salt>$<hash>
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return \`scrypt$\${salt}$\${hash}\`;
}`, explanation: ["The salt is random and unique per password.", "scrypt is slow and memory-hard.", "The stored string carries everything verification needs."] },
    steps: [
      { title: "Hash", body: "hashPassword returns scrypt$salt$hash and never the password." },
      { title: "Verify", body: "verifyPassword recomputes with the stored salt and compares with timingSafeEqual." },
      { title: "Register", body: "Normalise the email, reject duplicates, reject short passwords, store the hash." },
      { title: "Login", body: "Return { ok: true, user } or one generic error." },
    ],
    checks: [mcq("Why is the stored value 'scrypt$salt$hash' rather than just the hash?", ["It is shorter", "Verification needs the algorithm and the salt", "The database requires it", "To make the hash longer"], 1, "The algorithm and salt are needed to recompute the hash for a candidate password.", "Verification needs the salt.")],
    exercise: ex("m9-auth-system", "Secure registration and login", "build", "Using `node:crypto`, implement four functions. `hashPassword(password)` returns a string of the form `scrypt$<salt>$<hash>` where salt is 16 random bytes as hex and hash is `crypto.scryptSync(password, salt, 64)` as hex. `verifyPassword(password, stored)` returns true when the candidate matches; it must return false for malformed stored values and use `crypto.timingSafeEqual`. `register(users, { email, password })` normalises the email (trim and lower-case), throws `new Error('Email already registered')` for a duplicate, throws `new Error('Password too short')` for a password under 8 characters, pushes `{ email, passwordHash }` and returns the user object without the hash (`{ email }`). `login(users, email, password)` returns `{ ok: true, user: { email } }` on success and `{ ok: false, error: 'Email or password is incorrect' }` on failure, for both unknown emails and wrong passwords.", `const crypto = require("node:crypto");

function hashPassword(password) {
  // Return scrypt$<salt>$<hash>
}

function verifyPassword(password, stored) {
  // Constant-time comparison
}

function register(users, { email, password }) {
  // Validate, hash and store
}

function login(users, email, password) {
  // Return { ok, user } or { ok: false, error }
}

const users = [];
console.log(register(users, { email: "Ada@Example.edu", password: "correct horse" }));
console.log(login(users, "ada@example.edu", "correct horse"));`, `const crypto = require("node:crypto");

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return \`scrypt$\${salt}$\${hash}\`;
}

function verifyPassword(password, stored) {
  const parts = String(stored).split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, key] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(key, "hex");
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}

function register(users, { email, password }) {
  const normalised = String(email).trim().toLowerCase();
  if (users.some((u) => u.email === normalised)) throw new Error("Email already registered");
  if (typeof password !== "string" || password.length < 8) throw new Error("Password too short");
  const user = { email: normalised, passwordHash: hashPassword(password) };
  users.push(user);
  return { email: user.email };
}

function login(users, email, password) {
  const normalised = String(email).trim().toLowerCase();
  const user = users.find((u) => u.email === normalised);
  const ok = user ? verifyPassword(password, user.passwordHash) : false;
  if (!ok) return { ok: false, error: "Email or password is incorrect" };
  return { ok: true, user: { email: user.email } };
}

const users = [];
console.log(register(users, { email: "Ada@Example.edu", password: "correct horse" }));
console.log(login(users, "ada@example.edu", "correct horse"));`, [
      test("hash has the right shape", "hashPassword('secret123').split('$').length", 3),
      test("hash never contains the password", "hashPassword('secret123').includes('secret123')", false),
      test("two hashes of the same password differ", "hashPassword('secret123') === hashPassword('secret123')", false),
      test("verify accepts the right password", "verifyPassword('secret123', hashPassword('secret123'))", true),
      test("verify rejects the wrong password", "verifyPassword('wrong', hashPassword('secret123'))", false),
      test("verify rejects a malformed stored value", "verifyPassword('x', 'nonsense')", false),
      test("register normalises the email", "register([], { email: ' Ada@Example.EDU ', password: 'longenough' }).email", "ada@example.edu"),
      test("register hides the hash", "('passwordHash' in register([], { email: 'a@b.io', password: 'longenough' }))", false),
      test("register rejects duplicates", "(() => { const u = []; register(u, { email: 'a@b.io', password: 'longenough' }); try { register(u, { email: 'A@B.io', password: 'longenough' }); return false; } catch (e) { return e.message; } })()", "Email already registered"),
      test("register rejects short passwords", "(() => { try { register([], { email: 'a@b.io', password: 'short' }); return false; } catch (e) { return e.message; } })()", "Password too short"),
      test("login succeeds with the right password", "(() => { const u = []; register(u, { email: 'a@b.io', password: 'longenough' }); return login(u, 'a@b.io', 'longenough'); })()", { ok: true, user: { email: "a@b.io" } }),
      test("login fails with the wrong password", "(() => { const u = []; register(u, { email: 'a@b.io', password: 'longenough' }); return login(u, 'a@b.io', 'nope').ok; })()", false),
      test("login gives the same error for unknown emails", "login([], 'nobody@b.io', 'longenough').error", "Email or password is incorrect"),
    ], [
      "crypto.randomBytes(16).toString('hex') gives a 32-character salt.",
      "Split the stored value on '$' and validate the parts before comparing.",
      "Compare Buffers with crypto.timingSafeEqual after checking the lengths.",
      "Normalise the email in both register and login.",
    ], "Salt, slow hashing and constant-time comparison are the three ideas behind every secure password system. Everything else is careful validation and consistent error messages.", 70, "node"),
    minutes: 50,
    quest: { title: "The Open Gate", briefing: ["The fortress gate lets anyone in. The guards store passwords on sticky notes and compare them with their eyes.", "Rebuild the gate: hash every password with a salt, verify in constant time and give the same answer for every failed attempt."], success: "The gate recognises the right people and tells nothing to the wrong ones.", failHint: "Check that your stored format includes the salt and that verifyPassword rejects malformed values." },
  }),
  assessment: {
    title: "Authentication and Authorisation Assessment",
    passScore: 70,
    questions: [
      mcq("What is the difference between authentication and authorisation?", ["They are the same", "Authentication identifies the user; authorisation decides what they may do", "Authorisation comes first", "Authentication is only for admins"], 1, "Authentication asks who you are; authorisation asks what you may do.", "Who, then what."),
      mcq("Which algorithm is recommended for hashing passwords?", ["SHA-256", "MD5", "Argon2id", "CRC32"], 2, "Argon2id is slow and memory-hard, which is what password hashing needs.", "Memory-hard."),
      mcq("Why is a unique salt used for each password?", ["To shorten the hash", "So identical passwords hash differently and precomputed tables are useless", "To speed up login", "To satisfy the database"], 1, "A unique salt defeats rainbow tables and hides shared passwords.", "Unique per password."),
      mcq("What does the HttpOnly cookie attribute do?", ["Encrypts the cookie", "Prevents JavaScript from reading the cookie", "Sends it over HTTPS only", "Limits its lifetime"], 1, "HttpOnly hides the cookie from document.cookie.", "Not readable from scripts."),
      mcq("Which status code means authenticated but not allowed?", ["401", "403", "404", "422"], 1, "403 Forbidden: the user is known but lacks permission.", "Known but not allowed."),
      mcq("Why keep access tokens short-lived?", ["To save bandwidth", "Because they cannot easily be revoked", "To avoid hashing", "To satisfy CORS"], 1, "A signed token stays valid until it expires, so a short life limits the damage of theft.", "No revocation."),
      mcq("What should a login endpoint return for an unknown email?", ["User not found", "The same generic error as a wrong password", "A 404", "A reset link"], 1, "One generic message prevents account enumeration.", "Uniform errors."),
      tf("A JWT payload is encrypted, so it can hold secrets.", false, "A standard JWT payload is only encoded; anyone can read it. Never put secrets in it.", "Encoded, not encrypted."),
      mcq("What must logout do on the server?", ["Nothing", "Destroy the session or revoke the refresh token", "Change the password", "Send an email"], 1, "Clearing only the cookie leaves a valid session on the server.", "Invalidate server-side."),
      order("Arrange the steps of a password reset flow.", ["User requests a reset", "Server stores a hashed, expiring token and emails a link", "User opens the link and submits a new password", "Server verifies the token, updates the hash and invalidates the token"], [0, 1, 2, 3], "Request, token creation, submission, verification and update.", "Token created before it is used."),
      mcq("Why store a hash of the reset token rather than the token?", ["It is shorter", "A database leak cannot be used to reset passwords", "It is faster", "The email requires it"], 1, "Hashing the token means a leaked database does not expose valid reset links.", "Hash it like a password."),
    ],
  },
};
