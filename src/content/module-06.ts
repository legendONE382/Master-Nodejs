import { ex, mcq, order, predict, test, tf, topic, type ModuleSpec } from "./author.ts";

export const module06: ModuleSpec = {
  slug: "http-and-web-development",
  title: "HTTP and Web Development",
  description:
    "Understand the protocol that powers the web: requests and responses, methods, status codes, headers, bodies, URL and query parameters, JSON, REST design, versioning, CORS, cookies and sessions. Then build a server without a framework.",
  order: 6,
  region: {
    slug: "http-harbor",
    name: "HTTP Harbor",
    tagline: "Every request docks here, and every response sets sail.",
    theme: { ground: "#3f6a8a", groundAlt: "#365c78", path: "#d7cfc0", accent: "#ffc857", water: "#24527a", prop: "crates" },
    mentor: { name: "Captain Req", role: "Harbour Master", color: "#2f5fa8" },
    world: { x: 0.56, y: 0.3 },
  },
  topics: [
    topic("http-protocol", "HTTP", "The request-response protocol that browsers, apps and servers use to talk to each other.", {
      objectives: ["Describe what HTTP is", "Explain statelessness", "Distinguish HTTP from HTTPS"],
      text: [
        "**HTTP** (HyperText Transfer Protocol) is the application protocol of the web. A client sends a **request** to a server, and the server sends back a **response**. The protocol defines the format of both: a start line, headers and an optional body. HTTP is text-based, which makes it easy to inspect with developer tools or `curl`.",
        "HTTP is **stateless**: each request is independent and the server remembers nothing between requests unless the application adds a mechanism such as cookies or tokens. **HTTPS** is the same protocol carried over TLS, which encrypts the traffic and verifies the server's identity.",
      ],
      diagram: { kind: "sequence", title: "A request and its response", nodes: [{ label: "Client", note: "GET /students HTTP/1.1", tone: "accent" }, { label: "Server", note: "200 OK with JSON body", tone: "good" }] },
      code: { language: "bash", code: `$ curl -i http://localhost:3000/students
HTTP/1.1 200 OK
content-type: application/json

[{"name":"Ada","score":92}]`, explanation: ["curl -i shows the response headers as well as the body.", "The first line is the status line.", "The body follows a blank line."], runnable: false },
      mistake: { title: "Thinking HTTP remembers previous requests", body: "Each request stands alone. Sessions are built on top of HTTP with cookies or tokens." },
      checks: [mcq("What does stateless mean in HTTP?", ["The server cannot store files", "Each request is independent and carries no memory of previous ones", "Requests have no body", "Only GET is allowed"], 1, "The protocol itself keeps no state between requests.", "The server does not remember you."), tf("HTTPS is HTTP carried over an encrypted TLS connection.", true, "HTTPS adds encryption and server identity verification to HTTP.", "The S stands for secure.")],
    }),
    topic("client-server-architecture", "Client-server architecture", "How responsibilities are split between the client that asks and the server that answers.", {
      objectives: ["Define client and server", "Explain the separation of concerns", "Describe a three-tier application"],
      text: [
        "In the **client-server** model, the client (a browser, a mobile app, another server) initiates requests, and the server responds with data or actions. The server owns the data and the rules; the client owns the presentation. This split lets many clients share one source of truth.",
        "A typical web application has three tiers: the **presentation** tier (the browser or app), the **application** tier (your Node.js server, which validates input and applies business rules) and the **data** tier (the database). Keeping business rules on the server means every client behaves consistently and the rules cannot be bypassed from the browser.",
      ],
      diagram: { kind: "flow", title: "Three tiers", nodes: [{ label: "Browser", note: "presentation", tone: "accent" }, { label: "Node.js server", note: "business rules", tone: "good" }, { label: "Database", note: "stored data", tone: "warn" }] },
      code: { code: `// The server is the source of truth for rules
function canEnrol(student, course) {
  return student.score >= course.minimumScore && !course.full;
}
console.log(canEnrol({ score: 80 }, { minimumScore: 60, full: false }));`, explanation: ["This rule lives on the server, so every client gets the same answer.", "A browser could be modified to bypass a client-side check.", "Returning data without the rule would leak business logic into every client."] },
      mistake: { title: "Trusting the client to enforce rules", body: "Anyone can send any request. Validate and authorise on the server, always." },
      checks: [mcq("Where should business rules be enforced?", ["In the browser only", "On the server", "In CSS", "In the URL"], 1, "The server is the only place a rule cannot be bypassed, because clients can be modified.", "Which side can you not trust?"), tf("A mobile app and a browser can share the same server API.", true, "An API is a contract that any client can use, which is the benefit of the client-server split.", "Many clients, one API.")],
    }),
    topic("requests-and-responses", "Requests and responses", "The anatomy of an HTTP request and the response that comes back.", {
      objectives: ["Name the parts of a request", "Name the parts of a response", "Read a raw exchange"],
      text: [
        "A request contains a **method** and a **target** (`GET /students/3 HTTP/1.1`), **headers** (metadata such as `Accept` and `Authorization`), and for some methods a **body**. A response contains a **status line** (`HTTP/1.1 200 OK`), **headers** (such as `Content-Type`) and an optional **body**.",
        "Headers are case-insensitive names with values. A few matter constantly: `Content-Type` describes the body format, `Accept` says what formats the client can handle, `Authorization` carries credentials and `Cache-Control` controls caching.",
      ],
      code: { code: `const request = {
  method: "POST",
  url: "/students",
  headers: { "content-type": "application/json", accept: "application/json" },
  body: '{"name":"Ada","score":92}',
};

const response = {
  status: 201,
  headers: { "content-type": "application/json" },
  body: '{"id":1,"name":"Ada"}',
};
console.log(request.method, request.url, response.status);`, explanation: ["The method and URL identify what the client wants.", "Content-Type tells the server how to parse the body.", "The response status and body tell the client what happened."] },
      mistake: { title: "Ignoring the status code", body: "A response with a body can still be an error. Always check the status before using the data." },
      checks: [mcq("Which header describes the format of a request body?", ["Accept", "Content-Type", "Authorization", "Host"], 1, "Content-Type describes the body being sent; Accept describes what the client wants back.", "It describes the content."), tf("A response always has a body.", false, "Responses such as 204 No Content have no body.", "Some statuses have no content.")],
    }),
    topic("http-methods", "GET, POST, PUT, PATCH and DELETE", "The verbs of HTTP and what each one means.", {
      objectives: ["Match methods to operations", "Know which methods are safe and idempotent", "Use the right status codes"],
      text: [
        "**GET** reads a resource and must not change anything. **POST** creates a new resource or triggers an action. **PUT** replaces a resource with the complete new version. **PATCH** updates part of a resource. **DELETE** removes a resource. Using the right verb makes an API predictable and lets caches and proxies behave correctly.",
        "Two properties matter. A method is **safe** if it does not modify data (GET, HEAD, OPTIONS). A method is **idempotent** if repeating it has the same effect as doing it once (GET, PUT, DELETE). POST is neither: repeating a POST can create two records, which is why payment forms use idempotency keys.",
      ],
      diagram: { kind: "compare", title: "Methods at a glance", nodes: [{ label: "GET", note: "read · safe · idempotent", tone: "good" }, { label: "POST", note: "create · not idempotent", tone: "warn" }, { label: "PUT", note: "replace · idempotent" }, { label: "PATCH", note: "partial update" }, { label: "DELETE", note: "remove · idempotent" }] },
      code: { code: `const routes = [
  ["GET", "/students", "list students"],
  ["GET", "/students/:id", "read one student"],
  ["POST", "/students", "create a student"],
  ["PUT", "/students/:id", "replace a student"],
  ["PATCH", "/students/:id", "update part of a student"],
  ["DELETE", "/students/:id", "delete a student"],
];
console.log(routes.map((r) => r.join(" ")).join("\\n"));`, explanation: ["The same URL behaves differently depending on the method.", "The collection URL takes GET and POST.", "The item URL takes GET, PUT, PATCH and DELETE."] },
      mistake: { title: "Using GET to delete or change data", body: "GET must be safe: links, prefetching and crawlers follow GET requests automatically. Use POST, PUT, PATCH or DELETE for changes." },
      checks: [mcq("Which method is both safe and idempotent?", ["POST", "GET", "PATCH", "DELETE"], 1, "GET only reads data and repeating it changes nothing.", "It reads without modifying."), mcq("Which method replaces a resource completely?", ["PATCH", "PUT", "POST", "GET"], 1, "PUT sends the full new representation; PATCH sends only the fields to change.", "Full replacement.")],
    }),
    topic("http-status-codes", "HTTP status codes", "What the three-digit code in a response tells the client.", {
      objectives: ["Group status codes by class", "Choose correct codes", "Avoid misusing 200 for errors"],
      text: [
        "Status codes are grouped by first digit. **1xx** informational. **2xx** success: 200 OK, 201 Created, 204 No Content. **3xx** redirection: 301 Moved Permanently, 304 Not Modified. **4xx** client errors: 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 409 Conflict, 422 Unprocessable Content, 429 Too Many Requests. **5xx** server errors: 500 Internal Server Error, 502 Bad Gateway, 503 Service Unavailable.",
        "Choose codes that describe what happened, because clients and monitoring tools rely on them. Return 201 with a `Location` header after creating a resource, 204 after a successful delete, 400 for malformed input, 401 when credentials are missing or invalid, 403 when the user is known but not allowed, and 404 when the resource does not exist.",
      ],
      code: { code: `function statusFor(action) {
  switch (action) {
    case "created": return 201;
    case "deleted": return 204;
    case "invalid": return 400;
    case "unauthenticated": return 401;
    case "forbidden": return 403;
    case "missing": return 404;
    default: return 200;
  }
}
console.log(statusFor("created"), statusFor("missing"));`, explanation: ["Each outcome maps to the status that describes it.", "401 means 'who are you'; 403 means 'you may not'.", "Clients can react to codes without parsing the body."] },
      mistake: { title: "Returning 200 with an error body", body: "A 200 tells caches and monitoring that everything is fine. Use a 4xx or 5xx status for failures." },
      checks: [mcq("Which status code means the request succeeded and a resource was created?", ["200", "201", "204", "302"], 1, "201 Created is the correct response to a successful POST that creates a resource.", "Created."), mcq("What is the difference between 401 and 403?", ["No difference", "401 means not authenticated; 403 means authenticated but not allowed", "401 is for servers", "403 means not found"], 1, "401 asks the client to authenticate; 403 refuses the request even though the client is known.", "Who are you versus you may not.")],
    }),
    topic("http-headers", "Headers", "The metadata that travels with every request and response.", {
      objectives: ["Read and set common headers", "Explain Content-Type and Accept", "Use caching and security headers"],
      text: [
        "Headers carry metadata. Request headers include `Accept` (formats the client understands), `Content-Type` (format of the body), `Authorization` (credentials), `User-Agent` and `Cookie`. Response headers include `Content-Type`, `Content-Length`, `Cache-Control`, `Location` (for redirects and created resources), `Set-Cookie` and security headers such as `Strict-Transport-Security` and `X-Content-Type-Options`.",
        "Header names are case-insensitive and values are strings. Some headers are hop-by-hop or managed by the server, but most can be read in your handler and set on the response before you end it.",
      ],
      code: { code: `const headers = {
  "content-type": "application/json",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
};

console.log(headers["content-type"]);
console.log(Object.entries(headers).map(([k, v]) => \`\${k}: \${v}\`).join("\\n"));`, explanation: ["content-type describes the response body.", "cache-control: no-store tells browsers not to cache the response.", "x-content-type-options prevents MIME sniffing."] },
      mistake: { title: "Setting the wrong Content-Type", body: "Sending JSON with text/plain makes clients treat it as text. Always match the header to the body." },
      checks: [mcq("Which header prevents a browser from guessing the type of a response?", ["Cache-Control", "X-Content-Type-Options", "Accept", "Location"], 1, "X-Content-Type-Options: nosniff stops MIME sniffing.", "It is a security header."), tf("Header names are case-insensitive.", true, "Content-Type and content-type are the same header.", "HTTP header names are not case sensitive.")],
    }),
    topic("request-bodies", "Request bodies", "Send and receive data in the body of a request.", {
      objectives: ["Read a request body", "Parse JSON safely", "Handle large and malformed bodies"],
      text: [
        "Methods such as POST, PUT and PATCH carry a body. The server must read the whole body before parsing it, and the format is given by the `Content-Type` header: `application/json` for JSON, `application/x-www-form-urlencoded` for HTML forms, `multipart/form-data` for file uploads.",
        "Never trust the body. Parse it inside try/catch, validate the shape and set a size limit so a huge request cannot exhaust memory. A malformed body should produce a 400 response with a clear message, not a 500.",
      ],
      code: { code: `function parseBody(raw, contentType) {
  if (!raw) return null;
  if (contentType === "application/json") {
    try {
      return JSON.parse(raw);
    } catch {
      throw new Error("Invalid JSON body");
    }
  }
  return raw;
}

console.log(parseBody('{"name":"Ada"}', "application/json").name);
try {
  parseBody("{oops", "application/json");
} catch (error) {
  console.log(error.message);
}`, explanation: ["An empty body returns null.", "JSON is parsed inside try/catch so malformed input produces a clear error.", "Other content types are returned as text for further handling."] },
      mistake: { title: "Parsing the body without a size limit", body: "An attacker can send gigabytes. Enforce a maximum body size and return 413 when it is exceeded." },
      checks: [mcq("What should a server do with a malformed JSON body?", ["Crash", "Return 400 with a clear message", "Return 200", "Ignore the request"], 1, "Malformed input is a client error: respond with 400 and a helpful message.", "It is the client's mistake."), tf("The Content-Type header tells the server how to parse the body.", true, "Content-Type describes the format of the body being sent.", "It describes the content.")],
    }),
    topic("url-parameters", "URL parameters", "Identify a specific resource with path parameters.", {
      objectives: ["Design resource URLs", "Read path parameters", "Validate parameter values"],
      text: [
        "A path parameter identifies a specific resource: `/students/42` refers to student 42. The colon syntax used by frameworks (`/students/:id`) names the variable part. Path parameters are part of the resource's identity, so they belong in the URL even when the value is a number or a slug.",
        "Always validate path parameters. An id that is not a number, or a slug with unexpected characters, should produce a 400 or 404 rather than reaching the database.",
      ],
      code: { code: `function matchPath(pattern, url) {
  const patternParts = pattern.split("/");
  const urlParts = url.split("/");
  if (patternParts.length !== urlParts.length) return null;
  const params = {};
  for (let i = 0; i < patternParts.length; i++) {
    if (patternParts[i].startsWith(":")) {
      params[patternParts[i].slice(1)] = urlParts[i];
    } else if (patternParts[i] !== urlParts[i]) {
      return null;
    }
  }
  return params;
}

console.log(matchPath("/students/:id", "/students/42"));
console.log(matchPath("/students/:id", "/classes/42"));`, explanation: ["Segments starting with a colon capture the corresponding URL part.", "A length or literal mismatch returns null.", "The captured values can then be validated."] },
      mistake: { title: "Putting filters in path parameters", body: "/students/passing is a different resource, not a filter. Use a query parameter: /students?status=passing." },
      checks: [mcq("In /students/:id, what is :id?", ["A query parameter", "A path parameter that captures the value in that position", "A header", "A fragment"], 1, "The colon marks a variable path segment that the router captures.", "It names the variable part."), tf("Path parameter values should be validated before use.", true, "They come from the client and can be anything, including values that would break a query.", "Client input is untrusted.")],
    }),
    topic("query-parameters", "Query parameters", "Filter, sort, paginate and search with the query string.", {
      objectives: ["Read query parameters", "Design filtering and pagination", "Provide sensible defaults"],
      text: [
        "The query string follows the path: `/students?city=Lagos&page=2&sort=name`. Query parameters are optional modifiers: filters, sorting, pagination and search terms. They do not identify a resource; they change how a collection is returned.",
        "Read them with `URLSearchParams`, give every parameter a default, and validate types and ranges. A page number that is negative, a limit of 100000 or an unknown sort field should be rejected or clamped with a 400 response.",
      ],
      code: { code: `function readQuery(url) {
  const params = new URL(url, "http://localhost").searchParams;
  const page = Math.max(1, Number(params.get("page") ?? 1) || 1);
  const limit = Math.min(100, Number(params.get("limit") ?? 20) || 20);
  return { city: params.get("city"), page, limit };
}

console.log(readQuery("/students?city=Lagos&page=2"));
console.log(readQuery("/students?page=-5&limit=9999"));`, explanation: ["Defaults apply when a parameter is missing.", "Values are converted to numbers and clamped to safe ranges.", "Unknown parameters are simply ignored unless you choose to reject them."] },
      mistake: { title: "Trusting limit from the client", body: "A limit of 1000000 can exhaust memory. Clamp it to a maximum your server can handle." },
      checks: [mcq("Where should a filter such as city belong?", ["Path: /students/Lagos", "Query: /students?city=Lagos", "Header", "Body of a GET"], 1, "Filters modify how a collection is returned, so they belong in the query string.", "It is a modifier, not an identity."), predict("What does this print for limit?", `const p = new URL("/s?limit=9999", "http://x").searchParams;\nconsole.log(Math.min(100, Number(p.get("limit"))));`, ["9999", "100", "NaN", "0"], 1, "The value is clamped to the maximum of 100.", "Math.min applies the cap.")],
    }),
    topic("json-over-http", "JSON over HTTP", "Send structured data between client and server as JSON.", {
      objectives: ["Send and receive JSON", "Set the correct Content-Type", "Design a consistent response shape"],
      text: [
        "JSON is the default data format for HTTP APIs. A JSON API sets `Content-Type: application/json` on responses and expects `Content-Type: application/json` on request bodies. Clients parse the body with `response.json()`; servers parse it with `JSON.parse` or a body parser.",
        "Consistency matters more than cleverness. Many teams wrap successful payloads in a single object (`{ \"data\": ... }`) and errors in `{ \"error\": { \"code\": \"...\", \"message\": \"...\" } }`, so clients can handle both without guessing.",
      ],
      code: { code: `function jsonResponse(status, payload) {
  return {
    status,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  };
}

console.log(jsonResponse(200, { data: [{ id: 1, name: "Ada" }] }));
console.log(jsonResponse(404, { error: { code: "NOT_FOUND", message: "Student not found" } }));`, explanation: ["Every response has the same structure: status, headers, body.", "Success and error payloads follow a consistent shape.", "The body is a JSON string, exactly as it travels over the network."] },
      mistake: { title: "Returning bare arrays at the top level", body: "A bare array cannot be extended with metadata such as pagination. Wrap it in an object." },
      checks: [mcq("Which Content-Type should a JSON API response use?", ["text/plain", "application/json", "text/html", "application/xml"], 1, "application/json tells clients how to parse the body.", "The JSON media type."), tf("A consistent error shape helps clients handle failures.", true, "When every error has the same structure, client code can handle it in one place.", "Predictable structure.")],
    }),
    topic("rest-apis", "REST APIs", "Design an API around resources, methods and representations.", {
      objectives: ["Explain what REST is", "Model resources and collections", "Use methods and status codes correctly"],
      text: [
        "**REST** (Representational State Transfer) is an architectural style for networked applications. A REST API organises data into **resources** (students, classes, grades), each with a stable URL. Clients interact with resources using HTTP methods, and the server returns **representations** of them, usually JSON.",
        "A REST API is stateless: every request contains everything the server needs, including credentials. The same resource can have several representations (JSON, CSV) and the URL identifies the resource, not the format. Following these constraints makes the API easy to cache, scale and understand.",
      ],
      diagram: { kind: "flow", title: "REST in one picture", nodes: [{ label: "/students", note: "collection", tone: "accent" }, { label: "GET", note: "list" }, { label: "POST", note: "create", tone: "good" }, { label: "/students/42", note: "item" }, { label: "GET PUT PATCH DELETE", note: "read, replace, update, remove" }] },
      code: { code: `// A REST design for students
const api = {
  "GET    /students": "list students (filters in the query string)",
  "POST   /students": "create a student",
  "GET    /students/:id": "read one student",
  "PUT    /students/:id": "replace a student",
  "PATCH  /students/:id": "update fields of a student",
  "DELETE /students/:id": "delete a student",
};
console.log(Object.keys(api).join("\\n"));`, explanation: ["Collections and items have separate URLs.", "The method expresses the action; the URL expresses the resource.", "Filters and pagination go in the query string."] },
      mistake: { title: "Verbs in URLs", body: "/getStudent?id=3 is not RESTful. Use GET /students/3. The method is the verb." },
      checks: [mcq("Which URL and method should create a student?", ["GET /createStudent", "POST /students", "PUT /students/create", "GET /students/new"], 1, "POST to the collection creates a new resource.", "The method carries the verb."), tf("A REST API should keep session state on the server between requests.", false, "REST is stateless: each request carries its own credentials and context.", "Statelessness is a REST constraint.")],
    }),
    topic("rest-principles", "REST principles", "The constraints that make an API predictable.", {
      objectives: ["List the main REST constraints", "Explain statelessness and uniform interface", "Apply cacheability"],
      text: [
        "REST defines six constraints: **client-server** separation, **statelessness**, **cacheability**, a **uniform interface**, **layered system** and optionally **code on demand**. The uniform interface is the part you design every day: resources identified by URLs, manipulation through representations, self-descriptive messages (correct methods, status codes and headers) and hypermedia links where useful.",
        "Cacheability matters for performance: responses should say whether they can be cached (`Cache-Control`). Statelessness matters for scaling: any server can handle any request because nothing is stored between them.",
      ],
      code: { code: `// Self-descriptive: method, URL, status and headers all carry meaning
const readStudent = {
  method: "GET",
  url: "/students/42",
  response: { status: 200, headers: { "content-type": "application/json", "cache-control": "private, max-age=60" } },
};
console.log(readStudent.response.headers["cache-control"]);`, explanation: ["The method and URL identify the operation and the resource.", "The status and headers describe the result without reading the body.", "Cache-Control says how long the response may be reused."] },
      mistake: { title: "Storing session data in server memory", body: "It breaks statelessness and prevents horizontal scaling. Use tokens or a shared session store." },
      checks: [mcq("Why is statelessness useful?", ["It makes URLs shorter", "Any server can handle any request, so the system scales horizontally", "It removes the need for HTTPS", "It speeds up the database"], 1, "With no server-side session state, requests can be distributed across servers freely.", "Scaling is the benefit."), mcq("Which header tells clients whether a response can be cached?", ["Accept", "Cache-Control", "Location", "Host"], 1, "Cache-Control describes caching behaviour.", "It controls the cache.")],
    }),
    topic("api-endpoint-design", "API endpoint design", "Name, structure and document endpoints so clients can guess them.", {
      objectives: ["Name resources with plural nouns", "Nest related resources sensibly", "Design predictable responses"],
      text: [
        "Good endpoint design is boring in the best way. Use **plural nouns** for collections (`/students`, `/classes`), nest related resources one level deep (`/classes/7/students`), keep filters in the query string and use the HTTP method for the action. Avoid deep nesting beyond two levels; `/classes/7/students/3/grades` is hard to maintain.",
        "Return consistent shapes, document every endpoint (method, URL, parameters, request and response examples, status codes) and version the API before the first breaking change.",
      ],
      code: { code: `const endpoints = [
  "GET    /classes",
  "GET    /classes/:id",
  "GET    /classes/:id/students?page=1&limit=20",
  "POST   /classes/:id/students",
  "GET    /students/:id/grades",
];
console.log(endpoints.join("\\n"));`, explanation: ["Collections use plural nouns.", "Related resources are nested one level.", "Filtering and pagination use the query string."] },
      mistake: { title: "Inconsistent naming", body: "Mixing /getStudents, /student/list and /students makes the API impossible to guess. Pick one convention and apply it everywhere." },
      checks: [mcq("Which URL follows REST naming conventions?", ["/getAllStudents", "/students", "/student/list", "/api/fetchStudents"], 1, "A plural noun for the collection, with the method carrying the action.", "Nouns, not verbs."), tf("Deeply nested URLs are recommended.", false, "One level of nesting is usually enough; deeper nesting becomes brittle.", "Keep it shallow.")],
    }),
    topic("api-versioning", "API versioning", "Evolve an API without breaking the clients that depend on it.", {
      objectives: ["Explain why versioning is needed", "Compare versioning strategies", "Know what counts as a breaking change"],
      text: [
        "Once clients depend on an API, changing it can break them. **Breaking changes** include removing a field, renaming a field, changing a type, changing status codes or making an optional parameter required. Adding an optional field or a new endpoint is usually not breaking.",
        "Common strategies: a **URL prefix** (`/v1/students`, simple and visible), a **header** (`Accept: application/vnd.app.v1+json`, keeps URLs clean) or a **query parameter**. Whatever you choose, support the old version for a documented period and tell clients when it will be retired.",
      ],
      code: { code: `const versions = {
  "/v1/students": { fields: ["id", "name"] },
  "/v2/students": { fields: ["id", "name", "score"] },
};
console.log(versions["/v1/students"].fields.join(", "));
console.log(versions["/v2/students"].fields.join(", "));`, explanation: ["v2 adds a field, which is backwards compatible for existing clients.", "A URL prefix is the most visible versioning strategy.", "Removing a field would be a breaking change requiring a new version."] },
      mistake: { title: "Versioning from day one without need", body: "Start with v1 in the URL; it costs nothing and gives you room to evolve." },
      checks: [mcq("Which change is usually NOT breaking?", ["Removing a field", "Renaming a field", "Adding an optional field to a response", "Changing a field's type"], 2, "Adding an optional field does not break existing clients.", "Existing clients keep working."), mcq("Which versioning strategy is the most visible?", ["URL prefix", "Custom header", "Query parameter", "Subdomain"], 0, "A URL prefix such as /v1/ is easy to see, test and route.", "You can see it in the address.")],
    }),
    topic("cors", "CORS", "Why browsers block cross-origin requests, and how to allow the ones you intend.", {
      objectives: ["Explain the same-origin policy", "Describe preflight requests", "Configure CORS correctly"],
      text: [
        "The **same-origin policy** stops a page on one origin (scheme, host and port) from reading responses from another. **CORS** (Cross-Origin Resource Sharing) lets a server relax that rule for chosen origins using response headers: `Access-Control-Allow-Origin`, `Access-Control-Allow-Methods`, `Access-Control-Allow-Headers` and `Access-Control-Allow-Credentials`.",
        "For non-simple requests (for example `PUT` or a JSON body with custom headers) the browser first sends a **preflight** `OPTIONS` request. The server must answer it with the allowed methods and headers. CORS is a browser mechanism: it does not protect your API from requests made by scripts, curl or other servers, so it is never a substitute for authentication.",
      ],
      diagram: { kind: "sequence", title: "Preflight", nodes: [{ label: "Browser", note: "OPTIONS /students", tone: "accent" }, { label: "Server", note: "204 with Access-Control-Allow-* headers", tone: "good" }, { label: "Browser", note: "PUT /students", tone: "accent" }, { label: "Server", note: "200 OK" }] },
      code: { code: `const allowed = ["https://app.example.edu"];
function corsHeaders(origin) {
  const headers = { vary: "Origin" };
  if (allowed.includes(origin)) {
    headers["access-control-allow-origin"] = origin;
    headers["access-control-allow-methods"] = "GET,POST,PUT,PATCH,DELETE";
    headers["access-control-allow-headers"] = "content-type,authorization";
  }
  return headers;
}
console.log(corsHeaders("https://app.example.edu"));
console.log(corsHeaders("https://evil.example"));`, explanation: ["Only listed origins receive the allow header.", "Vary: Origin tells caches that the response depends on the request origin.", "Unknown origins get no CORS headers, so the browser blocks the response."] },
      mistake: { title: "Using Access-Control-Allow-Origin: * with credentials", body: "Browsers reject the wildcard when credentials are included. Echo a specific allowed origin and add Vary: Origin." },
      checks: [mcq("What is a preflight request?", ["A cached response", "An OPTIONS request the browser sends before a non-simple cross-origin request", "A redirect", "A health check"], 1, "The browser checks with OPTIONS whether the real request is allowed.", "It comes before the real request."), tf("CORS protects an API from requests made with curl.", false, "CORS is enforced by browsers only. Any other client can send any request, so authentication and authorisation are still required.", "Only browsers enforce it.")],
    }),
    topic("cookies-and-sessions", "Cookies and sessions", "Keep state between requests with cookies, and secure them properly.", {
      objectives: ["Explain what cookies and sessions are", "Set cookie attributes", "Understand session storage options"],
      text: [
        "A **cookie** is a small key-value pair the server sets with `Set-Cookie` and the browser sends back with every request to that origin. A **session** is server-side data, usually identified by a cookie containing a random session id. Because HTTP is stateless, cookies and sessions are how the web adds state.",
        "Secure the cookie: `HttpOnly` stops JavaScript from reading it (protects against XSS), `Secure` sends it only over HTTPS, `SameSite=Lax` or `Strict` limits cross-site sending (protects against CSRF), and `Max-Age` or `Expires` controls lifetime. Store session data in a shared store (Redis or a database) when you run more than one server.",
      ],
      code: { code: `function sessionCookie(id) {
  return [
    \`sid=\${id}\`,
    "HttpOnly",
    "Secure",
    "SameSite=Lax",
    "Path=/",
    "Max-Age=86400",
  ].join("; ");
}
console.log(sessionCookie("abc123"));`, explanation: ["HttpOnly hides the cookie from JavaScript.", "Secure restricts it to HTTPS.", "SameSite=Lax blocks most cross-site requests from sending it.", "Max-Age sets the lifetime in seconds."] },
      mistake: { title: "Storing sessions in server memory", body: "Restarting the server logs everyone out, and multiple servers do not share the session. Use a shared store." },
      checks: [mcq("Which cookie attribute prevents JavaScript from reading the cookie?", ["Secure", "HttpOnly", "SameSite", "Path"], 1, "HttpOnly hides the cookie from document.cookie, which limits the impact of XSS.", "It is not accessible from scripts."), mcq("What does SameSite=Lax protect against?", ["SQL injection", "Cross-site request forgery", "Denial of service", "XSS"], 1, "SameSite limits when the browser sends the cookie on cross-site requests, which blocks most CSRF.", "It limits cross-site sending.")],
    }),
  ],
  practical: topic("http-server-without-express", "Practical: Create an HTTP server without Express", "Write a request handler that routes by method and URL, reads JSON bodies and sends correct status codes.", {
    objectives: ["Route requests by method and URL", "Parse a JSON body and validate it", "Send status codes, headers and a body"],
    text: [
      "Before using a framework, build a server the raw way once. You will write a `handleRequest(req, res)` function that receives a request object and writes to a response object. The exercise provides a small response recorder so the tests can inspect the status, headers and body without a network.",
      "Implement the routes: `GET /` returns a plain-text greeting, `GET /students` returns the JSON list, `POST /students` validates the body and returns 201 with the created record, and anything else returns 404 with a JSON error. Every response must set a `content-type` header.",
    ],
    code: { code: `// The response recorder used by the exercise
function createResponse() {
  return {
    status: 0,
    headers: {},
    body: "",
    writeHead(status, headers) { this.status = status; this.headers = headers || {}; },
    end(chunk) { this.body = chunk || ""; },
  };
}`, explanation: ["writeHead stores the status and headers.", "end stores the body.", "Tests inspect these fields after calling the handler."] },
    steps: [
      { title: "Match the route", body: "Compare req.method and req.url; use a path parameter for /students/:id." },
      { title: "Read the body", body: "For POST, parse req.body as JSON inside try/catch." },
      { title: "Validate", body: "A student needs a non-empty name and a numeric score from 0 to 100." },
      { title: "Respond", body: "Set content-type, choose the status and call res.end with a string." },
    ],
    checks: [mcq("Why must res.end() be called?", ["To set the status", "To finish the response so the client stops waiting", "To close the database", "To read the body"], 1, "A response that is never ended leaves the client waiting.", "It completes the response.")],
    exercise: ex("m6-raw-handler", "HTTP request handler", "build", "Implement `handleRequest(req, res)` and use the provided `createResponse()` in the tests. The `students` array holds `{ id, name, score }` records. Requirements: `GET /` responds 200 with `content-type: text/plain` and the body `Runtime Academy API`. `GET /students` responds 200 with `content-type: application/json` and the JSON array. `GET /students/:id` responds 200 with that student as JSON, or 404 with `{ \"error\": \"Not found\" }` as JSON when the id is unknown. `POST /students` reads `req.body` (a JSON string), responds 400 with `{ \"error\": \"Invalid student\" }` when the name is missing or the score is not a number from 0 to 100, otherwise responds 201 with the created student as JSON (id = students.length + 1). Any other method or URL responds 404 with the JSON error. Always call `res.writeHead(status, headers)` before `res.end(body)`.", `const students = [{ id: 1, name: "Ada", score: 92 }];

function createResponse() {
  return {
    status: 0,
    headers: {},
    body: "",
    writeHead(status, headers) { this.status = status; this.headers = headers || {}; },
    end(chunk) { this.body = chunk || ""; },
  };
}

function handleRequest(req, res) {
  // Route by method and URL, then respond
}

const res = createResponse();
handleRequest({ method: "GET", url: "/students" }, res);
console.log(res.status, res.body);`, `const students = [{ id: 1, name: "Ada", score: 92 }];

function createResponse() {
  return {
    status: 0,
    headers: {},
    body: "",
    writeHead(status, headers) { this.status = status; this.headers = headers || {}; },
    end(chunk) { this.body = chunk || ""; },
  };
}

function json(res, status, payload) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(payload));
}

function handleRequest(req, res) {
  const { method, url } = req;

  if (method === "GET" && url === "/") {
    res.writeHead(200, { "content-type": "text/plain" });
    return res.end("Runtime Academy API");
  }

  if (method === "GET" && url === "/students") {
    return json(res, 200, students);
  }

  const match = url.match(/^\\/students\\/(\\d+)$/);
  if (method === "GET" && match) {
    const student = students.find((s) => s.id === Number(match[1]));
    if (!student) return json(res, 404, { error: "Not found" });
    return json(res, 200, student);
  }

  if (method === "POST" && url === "/students") {
    let body;
    try {
      body = JSON.parse(req.body || "{}");
    } catch {
      return json(res, 400, { error: "Invalid student" });
    }
    const valid =
      body &&
      typeof body.name === "string" &&
      body.name.trim() !== "" &&
      typeof body.score === "number" &&
      body.score >= 0 &&
      body.score <= 100;
    if (!valid) return json(res, 400, { error: "Invalid student" });
    const student = { id: students.length + 1, name: body.name.trim(), score: body.score };
    students.push(student);
    return json(res, 201, student);
  }

  return json(res, 404, { error: "Not found" });
}

const res = createResponse();
handleRequest({ method: "GET", url: "/students" }, res);
console.log(res.status, res.body);`, [
      test("GET / returns text", "(() => { const r = createResponse(); handleRequest({ method: 'GET', url: '/' }, r); return [r.status, r.headers['content-type'], r.body]; })()", [200, "text/plain", "Runtime Academy API"]),
      test("GET /students returns JSON", "(() => { const r = createResponse(); handleRequest({ method: 'GET', url: '/students' }, r); return [r.status, r.headers['content-type'], JSON.parse(r.body).length]; })()", [200, "application/json", 1]),
      test("GET /students/1 returns one student", "(() => { const r = createResponse(); handleRequest({ method: 'GET', url: '/students/1' }, r); return JSON.parse(r.body).name; })()", "Ada"),
      test("unknown id returns 404 JSON", "(() => { const r = createResponse(); handleRequest({ method: 'GET', url: '/students/99' }, r); return [r.status, JSON.parse(r.body).error]; })()", [404, "Not found"]),
      test("unknown route returns 404", "(() => { const r = createResponse(); handleRequest({ method: 'DELETE', url: '/nope' }, r); return r.status; })()", 404),
      test("POST creates a student", "(() => { const r = createResponse(); handleRequest({ method: 'POST', url: '/students', body: JSON.stringify({ name: 'Ben', score: 70 }) }, r); return [r.status, JSON.parse(r.body).id]; })()", [201, 2]),
      test("POST rejects an invalid student", "(() => { const r = createResponse(); handleRequest({ method: 'POST', url: '/students', body: JSON.stringify({ name: '', score: 200 }) }, r); return [r.status, JSON.parse(r.body).error]; })()", [400, "Invalid student"]),
      test("POST rejects malformed JSON", "(() => { const r = createResponse(); handleRequest({ method: 'POST', url: '/students', body: '{oops' }, r); return r.status; })()", 400),
    ], [
      "Write a small json(res, status, payload) helper that sets the header and stringifies.",
      "Use a regular expression to match /students/:id.",
      "Parse the body inside try/catch and return 400 on failure.",
      "Check the name is a non-empty string and the score is a number between 0 and 100.",
    ], "This handler is exactly what Express does for you in Module 7: routing, body parsing, status codes and JSON responses. Building it once makes the framework feel obvious.", 60),
    minutes: 45,
    quest: { title: "The Harbour Without a Dock", briefing: ["Ships are arriving with cargo and nobody is here to unload them. Every request drifts away unanswered.", "Build the dock: route each request, read the cargo, check it and send the right response back."], success: "Every ship is unloaded and every response sails back on time. The harbour is open for business.", failHint: "Check that every path sets a content-type header and that invalid bodies return 400." },
  }),
  assessment: {
    title: "HTTP and Web Development Assessment",
    passScore: 70,
    questions: [
      mcq("Which status code should a successful POST that creates a resource return?", ["200", "201", "204", "302"], 1, "201 Created is the correct response when a new resource is created.", "Created."),
      mcq("What is the difference between 401 and 403?", ["None", "401 means not authenticated; 403 means authenticated but not allowed", "403 means not found", "401 is a server error"], 1, "401 asks the client to authenticate; 403 refuses the request for a known user.", "Who are you versus you may not."),
      mcq("Which method is idempotent?", ["POST", "PUT", "Neither", "Both"], 1, "Repeating a PUT with the same body leaves the resource in the same state, so it is idempotent. POST can create duplicates.", "Repeating it changes nothing extra."),
      mcq("Where should pagination parameters go?", ["Path", "Query string", "Headers", "Body of a GET"], 1, "Pagination is a modifier of a collection, so it belongs in the query string.", "Modifiers live in the query."),
      mcq("What is a preflight request?", ["A cache lookup", "An OPTIONS request sent before a non-simple cross-origin request", "A redirect", "A health check"], 1, "The browser asks the server whether the real cross-origin request is allowed.", "It precedes the real request."),
      mcq("Which cookie attribute limits cross-site sending and helps prevent CSRF?", ["HttpOnly", "SameSite", "Secure", "Path"], 1, "SameSite controls whether the cookie is sent on cross-site requests.", "It limits cross-site sending."),
      predict("What does this function return for an unknown method?", `function code(m) {\n  return m === "GET" ? 200 : m === "POST" ? 201 : 404;\n}\nconsole.log(code("PATCH"));`, ["200", "201", "404", "undefined"], 2, "PATCH matches neither branch, so the default 404 is returned.", "The final fallback."),
      mcq("Which of these is a breaking API change?", ["Adding an optional response field", "Adding a new endpoint", "Renaming an existing field", "Adding a new query parameter"], 2, "Renaming a field breaks clients that read it.", "Existing clients would break."),
      tf("CORS is enforced by the server for every kind of client.", false, "CORS is a browser policy. Servers, scripts and curl can send any request, so authentication is still required.", "Only browsers enforce it."),
      order("Arrange the parts of an HTTP request.", ["Method and target: POST /students HTTP/1.1", "Headers: content-type: application/json", "Blank line", "Body: {\"name\":\"Ada\"}"], [0, 1, 2, 3], "A request starts with the method and target, then headers, a blank line and the body.", "Start line first."),
      mcq("Why wrap a top-level JSON array in an object?", ["It is required by JSON", "So the response can be extended with metadata such as pagination", "To make it smaller", "To enable CORS"], 1, "An object can gain fields such as page and total without breaking clients.", "Extensibility."),
    ],
  },
};
