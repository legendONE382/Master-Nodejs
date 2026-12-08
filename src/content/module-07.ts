import { ex, mcq, order, predict, test, tf, topic, type ModuleSpec } from "./author.ts";

export const module07: ModuleSpec = {
  slug: "expressjs",
  title: "Express.js",
  description:
    "Build web servers and REST APIs with Express: routes, parameters, middleware, routers, controllers, services, error handling, static files, async routes and a complete student management API.",
  order: 7,
  region: {
    slug: "express-city",
    name: "Express City",
    tagline: "Routes, middleware and a plan for everything.",
    theme: { ground: "#55506e", groundAlt: "#4a4560", path: "#d8d2e6", accent: "#c3a6ff", water: "#2f6f8f", prop: "towers" },
    mentor: { name: "Mayor Ruta", role: "City Planner", color: "#7a5cc0" },
    world: { x: 0.7, y: 0.52 },
  },
  topics: [
    topic("introduction-to-express", "Introduction to Express", "The minimal web framework for Node.js and what it gives you.", {
      objectives: ["Describe what Express provides", "Explain the middleware pipeline", "Know what Express does not do"],
      text: [
        "**Express** is the most widely used web framework for Node.js. It is deliberately minimal: it adds routing, a middleware pipeline, request and response helpers, and a small set of built-in middleware. Everything else, including database access, authentication and validation, is added by your code or by packages.",
        "Express sits on top of Node's `http` module. A request passes through a chain of middleware functions, each of which can read the request, modify the response, end the response or pass control to the next function with `next()`.",
      ],
      diagram: { kind: "flow", title: "The middleware pipeline", nodes: [{ label: "Request", tone: "accent" }, { label: "Logger" }, { label: "Body parser" }, { label: "Auth check", tone: "warn" }, { label: "Route handler", tone: "good" }, { label: "Error handler", note: "only on errors" }] },
      code: { code: `const express = require("express");
const app = express();

app.use((req, res, next) => {
  console.log(req.method, req.url);
  next();
});

app.get("/", (req, res) => res.send("Hello from Express"));

module.exports = app; // export for tests; server.js calls app.listen`, explanation: ["app.use registers middleware that runs for every request.", "next() passes control to the next function in the chain.", "Exporting the app without listening makes it easy to test."], runnable: false },
      mistake: { title: "Forgetting next()", body: "A middleware that neither ends the response nor calls next() leaves the request hanging." },
      checks: [mcq("What is Express?", ["A database", "A minimal web framework for Node.js", "A browser", "A test runner"], 1, "Express provides routing and middleware on top of the http module.", "It is a framework."), tf("Middleware must either end the response or call next().", true, "Otherwise the request is never completed.", "The chain must continue or finish.")],
    }),
    topic("installing-express", "Installing Express", "Add Express to a project and check the version.", {
      objectives: ["Install Express", "Check the installed version", "Understand Express 4 versus 5"],
      text: [
        "Install Express with `npm install express`. It is a runtime dependency, so it belongs in `dependencies`. Check the version with `npm ls express`. Express 5 is the current major release and changed a few behaviours: rejected promises in handlers are forwarded to the error handler automatically, and some deprecated APIs were removed.",
        "Pin the major version you target in your README and keep the lock file committed so deployments use the same code.",
      ],
      code: { language: "bash", code: `$ npm install express
$ npm ls express
student-api@1.0.0
└── express@5.1.0`, explanation: ["npm install saves express to dependencies.", "npm ls shows the installed version.", "The lock file records the exact version."], runnable: false },
      mistake: { title: "Following tutorials for a different major version", body: "Express 5 removed some APIs that existed in Express 4. Check the version in your package.json." },
      checks: [mcq("Should Express be a dependency or a devDependency?", ["devDependency", "dependency", "Neither", "Global"], 1, "The running application needs Express, so it is a runtime dependency.", "It is needed at runtime."), tf("Express 5 forwards rejected promises from handlers to the error handler.", true, "Express 5 handles rejected promises in route handlers automatically.", "It is a change from Express 4.")],
    }),
    topic("express-server", "Express server", "Create an app, define a port and start listening.", {
      objectives: ["Create an Express app", "Start it with app.listen", "Separate app from server startup"],
      text: [
        "Create an app with `express()`, register middleware and routes, then start it with `app.listen(port, callback)`. The port should come from an environment variable with a default: `const port = process.env.PORT || 3000`.",
        "Keep `app` in one file and `listen` in another (`server.js`). Tests can then import the app and make requests with a test client without opening a real port, and the server can be started differently in development and production.",
      ],
      code: { code: `// app.js
const express = require("express");
const app = express();

app.get("/health", (req, res) => res.json({ status: "ok" }));

module.exports = app;

// server.js
const app = require("./app");
const port = Number(process.env.PORT) || 3000;
app.listen(port, () => console.log(\`Listening on \${port}\`));`, explanation: ["app.js builds and exports the application.", "server.js reads the port and starts listening.", "The split makes the app testable without a port."], runnable: false },
      mistake: { title: "Hard-coding the port", body: "Hosting platforms assign a port through PORT. Read it from the environment with a default for local development." },
      checks: [mcq("Why separate app.js from server.js?", ["To use more files", "So tests can import the app without starting a server", "Express requires it", "To avoid npm"], 1, "Importing the app without calling listen lets tests exercise routes directly.", "Testability."), tf("The port should come from an environment variable.", true, "Deployment platforms provide PORT; a default keeps local development simple.", "Configuration belongs in the environment.")],
    }),
    topic("routes", "Routes", "Map URLs and methods to handler functions.", {
      objectives: ["Define routes with app.get and app.post", "Order routes correctly", "Respond with res.send and res.json"],
      text: [
        "A route binds a method and a path to a handler: `app.get('/students', handler)`. The handler receives `(req, res)` and must end the response, usually with `res.send()` (auto-detects the content type), `res.json()` (JSON), `res.status(code).json(body)` or `res.end()`.",
        "Routes are matched in the order they are registered, and the first match wins. Specific routes must come before general ones, and a catch-all `app.use` for 404s goes last.",
      ],
      code: { code: `app.get("/students", (req, res) => res.json(students));
app.get("/students/:id", (req, res) => {
  const student = students.find((s) => s.id === Number(req.params.id));
  if (!student) return res.status(404).json({ error: "Not found" });
  res.json(student);
});
app.post("/students", (req, res) => res.status(201).json(req.body));`, explanation: ["Each method has its own handler.", "A missing resource returns 404 with a JSON error.", "res.status sets the code and res.json sends the body."], runnable: false },
      mistake: { title: "Registering a catch-all route first", body: "app.use('*') before your routes swallows every request. Put catch-alls after all routes." },
      checks: [mcq("In what order are routes matched?", ["Alphabetically", "In registration order, first match wins", "Longest path first", "Random"], 1, "Express evaluates middleware and routes in the order they were added.", "Order of definition."), mcq("Which method sends a JSON response?", ["res.sendFile", "res.json", "res.render", "res.write"], 1, "res.json serialises the value and sets the content type.", "The JSON helper.")],
    }),
    topic("http-methods-in-express", "HTTP methods in Express", "Use the right verb for each route and the right status for each outcome.", {
      objectives: ["Map CRUD to methods", "Return correct status codes", "Handle HEAD and OPTIONS"],
      text: [
        "Express has one method per HTTP verb: `app.get`, `app.post`, `app.put`, `app.patch`, `app.delete`, plus `app.all` for any method and `app.use` for middleware. Map CRUD operations to verbs: list and read use GET, create uses POST, replace uses PUT, partial update uses PATCH and remove uses DELETE.",
        "Return the status that describes the outcome: 200 for a successful read or update, 201 for a created resource (with a `Location` header), 204 for a successful delete with no body, 400 for invalid input, 404 for a missing resource and 409 for a conflict such as a duplicate email.",
      ],
      code: { code: `const crud = {
  "GET /students": "200 with the list",
  "POST /students": "201 with the created student",
  "PUT /students/:id": "200 with the replaced student",
  "PATCH /students/:id": "200 with the updated student",
  "DELETE /students/:id": "204 with no body",
};
console.log(Object.entries(crud).map(([route, result]) => \`\${route} → \${result}\`).join("\\n"));`, explanation: ["Each verb has one meaning.", "Status codes describe the outcome.", "DELETE returns 204 with no body."] },
      mistake: { title: "Returning 200 for every response", body: "Clients rely on status codes. Use 201, 204, 400, 404 and 409 where they apply." },
      checks: [mcq("Which status code should DELETE return on success?", ["200 with a body", "204 No Content", "201", "404"], 1, "A successful delete usually returns 204 with no body.", "No content."), mcq("Which verb replaces a resource completely?", ["PATCH", "PUT", "POST", "GET"], 1, "PUT replaces the whole representation; PATCH updates selected fields.", "Full replacement.")],
    }),
    topic("route-parameters", "Route parameters", "Capture values from the path with :name segments.", {
      objectives: ["Define and read route parameters", "Validate parameter values", "Handle missing resources"],
      text: [
        "A path segment starting with a colon is a parameter: `/students/:id`. Express puts the value in `req.params.id` as a string. Multiple parameters are possible (`/classes/:classId/students/:studentId`).",
        "Validate before use: convert numeric ids with `Number()` and reject values that are not valid with a 400, and return 404 when the resource does not exist. A route with a parameter must be registered after any more specific routes that share the same shape.",
      ],
      code: { code: `app.get("/classes/:classId/students/:studentId", (req, res) => {
  const classId = Number(req.params.classId);
  const studentId = Number(req.params.studentId);
  if (!Number.isInteger(classId) || !Number.isInteger(studentId)) {
    return res.status(400).json({ error: "Invalid id" });
  }
  res.json({ classId, studentId });
});`, explanation: ["Both parameters are read from req.params.", "Values are strings, so convert and validate them.", "Invalid values return 400 before any database call."], runnable: false },
      mistake: { title: "Using a parameter without validation", body: "req.params.id can be anything. A value such as 'abc' passed into a query can cause errors or worse." },
      checks: [mcq("Where does Express store path parameters?", ["req.query", "req.params", "req.body", "req.headers"], 1, "Route parameters are placed on req.params.", "Params for path values."), tf("Route parameters are always strings.", true, "Express does not convert types; req.params.id is a string even for numeric ids.", "No automatic conversion.")],
    }),
    topic("query-parameters-in-express", "Query parameters in Express", "Read filters, sorting and pagination from req.query.", {
      objectives: ["Read query parameters", "Provide defaults and validate", "Avoid trusting client limits"],
      text: [
        "Express parses the query string into `req.query`. Values are strings (or arrays when a key repeats), so convert numbers explicitly. Give every parameter a default and clamp dangerous values such as `limit`.",
        "A robust pattern is to build a small options object at the top of the handler: `const { page = 1, limit = 20, sort = 'name' } = req.query;` then validate and pass it to the service layer.",
      ],
      code: { code: `app.get("/students", (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Number(req.query.limit) || 20);
  const city = typeof req.query.city === "string" ? req.query.city : undefined;
  res.json({ page, limit, city });
});`, explanation: ["Number() converts the string; || provides a default for NaN or 0.", "Math.min caps the page size.", "The city filter is only accepted when it is a string."], runnable: false },
      mistake: { title: "Assuming req.query.limit is a number", body: "It is a string. '10' + 1 is '101'. Convert with Number() first." },
      checks: [predict("What does this print for ?limit=500?", `const limit = Math.min(100, Number("500") || 20);\nconsole.log(limit);`, ["500", "100", "20", "NaN"], 1, "Number('500') is 500, and Math.min caps it at 100.", "The cap applies."), mcq("What type are values in req.query?", ["Numbers", "Strings", "Booleans", "Objects"], 1, "Query values are strings; repeated keys become arrays.", "They come from the URL.")],
    }),
    topic("request-and-response", "Request and response", "What Express adds to the raw request and response objects.", {
      objectives: ["Use req properties", "Use res helpers", "Chain status and response methods"],
      text: [
        "Express extends the raw objects. The request gains `req.params`, `req.query`, `req.body` (after a body parser), `req.path`, `req.hostname`, `req.ip`, `req.headers`, `req.cookies` (after cookie-parser) and `req.get(header)`. The response gains `res.status()`, `res.json()`, `res.send()`, `res.set()`, `res.redirect()`, `res.sendFile()`, `res.cookie()` and `res.location()`.",
        "Response methods can be chained because they return the response: `res.status(201).json(student)`. Send exactly one response per request: a second `res.send` throws 'Cannot set headers after they are sent'.",
      ],
      code: { code: `app.get("/students/:id", (req, res) => {
  console.log(req.path, req.ip, req.get("user-agent"));
  res.set("X-Request-Id", "abc");
  res.status(200).json({ id: req.params.id });
});`, explanation: ["req.path and req.ip describe the request.", "req.get reads a header case-insensitively.", "res.set adds a response header; status and json chain."], runnable: false },
      mistake: { title: "Sending two responses", body: "Calling res.json and then res.send in the same handler throws. Return after the first response." },
      checks: [mcq("Which method reads a request header?", ["req.headers.get", "req.get('name')", "req.header('name')", "req.read('name')"], 1, "req.get(name) returns a request header; req.header is an alias.", "The get helper."), tf("res.status(201).json(body) is valid.", true, "res.status returns the response object, so calls can be chained.", "Methods return the response.")],
    }),
    topic("json-handling", "JSON handling", "Parse JSON bodies and send JSON responses.", {
      objectives: ["Use express.json()", "Send JSON with res.json", "Handle malformed bodies"],
      text: [
        "`express.json()` is the built-in body parser for `application/json`. Register it once with `app.use(express.json())` before your routes, and `req.body` will hold the parsed object. For HTML forms use `express.urlencoded({ extended: true })`.",
        "Malformed JSON produces a 400 response automatically through the error handler, and a body larger than the limit produces 413. Set an explicit limit (`express.json({ limit: '100kb' })`) rather than accepting the default for every route.",
      ],
      code: { code: `app.use(express.json({ limit: "100kb" }));

app.post("/students", (req, res) => {
  const { name, score } = req.body ?? {};
  if (typeof name !== "string" || typeof score !== "number") {
    return res.status(400).json({ error: "name and score are required" });
  }
  res.status(201).json({ name, score });
});`, explanation: ["express.json parses JSON bodies for every route registered after it.", "Destructuring with a default protects against a missing body.", "Validation returns 400 with a clear message."], runnable: false },
      mistake: { title: "Reading req.body without a body parser", body: "req.body is undefined until express.json() or another parser is registered." },
      checks: [mcq("What does express.json() do?", ["Sends JSON", "Parses JSON request bodies into req.body", "Validates JSON", "Compresses responses"], 1, "It is the built-in body parser for JSON.", "It populates req.body."), tf("express.json() should be registered before the routes that need req.body.", true, "Middleware runs in order, so the parser must come first.", "Order matters.")],
    }),
    topic("middleware", "Middleware", "Functions that run between the request and the response.", {
      objectives: ["Define middleware", "Explain next() and the pipeline", "Order middleware correctly"],
      text: [
        "A middleware function has the signature `(req, res, next)`. It can run code, modify `req` or `res`, end the response, or call `next()` to continue. Error-handling middleware has four parameters `(err, req, res, next)` and is only called when an error occurs.",
        "Order is everything. Register loggers and parsers first, then authentication, then routes, then a 404 handler and finally the error handler. Application-level middleware (`app.use`) runs for every request; router-level middleware runs only for the router's paths; route-level middleware is passed as extra arguments to a route.",
      ],
      diagram: { kind: "sequence", title: "A request through middleware", nodes: [{ label: "Request", tone: "accent" }, { label: "app.use(logger)" }, { label: "app.use(express.json())" }, { label: "requireAuth", tone: "warn" }, { label: "Route handler", tone: "good" }] },
      code: { code: `function requestTime(req, res, next) {
  req.startedAt = Date.now();
  res.on("finish", () => console.log(req.method, req.url, Date.now() - req.startedAt, "ms"));
  next();
}

app.use(requestTime);
app.use(express.json());`, explanation: ["The middleware adds a property to the request.", "It listens for the response to finish to log the duration.", "next() continues to the next middleware."], runnable: false },
      mistake: { title: "Calling next() after sending a response", body: "It starts the next handler, which may try to send again. Use return after res.json()." },
      checks: [mcq("What are the parameters of a normal middleware function?", ["(req, res)", "(req, res, next)", "(err, req, res, next)", "(req, res, error)"], 1, "Normal middleware takes req, res and next. Four parameters indicate an error handler.", "Three parameters."), tf("Middleware registered with app.use runs for every request.", true, "app.use without a path matches every method and path.", "It is application-level.")],
    }),
    topic("built-in-middleware", "Built-in middleware", "The parsers and handlers Express ships with.", {
      objectives: ["Use express.json and express.urlencoded", "Serve static files", "Know what is no longer built in"],
      text: [
        "Express includes `express.json()` (JSON bodies), `express.urlencoded({ extended: true })` (HTML form bodies), `express.static(folder)` (static files) and `express.raw()` / `express.text()` for other body types. Body parsers are the ones you use on almost every project.",
        "Older versions bundled `body-parser`, `cookie-parser` and `morgan`; in modern Express those are separate packages. Use the built-ins for bodies and static files, and install packages for cookies, logging, CORS, sessions and security headers.",
      ],
      code: { code: `app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/public", express.static("public"));`, explanation: ["express.json parses JSON bodies.", "express.urlencoded parses HTML form submissions.", "express.static serves files from the public folder under /public."], runnable: false },
      mistake: { title: "Looking for cookie-parser in Express", body: "It is a separate package: npm install cookie-parser and app.use(cookieParser())." },
      checks: [mcq("Which built-in middleware serves static files?", ["express.json", "express.static", "express.urlencoded", "express.raw"], 1, "express.static(folder) serves files from a directory.", "Static files."), tf("cookie-parser is included in Express.", false, "It is a separate package.", "Only body parsers and static are built in.")],
    }),
    topic("custom-middleware", "Custom middleware", "Write your own middleware for logging, authentication, validation and timing.", {
      objectives: ["Write reusable middleware", "Pass data through req", "Return early for unauthorised requests"],
      text: [
        "Custom middleware is a function that takes `(req, res, next)` and does one job well: log the request, check a token, validate a body, attach a user to the request or measure time. Keep each one focused so it can be tested and reused.",
        "To pass data downstream, attach it to the request (`req.user = user`). To stop the pipeline, send a response and return without calling `next()`. A middleware factory (`function requireRole(role) { return (req, res, next) => { ... } }`) lets you configure behaviour per route.",
      ],
      code: { code: `function requireRole(role) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: "Not signed in" });
    if (req.user.role !== role) return res.status(403).json({ error: "Forbidden" });
    next();
  };
}

app.delete("/students/:id", requireRole("admin"), deleteStudent);`, explanation: ["The factory returns a configured middleware.", "Missing authentication returns 401 and stops the chain.", "The wrong role returns 403.", "Passing the check calls next() and the route handler runs."], runnable: false },
      mistake: { title: "Putting business logic in middleware", body: "Middleware should be small and generic. Put domain rules in services." },
      checks: [mcq("How does middleware pass data to later handlers?", ["Return a value", "Attach it to the request, for example req.user", "Use a global variable", "Set a cookie"], 1, "The request object is shared along the pipeline, so properties added to it are visible downstream.", "The request is the shared object."), mcq("What happens when middleware sends a response and returns without next()?", ["The request hangs", "The pipeline stops and the route handler does not run", "An error is thrown", "The handler runs anyway"], 1, "The chain ends because next() was never called.", "The chain stops.")],
    }),
    topic("third-party-middleware", "Third-party middleware", "Add logging, CORS, cookies, sessions and security headers with packages.", {
      objectives: ["Use morgan, cors and cookie-parser", "Add security headers with helmet", "Judge when to add a package"],
      text: [
        "Popular middleware packages: `morgan` (request logging), `cors` (Cross-Origin Resource Sharing), `cookie-parser` (cookies on `req.cookies`), `express-session` (server-side sessions), `helmet` (security headers), `compression` (gzip), `multer` (file uploads) and `express-rate-limit` (rate limiting).",
        "Register them in the right order: security headers and logging first, then parsers, then session and authentication, then routes. Review each package before adding it: check maintenance, downloads and dependencies.",
      ],
      code: { code: `const helmet = require("helmet");
const cors = require("cors");
const morgan = require("morgan");

app.use(helmet());
app.use(cors({ origin: ["https://app.example.edu"], credentials: true }));
app.use(morgan("tiny"));
app.use(express.json());`, explanation: ["helmet sets a collection of security headers.", "cors allows a specific origin with credentials.", "morgan logs each request in a compact format."], runnable: false },
      mistake: { title: "Using cors() with no options in production", body: "The default allows every origin. List the origins you actually serve." },
      checks: [mcq("Which package sets security headers?", ["morgan", "helmet", "cors", "multer"], 1, "helmet sets headers such as Content-Security-Policy and X-Content-Type-Options.", "Named after a safety helmet."), tf("cors() with no options should be used in production.", false, "It allows all origins. Configure an explicit allow list.", "Be specific in production.")],
    }),
    topic("express-router", "Express Router", "Group related routes into a modular, mountable router.", {
      objectives: ["Create a router", "Mount it on a path", "Apply router-level middleware"],
      text: [
        "A **router** is a mini Express application that handles a group of routes. Create one with `express.Router()`, define routes on it, then mount it with `app.use('/students', studentsRouter)`. A request to `/students/3` is handled by the router's `/3` route.",
        "Routers keep files small and let you apply middleware to a whole group: `router.use(requireAuth)` protects every route in the router. Each resource gets its own file: `students.routes.js`, `classes.routes.js`.",
      ],
      code: { code: `// students.routes.js
const router = require("express").Router();

router.get("/", listStudents);
router.get("/:id", getStudent);
router.post("/", createStudent);

module.exports = router;

// app.js
app.use("/students", require("./routes/students.routes"));`, explanation: ["The router defines paths relative to its mount point.", "The app mounts it under /students.", "The router file exports only the router."], runnable: false },
      mistake: { title: "Repeating the mount path inside the router", body: "router.get('/students') mounted at /students becomes /students/students. Use relative paths in the router." },
      checks: [mcq("What does app.use('/students', router) do?", ["Adds a prefix to every route in the router", "Creates a new app", "Registers an error handler", "Serves static files"], 0, "The router's routes are matched relative to the mount path.", "It mounts under a prefix."), tf("Router-level middleware applies to every route in that router.", true, "router.use(fn) runs fn for all routes defined on that router.", "It protects the whole group.")],
    }),
    topic("route-organisation", "Route organisation", "Structure a growing API so it stays easy to navigate.", {
      objectives: ["Organise files by feature", "Keep routes thin", "Name files consistently"],
      text: [
        "Organise by feature, not by type: `src/students/students.routes.js`, `students.controller.js`, `students.service.js`, `students.model.js`. The route file maps URLs to controller functions, the controller reads the request and writes the response, the service holds the business logic and the model talks to the database.",
        "This separation means the service can be tested without HTTP, the controller can be tested with a fake service, and a change to the database touches only the model. It also stops files from growing into thousands of lines.",
      ],
      diagram: { kind: "flow", title: "One request through the layers", nodes: [{ label: "Route", note: "URL → controller", tone: "accent" }, { label: "Controller", note: "req/res, status codes" }, { label: "Service", note: "business rules", tone: "good" }, { label: "Model", note: "database queries", tone: "warn" }] },
      code: { language: "bash", code: `src/
  index.js
  app.js
  config.js
  middleware/
    errorHandler.js
    requireAuth.js
  students/
    students.routes.js
    students.controller.js
    students.service.js
    students.model.js
  classes/
    ...
  utils/`, explanation: ["Each feature folder contains its own routes, controller, service and model.", "Shared middleware and utilities live outside the features.", "A new developer can find everything about students in one folder."], runnable: false },
      mistake: { title: "Organising by type only", body: "A controllers folder with 40 files forces you to jump between folders for one feature. Feature folders keep related code together." },
      checks: [mcq("What belongs in a route file?", ["Database queries", "URL mapping to controller functions", "Business rules", "HTML templates"], 1, "Route files map methods and paths to controllers and nothing more.", "Routes are thin."), tf("Feature folders keep related code together.", true, "Grouping routes, controller, service and model for one feature makes changes local.", "Cohesion.")],
    }),
    topic("controllers", "Controllers", "Translate between HTTP and your application's logic.", {
      objectives: ["Write a controller function", "Validate input and choose status codes", "Delegate to services"],
      text: [
        "A **controller** receives `(req, res, next)`, reads input from `req.params`, `req.query` and `req.body`, calls a service and writes the response with the right status code. It should not contain database queries or business rules.",
        "Keep controllers short and uniform: validate, call the service, respond; on error, call `next(error)` (or let the async wrapper forward it). That makes every endpoint predictable and easy to review.",
      ],
      code: { code: `// students.controller.js
async function getStudent(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ error: "Invalid id" });
    const student = await studentService.findById(id);
    if (!student) return res.status(404).json({ error: "Not found" });
    res.json(student);
  } catch (error) {
    next(error);
  }
}`, explanation: ["Input is validated before anything else.", "The service performs the lookup.", "404 is returned when nothing is found.", "Unexpected errors go to the error handler through next()."], runnable: false },
      mistake: { title: "Writing SQL in a controller", body: "It mixes layers and makes the logic untestable without a database. Move it to the model or service." },
      checks: [mcq("What is a controller's job?", ["Run database queries", "Read the request, call a service and write the response", "Define URLs", "Start the server"], 1, "Controllers translate between HTTP and the application's logic.", "It is the HTTP layer."), tf("Controllers should call next(error) for unexpected failures.", true, "Forwarding errors keeps the central error handler in charge of the response.", "Central handling.")],
    }),
    topic("services", "Services", "Hold the business logic that your application exists to provide.", {
      objectives: ["Write service functions", "Keep services free of HTTP concerns", "Test services directly"],
      text: [
        "A **service** contains business logic: the rules that decide what is allowed and what should happen. Services take plain arguments, call models for data and return plain values or throw errors. They never touch `req` or `res`, which is what makes them easy to test.",
        "For example, a `studentService.enrol(studentId, classId)` function checks that the student exists, that the class has space and that the student is not already enrolled, then writes the enrolment. A controller calls it; a scheduled job can call it too.",
      ],
      code: { code: `// students.service.js
function assertValidScore(score) {
  if (typeof score !== "number" || score < 0 || score > 100) {
    throw new RangeError("Score must be between 0 and 100");
  }
}

async function create(data) {
  assertValidScore(data.score);
  const exists = await studentModel.findByEmail(data.email);
  if (exists) throw new ConflictError("Email already registered");
  return studentModel.insert(data);
}

module.exports = { create };`, explanation: ["The rule is a plain function that throws a clear error.", "The service coordinates model calls.", "It knows nothing about HTTP, so it can be reused and tested easily."], runnable: false },
      mistake: { title: "Throwing generic errors from services", body: "Use named error types (ValidationError, ConflictError, NotFoundError) so the error handler can map them to status codes." },
      checks: [mcq("Should a service receive the req object?", ["Yes, always", "No, it should take plain arguments and return plain values", "Only for POST", "Only for GET"], 1, "Keeping HTTP out of services makes them reusable and testable.", "Services are transport-agnostic."), tf("Services can be called from controllers, jobs and tests.", true, "Because they have no HTTP dependency, any caller can use them.", "Reusability.")],
    }),
    topic("separation-of-concerns", "Separation of concerns", "Keep each part of the application responsible for one thing.", {
      objectives: ["Explain separation of concerns", "Assign responsibilities to layers", "Recognise violations"],
      text: [
        "**Separation of concerns** means each module handles one concern: routing, HTTP translation, business rules or data access. When a change is needed, you know which file to open, and a change in one layer does not ripple through the others.",
        "Signs that concerns are mixed: SQL in a route handler, `res.status` in a service, validation copied into three files, or a model that formats emails. Fix by moving each responsibility to the layer that owns it and by sharing validation through a dedicated module.",
      ],
      diagram: { kind: "layers", title: "Responsibilities", nodes: [{ label: "Routes", note: "which URL and method", tone: "accent" }, { label: "Controllers", note: "HTTP in, HTTP out" }, { label: "Services", note: "business rules", tone: "good" }, { label: "Models", note: "persistence", tone: "warn" }] },
      code: { code: `// Good: each layer knows only its neighbour
// route      -> controller
// controller -> service
// service    -> model

function describe(name) {
  const layers = { route: "URL + method", controller: "req/res", service: "rules", model: "database" };
  return \`\${name}: \${layers[name]}\`;
}
console.log(["route", "controller", "service", "model"].map(describe).join("\\n"));`, explanation: ["Each layer depends only on the one below it.", "A model never calls a controller.", "This one-directional flow keeps the code understandable."] },
      mistake: { title: "Skipping layers for convenience", body: "Calling the model directly from a route works today and hurts later when rules need to be added in ten places." },
      checks: [mcq("Which layer should know about status codes?", ["Model", "Controller", "Service", "Database"], 1, "Status codes are an HTTP concern, so the controller owns them.", "HTTP belongs to the controller."), tf("Duplicated validation in several files is a sign of poor separation.", true, "Shared rules belong in one validation module or service.", "One rule, one place.")],
    }),
    topic("error-handling-middleware", "Error-handling middleware", "Handle every failure in one place and return consistent JSON errors.", {
      objectives: ["Write an error handler with four parameters", "Map error types to status codes", "Hide internal details from clients"],
      text: [
        "An error-handling middleware has four parameters: `(err, req, res, next)`. Express calls it when a middleware or handler calls `next(err)` or throws (Express 5 forwards rejected promises automatically). Register it after all routes and the 404 handler.",
        "A good handler logs the full error on the server, maps known error types to status codes (validation to 400, not found to 404, conflict to 409) and returns a consistent JSON body such as `{ error: { code, message } }`. Never send stack traces or database details to the client in production.",
      ],
      code: { code: `function errorHandler(err, req, res, next) {
  const status = err.status || (err.name === "ValidationError" ? 400 : 500);
  if (status >= 500) console.error(err);
  res.status(status).json({
    error: { code: err.code || "INTERNAL_ERROR", message: status >= 500 ? "Something went wrong" : err.message },
  });
}

app.use(errorHandler);`, explanation: ["The four parameters mark it as an error handler.", "Known errors map to 4xx codes; everything else is a 500.", "Server errors are logged but their details are hidden from the client."], runnable: false },
      mistake: { title: "Sending stack traces to clients", body: "Stack traces reveal file paths and library versions. Log them; do not return them in production." },
      checks: [mcq("How does Express recognise an error-handling middleware?", ["It is registered with app.error", "It has four parameters: (err, req, res, next)", "It is named errorHandler", "It returns a promise"], 1, "Express identifies error middleware by its four-parameter signature.", "Count the parameters."), tf("A 500 response should include the stack trace in production.", false, "Stack traces are internal information; log them and return a generic message.", "Keep internals private.")],
    }),
    topic("handling-404", "404 handling", "Return a clear not-found response for unknown routes.", {
      objectives: ["Add a catch-all 404 handler", "Place it correctly", "Return JSON for API routes"],
      text: [
        "If no route matches, Express falls through to the end of the middleware stack and the request hangs unless you add a catch-all. Register `app.use((req, res) => res.status(404).json({ error: 'Not found' }))` after all routes and before the error handler.",
        "For an API that also serves an HTML site, return JSON for `/api` paths and an HTML page for others. A 404 handler is not an error handler: it has three parameters and does not receive an error.",
      ],
      code: { code: `app.use("/api", apiRouter);

// after every route
app.use((req, res) => {
  res.status(404).json({ error: { code: "NOT_FOUND", message: \`No route for \${req.method} \${req.url}\` } });
});

app.use(errorHandler);`, explanation: ["The API router handles known API paths.", "The catch-all runs when nothing matched.", "The error handler comes last."], runnable: false },
      mistake: { title: "Putting the 404 handler before the routes", body: "It would answer every request with 404. Order matters." },
      checks: [mcq("Where should the 404 handler be registered?", ["Before all routes", "After all routes and before the error handler", "Inside the error handler", "In server.js only"], 1, "It must run only when no route matched, so it goes after the routes.", "Last in the chain."), tf("A 404 handler has the signature (req, res, next).", true, "It is ordinary middleware, not an error handler.", "Three parameters.")],
    }),
    topic("static-files", "Static files", "Serve images, stylesheets and built front-end assets.", {
      objectives: ["Use express.static", "Mount static folders", "Configure caching"],
      text: [
        "`express.static(folder)` serves files from a folder. Mount it on a path such as `/public` or serve a built front end from the root. Files are streamed and the middleware sets `Content-Type` and caching headers automatically.",
        "In production, static assets are usually served by a CDN or reverse proxy rather than by Node.js, but for small applications and development, `express.static` is enough. Never serve a folder that contains source code or secrets.",
      ],
      code: { code: `app.use("/assets", express.static("public/assets", { maxAge: "1d" }));
app.use(express.static("dist")); // a built React app`, explanation: ["The first line serves files from public/assets under /assets with a one-day cache.", "The second serves a built front end from dist.", "Requests that do not match a file continue to the routes."], runnable: false },
      mistake: { title: "Serving the project root statically", body: "express.static('.') would expose source files, .env and node_modules. Serve only a dedicated public folder." },
      checks: [mcq("Which middleware serves static files?", ["express.json", "express.static", "express.urlencoded", "express.raw"], 1, "express.static serves files from a directory.", "Static files."), tf("It is safe to serve the project root with express.static.", false, "It would expose source code and secrets. Serve only a public folder.", "Never expose the root.")],
    }),
    topic("async-routes", "Async routes", "Handle promises in route handlers without losing errors.", {
      objectives: ["Write async handlers", "Forward rejections to the error handler", "Use a small async wrapper"],
      text: [
        "Route handlers can be `async`. In Express 5 a rejected promise is forwarded to the error handler automatically. In Express 4 you must catch and forward it yourself, usually with a small wrapper: `const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);`.",
        "Either way, never leave a rejection unhandled: it hangs the request in Express 4 and can crash the process. Avoid `await` inside a loop when the calls are independent; use `Promise.all`.",
      ],
      code: { code: `const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

app.get("/students/:id", asyncHandler(async (req, res) => {
  const student = await studentService.findById(Number(req.params.id));
  if (!student) return res.status(404).json({ error: "Not found" });
  res.json(student);
}));`, explanation: ["The wrapper catches any rejection and passes it to next().", "The handler itself stays clean and readable.", "This pattern works in every Express version."], runnable: false },
      mistake: { title: "Writing async handlers without a wrapper in Express 4", body: "A rejected promise is never forwarded, so the request hangs and the error disappears." },
      checks: [mcq("What does the asyncHandler wrapper do?", ["Makes handlers faster", "Catches rejected promises and forwards them to the error handler", "Retries failed requests", "Validates the body"], 1, "It ensures rejections reach the error handler instead of hanging the request.", "It forwards rejections."), tf("await inside a for loop runs requests one after another.", true, "Each await waits for the previous call; use Promise.all for independent work.", "Sequential awaits.")],
    }),
    topic("restful-apis-with-express", "RESTful APIs with Express", "Bring it together: a REST API with routers, controllers, services and error handling.", {
      objectives: ["Structure a REST API", "Use consistent responses", "Handle validation and errors uniformly"],
      text: [
        "A REST API in Express combines everything in this module: routers per resource, controllers that translate HTTP, services that hold rules, a validation step, a 404 handler and a central error handler. Responses follow one shape, and every endpoint uses the right method and status code.",
        "Before writing code, list the resources and the operations, then map them to method, URL, request body, success status and error statuses. That table becomes your documentation and your test plan.",
      ],
      diagram: { kind: "flow", title: "The API stack", nodes: [{ label: "helmet, cors, logger", tone: "accent" }, { label: "express.json()" }, { label: "auth middleware", tone: "warn" }, { label: "routers → controllers → services", tone: "good" }, { label: "404 handler" }, { label: "error handler", tone: "muted" }] },
      code: { code: `app.use(helmet());
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: "100kb" }));

app.use("/api/students", studentsRouter);
app.use("/api/classes", classesRouter);

app.use(notFound);
app.use(errorHandler);`, explanation: ["Security and logging come first.", "Parsers run before routes.", "Routers are mounted under /api.", "The 404 handler and error handler close the chain."], runnable: false },
      mistake: { title: "Inconsistent response shapes between endpoints", body: "Clients then need special cases. Pick one shape for success and one for errors and apply it everywhere." },
      checks: [mcq("In what order should the final middleware be registered?", ["Error handler, then 404", "404 handler, then error handler", "Both before routes", "Order does not matter"], 1, "The 404 handler catches unmatched routes, and the error handler must be last.", "404 before error."), tf("A REST API should use one consistent shape for errors.", true, "Clients can then handle failures in one place.", "Predictability.")],
    }),
  ],
  practical: topic("student-management-rest-api", "Practical: Build a complete student management REST API", "Implement a full CRUD API with validation, status codes and an in-memory store.", {
    objectives: ["Route requests by method and path", "Validate input and return correct status codes", "Keep data consistent across operations"],
    text: [
      "This practical is the Module 7 milestone: a student management API. Instead of a network server, you implement a single `handle(method, url, body)` function that returns `{ status, body }`. This is exactly how an Express controller behaves, and it makes every case testable.",
      "The store is an array of `{ id, name, score }` records. Implement list, read, create, replace, partial update and delete, with validation and the status codes a real API would return.",
    ],
    code: { code: `// The shape of every response
{ status: 200, body: { data: ... } }      // success
{ status: 404, body: { error: "Not found" } } // failure`, explanation: ["Success responses carry data.", "Errors carry a message.", "The status code tells the client what happened."] },
    steps: [
      { title: "List and read", body: "GET /students returns all; GET /students/:id returns one or 404." },
      { title: "Create", body: "POST /students validates name and score, assigns an id and returns 201." },
      { title: "Replace and update", body: "PUT requires name and score; PATCH updates only the fields provided." },
      { title: "Delete", body: "DELETE returns 204 with a null body, or 404 when the id is unknown." },
    ],
    checks: [mcq("Why return 204 from DELETE?", ["It is faster", "The request succeeded and there is no content to return", "It hides errors", "DELETE cannot return 200"], 1, "204 No Content is the conventional success response for a delete.", "No content to send.")],
    exercise: ex("m7-student-api", "Student management REST API", "build", "Implement `createApi()` so it returns a `handle(method, url, body)` function. The API manages an array of students `{ id, name, score }`, starting with `[{ id: 1, name: 'Ada', score: 92 }]`. Rules: `GET /students` returns `{ status: 200, body: students }`. `GET /students/:id` returns `{ status: 200, body: student }` or `{ status: 404, body: { error: 'Not found' } }`. `POST /students` validates that name is a non-empty string and score is a number from 0 to 100; on failure return `{ status: 400, body: { error: 'Invalid student' } }`; on success add the student with the next id and return `{ status: 201, body: student }`. `PUT /students/:id` validates the same way and replaces the whole record, returning 200 with the student, 404 when unknown, or 400 when invalid. `PATCH /students/:id` updates only the provided fields (still validating name and score when present) and returns 200, 404 or 400. `DELETE /students/:id` returns `{ status: 204, body: null }` or 404. Any other route returns 404 with the JSON error. Each call to createApi() must return a fresh store.", `function createApi() {
  const students = [{ id: 1, name: "Ada", score: 92 }];

  function valid(data) {
    // name must be a non-empty string, score a number from 0 to 100
  }

  return function handle(method, url, body) {
    // Route and respond with { status, body }
  };
}

const api = createApi();
console.log(api("GET", "/students"));
console.log(api("POST", "/students", { name: "Ben", score: 70 }));`, `function createApi() {
  const students = [{ id: 1, name: "Ada", score: 92 }];

  function valid(data) {
    if (!data || typeof data !== "object") return false;
    if ("name" in data && (typeof data.name !== "string" || data.name.trim() === "")) return false;
    if ("score" in data && (typeof data.score !== "number" || data.score < 0 || data.score > 100)) return false;
    return true;
  }

  return function handle(method, url, body) {
    const notFound = { status: 404, body: { error: "Not found" } };
    const invalid = { status: 400, body: { error: "Invalid student" } };

    if (method === "GET" && url === "/students") {
      return { status: 200, body: students };
    }

    const match = url.match(/^\\/students\\/(\\d+)$/);
    const id = match ? Number(match[1]) : null;
    const index = id === null ? -1 : students.findIndex((s) => s.id === id);

    if (method === "GET" && url === "/students") return { status: 200, body: students };
    if (method === "GET" && match) {
      return index === -1 ? notFound : { status: 200, body: students[index] };
    }

    if (method === "POST" && url === "/students") {
      if (!valid(body) || !("name" in body) || !("score" in body)) return invalid;
      const student = { id: students.length + 1, name: body.name.trim(), score: body.score };
      students.push(student);
      return { status: 201, body: student };
    }

    if (match && (method === "PUT" || method === "PATCH")) {
      if (index === -1) return notFound;
      if (!valid(body)) return invalid;
      if (method === "PUT" && (!("name" in body) || !("score" in body))) return invalid;
      const current = students[index];
      const updated = method === "PUT"
        ? { id: current.id, name: body.name.trim(), score: body.score }
        : { ...current, ...("name" in body ? { name: body.name.trim() } : {}), ...("score" in body ? { score: body.score } : {}) };
      students[index] = updated;
      return { status: 200, body: updated };
    }

    if (method === "DELETE" && match) {
      if (index === -1) return notFound;
      students.splice(index, 1);
      return { status: 204, body: null };
    }

    return notFound;
  };
}

const api = createApi();
console.log(api("GET", "/students"));
console.log(api("POST", "/students", { name: "Ben", score: 70 }));`, [
      test("lists students", "createApi()('GET', '/students')", { status: 200, body: [{ id: 1, name: "Ada", score: 92 }] }),
      test("reads one student", "createApi()('GET', '/students/1').body.name", "Ada"),
      test("unknown id returns 404", "createApi()('GET', '/students/99').status", 404),
      test("creates a student", "createApi()('POST', '/students', { name: 'Ben', score: 70 })", { status: 201, body: { id: 2, name: "Ben", score: 70 } }),
      test("rejects an invalid student", "createApi()('POST', '/students', { name: '', score: 200 }).status", 400),
      test("rejects a missing score", "createApi()('POST', '/students', { name: 'Cy' }).status", 400),
      test("PUT replaces the record", "(() => { const api = createApi(); return api('PUT', '/students/1', { name: 'Ada L', score: 100 }); })()", { status: 200, body: { id: 1, name: "Ada L", score: 100 } }),
      test("PATCH updates one field", "(() => { const api = createApi(); return api('PATCH', '/students/1', { score: 80 }).body; })()", { id: 1, name: "Ada", score: 80 }),
      test("PATCH on an unknown id returns 404", "createApi()('PATCH', '/students/9', { score: 50 }).status", 404),
      test("DELETE returns 204", "createApi()('DELETE', '/students/1')", { status: 204, body: null }),
      test("DELETE on an unknown id returns 404", "createApi()('DELETE', '/students/9').status", 404),
      test("unknown route returns 404", "createApi()('GET', '/classes').status", 404),
      test("stores are independent", "(() => { const a = createApi(); a('POST', '/students', { name: 'X', score: 50 }); return createApi()('GET', '/students').body.length; })()", 1),
    ], [
      "Match /students/:id with a regular expression and find the index.",
      "Write one valid() helper and require name and score for POST and PUT.",
      "PATCH keeps the existing fields and overrides only those provided.",
      "Return { status: 204, body: null } for a successful delete.",
    ], "Every endpoint follows the same rules a production API needs: correct methods, validated input, meaningful status codes and predictable bodies. The same design goes straight into the capstone.", 80),
    minutes: 60,
    quest: { title: "The City Without Roads", briefing: ["Express City has buildings but no roads. Requests arrive at the edge of town and nothing carries them to the right office.", "Build the city's API: list, read, create, update and delete, with proper validation and status codes. Then the city can run."], success: "Traffic flows through every route and the city council can finally manage its students.", failHint: "Check your status codes: 201 for create, 204 for delete, 400 for invalid input and 404 for unknown ids." },
  }),
  assessment: {
    title: "Express.js Assessment",
    passScore: 70,
    questions: [
      mcq("What does next() do in middleware?", ["Ends the response", "Passes control to the next middleware or route", "Throws an error", "Starts the server"], 1, "next() continues the pipeline; next(err) jumps to the error handler.", "It continues the chain."),
      mcq("How does Express identify error-handling middleware?", ["By its name", "It has four parameters (err, req, res, next)", "It is registered with app.error", "It returns a promise"], 1, "The four-parameter signature marks an error handler.", "Count the parameters."),
      mcq("Where should express.json() be registered?", ["After the routes", "Before the routes that read req.body", "In server.js only", "Inside a controller"], 1, "Middleware runs in order, so the parser must come before handlers that use req.body.", "Order matters."),
      mcq("What belongs in a controller?", ["SQL queries", "Reading the request, calling a service and writing the response", "URL definitions", "Static files"], 1, "Controllers translate between HTTP and application logic.", "HTTP translation."),
      mcq("Which status code should a successful create return?", ["200", "201", "204", "409"], 1, "201 Created is correct when a new resource is created.", "Created."),
      predict("What is req.params.id for this request?", `// route: app.get("/students/:id", handler)\n// request: GET /students/42\nconsole.log(typeof req.params.id, req.params.id);`, ["number 42", "string \"42\"", "string \"id\"", "undefined"], 1, "Route parameters are always strings, so the value is the string \"42\".", "Parameters are not converted."),
      mcq("Why mount routers with a prefix?", ["To make URLs longer", "To group related routes and apply shared middleware", "To enable CORS", "To serve static files"], 1, "Routers group related routes under a path and can share middleware.", "Grouping."),
      mcq("What is the purpose of a 404 handler?", ["To catch errors", "To respond when no route matched", "To parse the body", "To authenticate users"], 1, "The catch-all runs after all routes and returns a not-found response.", "Nothing matched."),
      mcq("Which package sets security headers?", ["morgan", "helmet", "multer", "cors"], 1, "helmet sets a collection of security-related response headers.", "Named after a helmet."),
      tf("In Express 5 a rejected promise in a route handler is forwarded to the error handler.", true, "Express 5 handles rejected promises automatically; Express 4 needs a wrapper.", "A change in version 5."),
      order("Arrange the middleware in the correct registration order.", ["app.use(helmet())", "app.use(express.json())", "app.use('/students', studentsRouter)", "app.use(notFound)", "app.use(errorHandler)"], [0, 1, 2, 3, 4], "Security headers and parsers first, then routes, then the 404 handler and finally the error handler.", "Parsers before routes; error handler last."),
    ],
  },
};
