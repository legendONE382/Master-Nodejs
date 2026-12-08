import { ex, mcq, order, predict, test, tf, topic, type ModuleSpec } from "./author.ts";

export const module04: ModuleSpec = {
  slug: "nodejs-core-modules",
  title: "Node.js Core Modules",
  description:
    "Use the modules that ship with Node.js: file system, paths, operating system, HTTP, URLs, events, cryptography, streams, buffers and the process object, in both CommonJS and ES module form.",
  order: 4,
  region: {
    slug: "module-district",
    name: "Module District",
    tagline: "Every part you need is already in the box.",
    theme: { ground: "#5b5f6e", groundAlt: "#4e5260", path: "#e0d6c3", accent: "#6cc5ff", water: "#2f6f8f", prop: "crates" },
    mentor: { name: "Foreman Otto", role: "Keeper of Parts", color: "#5a6fb3" },
    world: { x: 0.22, y: 0.4 },
  },
  topics: [
    topic("built-in-local-third-party-modules", "Built-in, local and third-party modules", "The three kinds of module in Node.js and how each is loaded.", {
      objectives: ["Distinguish the three module kinds", "Load each kind correctly", "Use the node: prefix"],
      text: [
        "Node.js has three kinds of module. **Built-in modules** ship with Node.js (`fs`, `path`, `http`) and are loaded by name, ideally with the `node:` prefix. **Local modules** are files in your project and are loaded with a relative path (`./utils/format`). **Third-party modules** come from npm and are loaded by package name (`express`).",
        "The prefix matters for built-ins: `require('node:fs')` can never be shadowed by an npm package called `fs`, and it makes it obvious to readers that the module is part of the runtime.",
      ],
      code: { code: `const fs = require("node:fs");          // built-in
const { formatName } = require("./utils/format"); // local
// const express = require("express");          // third-party (installed with npm)

console.log(typeof fs.readFileSync, formatName("ada lovelace"));`, explanation: ["node:fs is built in, so no installation is needed.", "Local modules start with ./ or ../ so Node knows to look on disk.", "Third-party modules are resolved from node_modules."] },
      mistake: { title: "Forgetting the ./ for a local file", body: "require('utils/format') looks for a package in node_modules, not your file. Use './utils/format'." },
      checks: [mcq("How do you load a local module?", ["require('format')", "require('./format')", "require('node:format')", "import 'format'"], 1, "A relative path starting with ./ or ../ tells Node to load a file from your project.", "The path must be relative."), tf("Built-in modules must be installed with npm first.", false, "Built-in modules ship with Node.js and are available without installation.", "Do you install fs?")],
    }),
    topic("commonjs", "CommonJS", "The original Node.js module system: require and module.exports.", {
      objectives: ["Export values with module.exports", "Import with require", "Explain synchronous loading and caching"],
      text: [
        "**CommonJS** is the module system Node.js has used since its beginning. A file exports values by assigning to `module.exports` (or by adding properties to `exports`) and imports them with `require()`. Loading is synchronous: `require` blocks until the file has been read and executed.",
        "Each module is loaded once and then cached, so requiring the same module twice returns the same object. This is efficient but means a module that keeps state shares that state across every file that imports it.",
      ],
      code: { code: `// math.js
function add(a, b) { return a + b; }
const PI = 3.14159;
module.exports = { add, PI };

// app.js
const { add, PI } = require("./math");
console.log(add(2, 3), PI);`, explanation: ["module.exports is the object other files receive.", "require returns that object.", "Destructuring picks the values you need."] },
      mistake: { title: "Assigning to exports directly", body: "exports = { add } does nothing, because exports is only a reference to module.exports. Assign to module.exports or add properties to exports." },
      checks: [mcq("Which object is actually returned by require()?", ["exports", "module.exports", "module", "global"], 1, "require returns module.exports; the exports variable is just a reference to it.", "The property on module."), tf("Requiring a module twice executes its top-level code twice.", false, "Modules are cached after the first load, so the code runs once.", "Think about the module cache.")],
    }),
    topic("es-modules-in-node", "ES modules", "The standard import and export syntax, and how to enable it in Node.js.", {
      objectives: ["Use import and export in Node.js", "Enable ESM with type: module", "Explain the differences from CommonJS"],
      text: [
        "Node.js supports **ES modules** (ESM), the standard syntax with `import` and `export`. To use it, set `\"type\": \"module\"` in package.json or give files the `.mjs` extension. ESM imports are resolved before the code runs, are asynchronous, and give you live bindings to exported values.",
        "In ESM there is no `require`, `module.exports` or `__dirname`. Use `import.meta.dirname` (Node.js 20.11+) or build the path from `import.meta.url`. To load a CommonJS module from ESM, `import pkg from 'cjs-package'` gives you its module.exports as the default export.",
      ],
      code: { code: `// package.json: { "type": "module" }
// math.js
export function add(a, b) { return a + b; }
export const PI = 3.14159;

// app.js
import { add, PI } from "./math.js";
console.log(add(2, 3), PI);`, explanation: ["type: module makes .js files ES modules.", "Named exports are imported with curly braces.", "File extensions are required in ESM imports."], runnable: false },
      mistake: { title: "Omitting the file extension in ESM", body: "import './math' fails in Node.js ESM. Write './math.js'." },
      checks: [mcq("How do you enable ES modules for .js files in a project?", ["Add \"type\": \"module\" to package.json", "Rename every file to .mjs", "Call require('esm')", "Nothing, it is the default"], 0, "Setting type to module in package.json makes .js files ES modules.", "The setting lives in package.json."), tf("ES modules have a __dirname variable.", false, "ESM does not provide __dirname; use import.meta.dirname or import.meta.url.", "That variable belongs to CommonJS.")],
    }),
    topic("fs", "fs", "Read, write, list and delete files with the file system module.", {
      objectives: ["Read and write files asynchronously", "Handle ENOENT and other errors", "Choose between promise, callback and sync APIs"],
      text: [
        "The `fs` module is the file system API. It offers three styles: promises (`fs/promises`), callbacks (`fs.readFile(path, cb)`) and synchronous (`fs.readFileSync`). Use promises or callbacks in servers and the synchronous form only in scripts and startup code, because it blocks the event loop.",
        "Always handle errors. The most common is `ENOENT` (no such file or directory), which is thrown when the path does not exist. `fs.writeFile` creates the file if it is missing and overwrites it otherwise; `fs.appendFile` adds to the end. Use `fs.mkdir(path, { recursive: true })` to create folders safely.",
      ],
      code: { code: `const fs = require("node:fs/promises");

async function loadJson(file) {
  try {
    const text = await fs.readFile(file, "utf8");
    return JSON.parse(text);
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

(async () => {
  await fs.writeFile("items.json", JSON.stringify([{ id: 1 }], null, 2));
  console.log(await loadJson("items.json"));
  console.log(await loadJson("missing.json"));
})();`, explanation: ["readFile with 'utf8' returns a string rather than a Buffer.", "ENOENT means the file is missing; other errors are rethrown.", "writeFile creates or overwrites the file."] },
      mistake: { title: "Using readFileSync in a request handler", body: "It blocks every other request. Use the promise API with await." },
      checks: [mcq("What does the error code ENOENT mean?", ["Permission denied", "No such file or directory", "File is a directory", "Disk full"], 1, "ENOENT stands for Error NO ENTry: the path does not exist.", "The most common fs error."), mcq("Which API should a server use to read files?", ["readFileSync", "fs/promises readFile", "Both", "Neither"], 1, "The promise API keeps the event loop free; the sync version blocks it.", "Servers must not block.")],
    }),
    topic("path", "path", "Build and inspect file paths safely across operating systems.", {
      objectives: ["Join paths with path.join", "Resolve absolute paths", "Extract directory, base and extension"],
      text: [
        "The `path` module builds and parses file paths. Never concatenate paths with `+` and `/`, because Windows uses backslashes. `path.join('src', 'data', 'file.json')` produces a correct path on every platform, and `path.resolve()` turns a relative path into an absolute one.",
        "`path.basename`, `path.dirname` and `path.extname` extract parts of a path, and `path.parse` returns them all at once. `path.normalize` removes redundant separators and `..` segments.",
      ],
      code: { code: `const path = require("node:path");

const file = path.join("src", "data", "students.json");
console.log(file);
console.log(path.extname(file), path.basename(file), path.dirname(file));
console.log(path.resolve("notes.txt").endsWith("notes.txt"));`, explanation: ["join uses the correct separator for the platform.", "extname returns '.json'; basename returns the file name; dirname the folder.", "resolve produces an absolute path from the current working directory."] },
      mistake: { title: "Building paths with string concatenation", body: "'src/' + name breaks on Windows and when name already has a leading slash. Use path.join." },
      checks: [mcq("What does path.extname('report.pdf') return?", ["pdf", ".pdf", "report", "report.pdf"], 1, "extname returns the extension including the dot.", "It includes the dot."), tf("path.join uses the separator of the current operating system.", true, "join produces a platform-correct path, which is why it is preferred over manual concatenation.", "Why use join instead of +?")],
    }),
    topic("os", "os", "Inspect the machine: platform, CPU count, memory, home directory and more.", {
      objectives: ["Read platform and architecture", "Use CPU count for worker sizing", "Read memory and uptime"],
      text: [
        "The `os` module reports information about the operating system: `os.platform()`, `os.arch()`, `os.cpus().length`, `os.totalmem()`, `os.freemem()`, `os.homedir()`, `os.tmpdir()` and `os.uptime()`. It is useful for logging, for choosing sensible defaults and for sizing worker processes.",
        "A common pattern is to create one worker process per CPU core: `os.cpus().length`. Use `os.tmpdir()` for temporary files rather than hard-coding `/tmp`.",
      ],
      code: { code: `const os = require("node:os");

console.log("Platform:", os.platform(), os.arch());
console.log("CPUs:", os.cpus().length);
console.log("Free memory (MB):", Math.round(os.freemem() / 1024 / 1024));
console.log("Temp dir:", os.tmpdir());`, explanation: ["platform and arch describe the operating system.", "cpus().length is the number of logical cores.", "Memory values are in bytes, so divide for readability."] },
      mistake: { title: "Hard-coding /tmp", body: "Use os.tmpdir() so the code works on every platform and respects the system configuration." },
      checks: [mcq("Which call returns the number of CPU cores?", ["os.cores()", "os.cpus().length", "os.arch()", "os.totalmem()"], 1, "os.cpus() returns an array with one entry per logical core.", "The array's length."), tf("os.tmpdir() returns a platform-appropriate temporary directory.", true, "It returns the system's temp directory, which differs between Linux, macOS and Windows.", "Do not hard-code /tmp.")],
    }),
    topic("http", "http", "Create an HTTP server and make HTTP requests with the built-in module.", {
      objectives: ["Create a server with http.createServer", "Read the method, URL and body", "Send status codes, headers and a body"],
      text: [
        "The `http` module is the foundation of every Node.js web server. `http.createServer((req, res) => { ... })` gives you a request object (`req.method`, `req.url`, `req.headers`) and a response object (`res.writeHead`, `res.end`). The body arrives in chunks, so you listen for `data` and `end` events to collect it.",
        "Express builds on top of this module and removes most of the boilerplate, but understanding the raw API makes it clear what a framework does for you. To finish a response you must call `res.end()`; otherwise the client waits forever.",
      ],
      code: { code: `const http = require("node:http");

// The handler is a pure function, so it can be tested without a network
function handler(req, res) {
  if (req.method === "GET" && req.url === "/") {
    res.writeHead(200, { "content-type": "text/plain" });
    return res.end("Hello");
  }
  res.writeHead(404, { "content-type": "application/json" });
  res.end(JSON.stringify({ error: "Not found" }));
}

const server = http.createServer(handler);
server.listen(3000, () => console.log("Listening on http://localhost:3000"));`, explanation: ["The handler receives req and res for every request.", "writeHead sets the status code and headers.", "res.end sends the body and finishes the response."], runnable: false },
      mistake: { title: "Forgetting res.end()", body: "A response that is never ended leaves the client waiting until it times out." },
      checks: [mcq("What must you call to finish an HTTP response?", ["res.send()", "res.end()", "res.close()", "res.json()"], 1, "res.end() completes the response. res.send and res.json are Express methods.", "It is the method on the raw response."), tf("The request body arrives in one piece.", false, "The body arrives in chunks through 'data' events and is complete on 'end'.", "Network data is a stream.")],
    }),
    topic("url", "url", "Parse URLs and work with query strings.", {
      objectives: ["Parse a URL with the URL class", "Read and set query parameters", "Use URLSearchParams"],
      text: [
        "The global `URL` class parses a URL into parts: `protocol`, `host`, `pathname`, `search` and `hash`. Query parameters are available through `url.searchParams`, an instance of `URLSearchParams`, which has `get`, `set`, `append`, `has` and `delete`.",
        "In a server, the request URL is a path such as `/students?city=Lagos`. Build a full URL with a base (`new URL(req.url, 'http://localhost')`) before reading parameters, because the `URL` constructor requires an absolute URL.",
      ],
      code: { code: `const url = new URL("/students?city=Lagos&page=2", "http://localhost");

console.log(url.pathname);                 // "/students"
console.log(url.searchParams.get("city"));  // "Lagos"
url.searchParams.set("page", "3");
console.log(url.search);                   // "?city=Lagos&page=3"
console.log(url.searchParams.has("sort"));  // false`, explanation: ["A base URL is needed to parse a relative path.", "searchParams.get returns the first value for a key, or null.", "set replaces the value and updates the search string."] },
      mistake: { title: "Parsing a relative URL without a base", body: "new URL('/students') throws. Always pass a base when parsing request URLs." },
      checks: [mcq("How do you read the 'city' query parameter?", ["url.city", "url.searchParams.get('city')", "url.query.city", "url.get('city')"], 1, "searchParams.get returns the value of a query parameter, or null when absent.", "Query parameters live in searchParams."), predict("What does searchParams.get return for a missing key?", `const u = new URL("http://x/?a=1");\nconsole.log(u.searchParams.get("b"));`, ["undefined", "null", "\"\"", "0"], 1, "get returns null when the parameter is not present.", "It is not undefined.")],
    }),
    topic("events", "events", "Emit and listen for events with EventEmitter.", {
      objectives: ["Create an EventEmitter", "Register and remove listeners", "Emit events with arguments"],
      text: [
        "The `events` module provides `EventEmitter`, the base class for event-driven objects in Node.js. Register listeners with `on(event, listener)` (or `once` for a single call), emit with `emit(event, ...args)` and remove with `off(event, listener)`.",
        "Emitters are used throughout Node.js: HTTP requests emit `data` and `end`, servers emit `request`, and your own classes can extend EventEmitter to signal state changes. Listeners are called synchronously in registration order, so a slow listener blocks the rest.",
      ],
      code: { code: `const { EventEmitter } = require("node:events");

class GradeBook extends EventEmitter {
  add(name, score) {
    this.emit("added", { name, score });
    if (score >= 90) this.emit("honours", name);
  }
}

const book = new GradeBook();
const onAdded = (student) => console.log("Added", student.name);
book.on("added", onAdded);
book.once("honours", (name) => console.log("Honours:", name));
book.add("Ada", 95);
book.add("Ben", 70);
book.off("added", onAdded);
book.add("Cy", 99);`, explanation: ["The class extends EventEmitter to gain on, once, off and emit.", "once runs a listener only the first time.", "off removes a listener, so Cy is not announced."] },
      mistake: { title: "Using an arrow function and expecting this to be the emitter", body: "Inside an arrow listener, this is not the emitter. Pass the emitter explicitly or use a regular function." },
      checks: [mcq("Which method registers a listener that runs only once?", ["on", "once", "emit", "off"], 1, "once registers a listener that is removed after its first call.", "It is named for how many times it runs."), tf("Listeners are called in the order they were registered.", true, "EventEmitter calls listeners synchronously in registration order.", "Order is deterministic.")],
    }),
    topic("crypto", "crypto", "Hash data, generate random values and sign messages.", {
      objectives: ["Hash data with createHash", "Generate secure random values", "Compare hashes safely and use HMAC"],
      text: [
        "The `crypto` module provides hashing, random number generation and signatures. `crypto.createHash('sha256').update(text).digest('hex')` produces a hash; hashing is one-way, which makes it suitable for checksums and for storing passwords (with a slow algorithm and a salt, covered in Module 9).",
        "Use `crypto.randomBytes(n)` for tokens, session ids and reset codes. Never use `Math.random()` for security values: it is predictable. `crypto.timingSafeEqual` compares two buffers in constant time, which prevents timing attacks when checking secrets.",
      ],
      code: { code: `const crypto = require("node:crypto");

const hash = crypto.createHash("sha256").update("hello").digest("hex");
console.log(hash.slice(0, 16), hash.length);

const token = crypto.randomBytes(16).toString("hex");
console.log("Token length:", token.length);

const a = Buffer.from(hash);
const b = Buffer.from(crypto.createHash("sha256").update("hello").digest("hex"));
console.log("Equal:", crypto.timingSafeEqual(a, b));`, explanation: ["SHA-256 produces a 64-character hexadecimal digest.", "randomBytes gives cryptographically secure bytes.", "timingSafeEqual compares without leaking timing information."] },
      mistake: { title: "Using Math.random for tokens", body: "Math.random is predictable and must never be used for passwords, tokens or ids that must be unguessable." },
      checks: [mcq("Which function generates secure random bytes?", ["Math.random()", "crypto.randomBytes()", "Date.now()", "crypto.createHash()"], 1, "crypto.randomBytes uses a cryptographically secure source.", "Math.random is not secure."), tf("A hash can be reversed to recover the original text.", false, "Hashing is one-way. You can only check whether a candidate produces the same hash.", "One-way function.")],
    }),
    topic("streams", "Streams", "Process data piece by piece instead of loading everything into memory.", {
      objectives: ["Explain why streams exist", "Read and write streams", "Pipe streams together"],
      text: [
        "A **stream** is a sequence of data that arrives over time. Reading a 2 GB file with `readFile` loads all 2 GB into memory; reading it as a stream processes it in small chunks. Streams are used for files, network requests, compression and encryption.",
        "There are four types: **Readable** (source), **Writable** (destination), **Duplex** (both) and **Transform** (modifies data passing through). `readable.pipe(writable)` connects a source to a destination and handles back-pressure automatically, which is the simplest and safest way to move data.",
      ],
      diagram: { kind: "flow", title: "Piping", nodes: [{ label: "Readable", note: "file, request", tone: "accent" }, { label: "Transform", note: "gzip, encrypt" }, { label: "Writable", note: "file, response", tone: "good" }] },
      code: { code: `const fs = require("node:fs");
const zlib = require("node:zlib");

// Copy and compress without holding the file in memory
const source = fs.createReadStream("report.csv");
const gzip = zlib.createGzip();
const destination = fs.createWriteStream("report.csv.gz");

source.pipe(gzip).pipe(destination);
destination.on("finish", () => console.log("Compressed"));`, explanation: ["createReadStream reads the file in chunks.", "createGzip is a transform stream that compresses each chunk.", "pipe connects the streams and handles back-pressure."], runnable: false },
      mistake: { title: "Loading large files with readFile", body: "For big files or unknown sizes, use streams so memory use stays constant." },
      checks: [mcq("What does pipe() do?", ["Copies a file synchronously", "Connects a readable stream to a writable stream and manages back-pressure", "Closes a stream", "Compresses data"], 1, "pipe forwards data from a source to a destination, pausing the source when the destination is busy.", "It connects two streams."), tf("Streams keep memory use low when processing large files.", true, "Only a small chunk is held in memory at a time.", "Compare with readFile.")],
    }),
    topic("buffers", "Buffers", "Work with raw binary data in Node.js.", {
      objectives: ["Explain what a Buffer is", "Convert between buffers and strings", "Read and write bytes"],
      text: [
        "A **Buffer** is a fixed-length sequence of bytes. JavaScript strings are text; buffers are raw data, which is what you get from files, sockets and cryptography. `Buffer.from('hello', 'utf8')` encodes text, `buffer.toString('utf8')` decodes it, and `buffer.length` is the number of bytes, not characters.",
        "An important detail: a multi-byte character such as an emoji takes several bytes, so `Buffer.from('🙂').length` is 4, not 1. Buffers are also mutable and share memory when created with `Buffer.alloc` (zero-filled) or `Buffer.from` (copy); prefer the explicit forms over the deprecated `new Buffer()`.",
      ],
      code: { code: `const buffer = Buffer.from("hello", "utf8");
console.log(buffer.length, buffer[0]);     // 5 104
console.log(buffer.toString("utf8"));       // "hello"
console.log(Buffer.from("🙂").length);      // 4 bytes
const zeroed = Buffer.alloc(4);
console.log([...zeroed]);                   // [0, 0, 0, 0]`, explanation: ["Buffer.from encodes a string with the given encoding.", "Indexing gives the byte value at that position.", "A four-byte emoji shows that length counts bytes, not characters."] },
      mistake: { title: "Assuming length equals character count", body: "buffer.length is bytes. For text with non-ASCII characters, the byte length is larger than the string length." },
      checks: [mcq("What is the length of Buffer.from('abc')?", ["1", "3", "6", "0"], 1, "Each ASCII character is one byte, so the length is 3.", "ASCII is one byte per character."), tf("Buffer.alloc(8) returns a buffer filled with zeros.", true, "alloc zero-fills the buffer, unlike allocUnsafe which leaves memory uninitialised.", "The safe form.")],
    }),
    topic("process", "process", "The global object that describes and controls the running program.", {
      objectives: ["Read argv, env, cwd and version", "Handle exit and signals", "Use stdin and stdout"],
      text: [
        "`process` is a global object available in every Node.js program. It exposes `argv` (arguments), `env` (environment variables), `cwd()` (current working directory), `version`, `platform`, `exit()`, `exitCode`, `stdin`/`stdout`/`stderr` and event hooks such as `exit`, `uncaughtException` and `SIGTERM`.",
        "Use `process.on('SIGTERM', ...)` for graceful shutdown in servers, and `process.exitCode = 1` to signal failure without killing the process immediately. Reading `process.env.PORT` is how configuration enters a program.",
      ],
      code: { code: `console.log("Node", process.version, "on", process.platform);
console.log("Working directory:", process.cwd());
console.log("Port from env:", process.env.PORT ?? "not set");

process.on("exit", (code) => console.log("Exiting with code", code));
process.exitCode = 0;`, explanation: ["version, platform and cwd describe the environment.", "Environment variables are always strings, so convert when you need a number.", "The exit event runs synchronously just before the process ends."] },
      mistake: { title: "Calling process.exit() in a server", body: "process.exit() stops immediately and can drop in-flight requests and pending writes. Set process.exitCode and let the program finish." },
      checks: [mcq("How do you read an environment variable?", ["process.argv.PORT", "process.env.PORT", "env.PORT", "process.get('PORT')"], 1, "Environment variables live on process.env.", "The env property."), tf("Environment variables are always strings.", true, "Every value in process.env is a string, so convert numbers explicitly.", "What type is process.env.PORT?")],
    }),
    topic("environment-variables", "Environment variables", "Configure programs from outside the code, and keep secrets out of source control.", {
      objectives: ["Read and validate environment variables", "Provide defaults", "Understand why secrets belong in the environment"],
      text: [
        "An **environment variable** is a named value set outside the program: by the shell, by a deployment platform or by a `.env` file loaded at startup. Reading configuration from the environment keeps secrets such as database passwords and API keys out of your code and out of Git, and lets the same build run in development, staging and production.",
        "Validate early. Write one configuration module that reads every variable the program needs, converts types, applies defaults for non-secret values, and throws a clear error at startup when a required variable is missing. Failing at boot is far better than failing on the first request.",
      ],
      code: { code: `// config.js
function loadConfig(env) {
  const port = Number(env.PORT ?? 3000);
  if (!env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required");
  }
  return {
    port: Number.isNaN(port) ? 3000 : port,
    databaseUrl: env.DATABASE_URL,
    nodeEnv: env.NODE_ENV ?? "development",
  };
}

console.log(loadConfig({ PORT: "8080", DATABASE_URL: "postgres://localhost/app" }).port);`, explanation: ["The function takes an env object, which makes it easy to test.", "Required variables throw a clear error at startup.", "Numbers are converted and validated."] },
      mistake: { title: "Reading process.env everywhere", body: "Scattered reads make configuration impossible to test and to validate. Centralise them in one module." },
      checks: [mcq("Why are secrets kept in environment variables?", ["They are faster", "They stay out of the code and out of version control", "They are encrypted by Node.js", "They cannot be read"], 1, "Environment variables are supplied at runtime, so secrets never appear in the repository or the client bundle.", "Think about Git."), tf("A missing required variable should be detected at startup.", true, "Failing fast at boot is clearer and safer than failing mid-request.", "When is the best time to validate?")],
    }),
    topic("custom-modules", "Custom modules", "Split your own code into modules with a clean public interface.", {
      objectives: ["Design a module's exports", "Avoid circular dependencies", "Write small, focused modules"],
      text: [
        "A good custom module has one responsibility and a small public interface. Export the functions or class that other code needs and keep helpers private. Name files after what they contain (`studentService.js`, `formatDate.js`) and avoid generic names such as `utils2.js`.",
        "Watch out for **circular dependencies**: if `a.js` requires `b.js` and `b.js` requires `a.js`, one of them receives a partially initialised module and you get undefined values. Move shared code into a third module, or restructure so that dependencies flow in one direction.",
      ],
      code: { code: `// studentService.js
const passing = (score) => score >= 60;   // private helper

function summarise(students) {
  return {
    count: students.length,
    passed: students.filter((s) => passing(s.score)).length,
  };
}

module.exports = { summarise };

// app.js
const { summarise } = require("./studentService");
console.log(summarise([{ score: 80 }, { score: 40 }]));`, explanation: ["passing is private because it is not exported.", "Only summarise is part of the public interface.", "The caller depends on the interface, not the implementation."] },
      mistake: { title: "Creating a 'utils' dumping ground", body: "A utils folder that grows without structure becomes a dependency magnet. Group helpers by topic and keep modules small." },
      checks: [mcq("What problem do circular dependencies cause?", ["Slower startup", "A module can receive a partially initialised object with undefined values", "Syntax errors", "Memory leaks only"], 1, "When two modules require each other, one of them runs while the other is only partly set up.", "Think about load order."), tf("A module should export everything it contains.", false, "Export only what other modules need; keep the rest private so the interface stays small.", "Small public interfaces.")],
    }),
  ],
  practical: topic("json-contact-management", "Practical: Build a JSON-based contact management system", "Store, search and update contacts in a JSON file using fs and path.", {
    objectives: ["Read and write JSON files", "Handle missing files and invalid JSON", "Implement add, find and remove operations"],
    text: [
      "Many small applications start as a JSON file on disk. This practical builds a contact book: a list of `{ name, email, phone }` records stored as JSON. You will load the file, add and remove records, and save it back, using `fs/promises` and `path`.",
      "The system must behave correctly when the file does not exist yet (treat it as an empty list) and when the file contains invalid JSON (throw a clear error). Every write should be atomic enough for a small tool: write the whole list with indentation so the file stays readable.",
    ],
    code: { code: `// The shape of the data file
[
  { "name": "Ada", "email": "ada@example.edu", "phone": "0700 000 001" }
]`, explanation: ["The file holds an array of contact objects.", "Each contact is identified by its email address.", "Writing with indentation keeps the file readable."] },
    steps: [
      { title: "Load", body: "Read the file; return [] when it does not exist." },
      { title: "Save", body: "Write the array with JSON.stringify(list, null, 2)." },
      { title: "Add", body: "Reject duplicate emails, then append and save." },
      { title: "Find and remove", body: "Search by email (case-insensitive) and remove by email." },
    ],
    checks: [mcq("What should loadContacts return when the file does not exist?", ["undefined", "An empty array", "Throw an error", "null"], 1, "A missing file means there are no contacts yet, so an empty array is the natural default.", "A new installation has no data.")],
    exercise: ex("m4-contact-book", "JSON contact management system", "build", "Implement the contact book using `fs/promises` and `path`. `loadContacts(file)` reads the JSON file and returns the array; if the file does not exist it returns `[]`, and if the JSON is invalid it throws an Error whose message starts with `Invalid JSON`. `saveContacts(file, contacts)` writes the array as pretty JSON with two-space indentation. `addContact(file, contact)` loads, throws `new Error('Duplicate email')` when the email already exists (case-insensitive), pushes the contact, saves and returns the new length. `findContact(file, email)` returns the matching contact or `undefined`. `removeContact(file, email)` removes the contact and returns `true`, or `false` when nothing matched. Use the file name `contacts.json`.", `const fs = require("node:fs/promises");
const path = require("node:path");
const FILE = path.join(".", "contacts.json");

async function loadContacts(file) {
  // Return [] when the file is missing; throw on invalid JSON
}

async function saveContacts(file, contacts) {
  // Write pretty JSON
}

async function addContact(file, contact) {
  // Reject duplicates, then save
}

async function findContact(file, email) {
  // Case-insensitive search
}

async function removeContact(file, email) {
  // Remove and report whether anything was removed
}

addContact(FILE, { name: "Ada", email: "ada@example.edu", phone: "0700 000 001" }).then((n) =>
  console.log("Contacts:", n)
);`, `const fs = require("node:fs/promises");
const path = require("node:path");
const FILE = path.join(".", "contacts.json");

async function loadContacts(file) {
  let text;
  try {
    text = await fs.readFile(file, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("Invalid JSON in " + file);
  }
}

async function saveContacts(file, contacts) {
  await fs.writeFile(file, JSON.stringify(contacts, null, 2), "utf8");
}

async function addContact(file, contact) {
  const contacts = await loadContacts(file);
  const exists = contacts.some((c) => c.email.toLowerCase() === contact.email.toLowerCase());
  if (exists) throw new Error("Duplicate email");
  contacts.push(contact);
  await saveContacts(file, contacts);
  return contacts.length;
}

async function findContact(file, email) {
  const contacts = await loadContacts(file);
  const target = String(email).toLowerCase();
  return contacts.find((c) => c.email.toLowerCase() === target);
}

async function removeContact(file, email) {
  const contacts = await loadContacts(file);
  const target = String(email).toLowerCase();
  const remaining = contacts.filter((c) => c.email.toLowerCase() !== target);
  if (remaining.length === contacts.length) return false;
  await saveContacts(file, remaining);
  return true;
}

addContact(FILE, { name: "Ada", email: "ada@example.edu", phone: "0700 000 001" }).then((n) =>
  console.log("Contacts:", n)
);`, [
      test("missing file gives an empty list", "loadContacts('missing.json')", []),
      test("adds and persists a contact", "addContact('c1.json', { name: 'Ada', email: 'ada@example.edu', phone: '1' })", 1),
      test("finds the saved contact", "addContact('c2.json', { name: 'Ada', email: 'ada@example.edu', phone: '1' }).then(() => findContact('c2.json', 'ADA@example.edu')).then((c) => c.name)", "Ada"),
      test("rejects a duplicate email", "addContact('c3.json', { name: 'A', email: 'a@x.io', phone: '1' }).then(() => addContact('c3.json', { name: 'B', email: 'A@X.io', phone: '2' })).then(() => false).catch((e) => e.message)", "Duplicate email"),
      test("removes a contact", "addContact('c4.json', { name: 'A', email: 'a@x.io', phone: '1' }).then(() => removeContact('c4.json', 'a@x.io'))", true),
      test("removing a missing contact returns false", "removeContact('c5.json', 'nobody@x.io')", false),
      test("invalid JSON throws a clear error", "saveContacts('c6.json', []).then(() => fs.writeFile('c6.json', '{oops', 'utf8')).then(() => loadContacts('c6.json')).then(() => false).catch((e) => e.message.startsWith('Invalid JSON'))", true),
    ], [
      "Catch the read error and check error.code === 'ENOENT'.",
      "Wrap JSON.parse in its own try/catch to throw a clear message.",
      "Compare emails with toLowerCase() on both sides.",
      "filter keeps everything except the contact to remove.",
    ], "Reading, validating and writing JSON with clear error handling is the foundation of every file-based tool and of every API that stores structured data.", 60, "node"),
    minutes: 45,
    quest: { title: "The Lost Address Book", briefing: ["The district's address book was stored in a file that nobody can read. The old tool crashed whenever the file was missing or half-written.", "Rebuild it properly: load, save, add, find and remove, with clear errors. The whole district depends on it."], success: "Every contact is found, none are lost, and the file survives a restart.", failHint: "Check your ENOENT handling and the duplicate email check." },
  }),
  assessment: {
    title: "Node.js Core Modules Assessment",
    passScore: 70,
    questions: [
      mcq("Which prefix makes it explicit that a module is built into Node.js?", ["core:", "node:", "builtin:", "npm:"], 1, "require('node:fs') always loads the built-in module.", "The runtime's name."),
      mcq("What does require() return for a CommonJS module?", ["exports", "module.exports", "module", "The default export"], 1, "require returns module.exports.", "The property on module."),
      mcq("Which error code means the file does not exist?", ["ENOENT", "EACCES", "EEXIST", "EINVAL"], 0, "ENOENT means no such file or directory.", "The most common fs error."),
      predict("What is printed?", `const path = require("node:path");\nconsole.log(path.extname("notes.tar.gz"), path.basename("/a/b/c.txt"));`, [".gz c.txt", ".tar.gz c.txt", ".gz /a/b/c.txt", ".txt c.txt"], 0, "extname returns the last extension (.gz) and basename returns the file name (c.txt).", "extname takes only the final dot."),
      mcq("Which module would you use to generate a secure random token?", ["os", "crypto", "path", "url"], 1, "crypto.randomBytes produces cryptographically secure random data.", "Security values need this module."),
      mcq("What is the length of Buffer.from('héllo')?", ["5", "6", "10", "4"], 1, "The é character takes two bytes in UTF-8, so the buffer is 6 bytes long.", "Length counts bytes."),
      mcq("Why use streams for large files?", ["They are easier to write", "They process data in chunks and keep memory use low", "They are required by fs", "They compress automatically"], 1, "Streams avoid loading the whole file into memory.", "Memory is the reason."),
      mcq("Which class do you extend to make your own event-driven object?", ["Stream", "EventEmitter", "Buffer", "URL"], 1, "EventEmitter from the events module provides on, once, off and emit.", "The base class for events."),
      tf("process.env values are always strings.", true, "Environment variables are strings; convert numbers explicitly.", "Check the type."),
      order("Arrange the steps for reading a JSON file safely.", ["let text;", "try { text = await fs.readFile(file, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return []; throw e; }", "try { return JSON.parse(text); } catch { throw new Error('Invalid JSON'); }"], [0, 1, 2], "Declare the variable, read the file handling a missing file, then parse handling invalid JSON.", "Read first, parse second."),
      mcq("Which URL property holds the query parameters?", ["url.query", "url.searchParams", "url.params", "url.hash"], 1, "searchParams is a URLSearchParams object with get, set and has.", "It is a URLSearchParams object."),
    ],
  },
};
