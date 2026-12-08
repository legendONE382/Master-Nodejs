import { ex, mcq, order, predict, prints, test, tf, topic, type ModuleSpec } from "./author.ts";

export const module03: ModuleSpec = {
  slug: "nodejs-fundamentals",
  title: "Node.js Fundamentals",
  description:
    "Learn what Node.js is, how it runs JavaScript outside the browser, why its event-driven, non-blocking design matters, and how to install it, use npm, the REPL and the documentation.",
  order: 3,
  region: {
    slug: "nodejs-laboratory",
    name: "Node.js Laboratory",
    tagline: "JavaScript, taken out of the browser and put to work.",
    theme: { ground: "#3d6b73", groundAlt: "#345c63", path: "#cfd8dc", accent: "#5ee6b0", water: "#2f6f8f", prop: "gears" },
    mentor: { name: "Dr. Vera Stack", role: "Chief Inventor", color: "#2f8f83" },
    world: { x: 0.44, y: 0.8 },
  },
  topics: [
    topic("what-is-nodejs", "What is Node.js?", "A runtime that executes JavaScript outside the browser, with access to files, networks and processes.", {
      objectives: ["Define Node.js", "List what Node.js adds to JavaScript", "Describe typical Node.js uses"],
      text: [
        "**Node.js** is an open-source, cross-platform JavaScript runtime. It takes the V8 engine from Chrome and adds a set of server-side APIs: the file system, networking, processes, streams and cryptography. The language is the same JavaScript you already know; the environment is different.",
        "Node.js is used for web servers and APIs, command-line tools, build pipelines, real-time applications such as chat, and desktop applications. Because the same language runs on both sides of a web application, teams can share code and skills.",
      ],
      diagram: { kind: "layers", title: "What Node.js is made of", nodes: [{ label: "Your JavaScript", tone: "accent" }, { label: "Node.js APIs", note: "fs, http, path, crypto, process" }, { label: "V8 engine", note: "executes JavaScript" }, { label: "libuv", note: "event loop, thread pool, async I/O", tone: "muted" }] },
      code: { code: `console.log("Running on", process.version);
console.log("Platform:", process.platform);
console.log("Arguments:", process.argv.slice(2).join(", "));`, explanation: ["process is a Node.js global that describes the running program.", "process.version tells you the Node.js release.", "process.argv contains the command-line arguments."] },
      mistake: { title: "Calling Node.js a framework", body: "Node.js is a runtime, not a framework. Express is a framework that runs on Node.js." },
      checks: [mcq("What is Node.js?", ["A JavaScript framework", "A runtime that executes JavaScript outside the browser", "A database", "A browser"], 1, "Node.js is a runtime: an engine plus server-side APIs.", "It runs JavaScript, it is not a library you import."), tf("Node.js can read and write files.", true, "The fs module gives Node.js access to the file system, which browsers do not have.", "Which API exists in Node.js but not in browsers?")],
    }),
    topic("history-and-purpose", "History and purpose", "Why Node.js was created and the problem it set out to solve.", {
      objectives: ["Summarise why Node.js was created", "Explain the scalability problem it addresses", "Recognise where Node.js fits and where it does not"],
      text: [
        "Node.js was created by Ryan Dahl in 2009. The motivation came from a simple observation: most web servers spent their time waiting. A typical server blocked a thread for every request while it waited for the database or the disk, so handling many users meant many threads and lots of memory.",
        "Dahl's idea was to use JavaScript, a language built around events and callbacks, together with a non-blocking I/O model, so one thread could juggle many requests. Node.js is excellent for I/O-heavy work such as APIs and real-time apps. It is a poor fit for long, CPU-heavy computations, which block the single thread; those are better split into worker processes or another language.",
      ],
      code: { code: `// Node.js handles many waiting requests on one thread
const waiting = [];
for (let i = 1; i <= 3; i++) {
  waiting.push(new Promise((resolve) => setTimeout(() => resolve(i), i * 100)));
}
Promise.all(waiting).then((values) => console.log("All finished:", values.join(",")));`, explanation: ["Three timers are started together; none blocks the others.", "Promise.all reports when every one has finished.", "This is the pattern behind handling many requests concurrently."] },
      mistake: { title: "Using Node.js for heavy computation", body: "Image processing or big loops block the event loop and every user. Offload CPU-heavy work to workers or a separate service." },
      checks: [mcq("Which kind of work is Node.js best suited to?", ["Long CPU-heavy calculations", "I/O-heavy work such as APIs and real-time applications", "Device drivers", "Operating systems"], 1, "Node.js shines when the program spends its time waiting on I/O.", "Think about what the event loop is good at."), tf("Node.js was created to make blocking, thread-per-request servers faster.", false, "It was created to avoid blocking altogether with an event-driven, non-blocking model.", "The problem was waiting, not threads.")],
    }),
    topic("browser-javascript-vs-nodejs", "Browser JavaScript vs Node.js", "The same language, different globals and APIs.", {
      objectives: ["List globals that exist only in browsers", "List globals that exist only in Node.js", "Explain why the same code can fail in the other environment"],
      text: [
        "Both environments run the same language and share the standard library (Array, Promise, JSON, Math). The difference is the host APIs. Browsers provide `window`, `document`, `localStorage` and the DOM. Node.js provides `process`, `Buffer`, `__dirname` (CommonJS) and modules such as `fs`, `path` and `http`.",
        "Code that touches `document` fails in Node.js, and code that requires `fs` fails in the browser. The module systems also differ by default: browsers use ES modules, while Node.js supports both ES modules and CommonJS.",
      ],
      diagram: { kind: "compare", title: "Two hosts for one language", nodes: [{ label: "Browser", note: "window, document, DOM, fetch, localStorage", tone: "accent" }, { label: "Node.js", note: "process, Buffer, fs, path, http, child_process", tone: "good" }] },
      code: { code: `console.log("Shared:", typeof Promise, typeof JSON, typeof Array);
console.log("Node.js:", typeof process, typeof Buffer, typeof require);
console.log("Browser only:", typeof globalThis.document); // "undefined" here`, explanation: ["Promise, JSON and Array exist everywhere.", "process, Buffer and require are Node.js features.", "document is undefined in Node.js, which is why DOM code cannot run here."] },
      mistake: { title: "Expecting window in Node.js", body: "There is no window in Node.js. Use globalThis for the global object, and process for information about the program." },
      checks: [mcq("Which of these exists in Node.js but not in a browser?", ["document", "process", "window", "localStorage"], 1, "process is a Node.js global that describes the running program.", "Look for the Node.js-specific global."), tf("Array, Promise and JSON exist in both browsers and Node.js.", true, "These are part of the language standard library, not the host environment.", "The language itself is the same.")],
    }),
    topic("v8-engine", "V8 engine", "The JavaScript engine that powers Chrome and Node.js, and what it does with your code.", {
      objectives: ["Explain what a JavaScript engine does", "Describe parsing, compilation and optimisation", "Explain why V8 makes Node.js fast"],
      text: [
        "**V8** is the JavaScript engine developed for Chrome and reused by Node.js. It parses your source code, compiles it to machine code and executes it. Modern V8 uses **just-in-time (JIT) compilation**: code starts in an interpreter and hot functions are compiled and optimised while the program runs.",
        "V8 also manages memory with a **garbage collector** that frees objects your program no longer references. You do not free memory manually, but keeping references to large objects you no longer need prevents collection and causes memory growth.",
      ],
      diagram: { kind: "flow", title: "From source to execution", nodes: [{ label: "Source code", tone: "accent" }, { label: "Parser", note: "builds the syntax tree" }, { label: "Ignition interpreter", note: "runs immediately" }, { label: "TurboFan optimiser", note: "compiles hot code", tone: "good" }] },
      code: { code: `function hot(n) {
  let total = 0;
  for (let i = 0; i < n; i++) total += i;
  return total;
}
// The first calls are interpreted; repeated calls get optimised
console.log(hot(10), hot(1000), hot(1000000));`, explanation: ["The function is correct regardless of how V8 runs it.", "Running it repeatedly lets the optimiser compile a fast version.", "The engine decides; your job is to write clear, predictable code."] },
      mistake: { title: "Micro-optimising by hand", body: "Write clear code first. V8 optimises hot paths automatically; clever tricks usually make code slower to read and no faster to run." },
      checks: [mcq("What does the V8 engine do?", ["Serves HTTP requests", "Parses, compiles and executes JavaScript", "Manages the database", "Styles web pages"], 1, "V8 is the JavaScript engine: it turns source code into running machine code.", "It is the engine, not a server."), tf("V8 frees unused memory automatically with a garbage collector.", true, "Garbage collection reclaims objects that are no longer reachable.", "Do you call free() in JavaScript?")],
    }),
    topic("event-driven-architecture", "Event-driven architecture", "Programs that react to events instead of following a fixed sequence.", {
      objectives: ["Define events, listeners and emitters", "Use the events module", "Explain why event-driven code suits I/O"],
      text: [
        "In an **event-driven** program, the flow is decided by events: a request arrives, a file finishes reading, a timer fires. You register a **listener** (a function) for an event, and the runtime calls it when the event occurs. This inverts control: you describe what should happen, not when.",
        "Node.js has a built-in `EventEmitter` in the `events` module. Many core objects, such as HTTP servers and streams, are emitters. You listen with `.on(event, listener)`, emit with `.emit(event, ...args)` and remove listeners with `.off()`.",
      ],
      code: { code: `const { EventEmitter } = require("events");

const bus = new EventEmitter();
bus.on("enrolled", (name) => console.log("Enrolled:", name));
bus.on("enrolled", (name) => console.log("Welcome email to", name));
bus.emit("enrolled", "Ada");
bus.emit("enrolled", "Ben");`, explanation: ["EventEmitter is created from the built-in events module.", "Several listeners can subscribe to the same event.", "emit triggers every listener in the order they were registered."] },
      mistake: { title: "Leaking listeners", body: "Adding a listener inside a function that runs repeatedly accumulates listeners and can trigger a MaxListenersExceededWarning. Remove listeners you no longer need." },
      checks: [mcq("What does `emitter.on('data', fn)` do?", ["Emits the event", "Registers fn to run whenever 'data' is emitted", "Removes fn", "Returns the data"], 1, "on registers a listener; emit triggers it.", "on subscribes, emit publishes."), predict("How many lines are printed by `bus.emit('x')` when two listeners are registered for 'x'?", `const { EventEmitter } = require("events");\nconst bus = new EventEmitter();\nbus.on("x", () => console.log("one"));\nbus.on("x", () => console.log("two"));\nbus.emit("x");`, ["0", "1", "2", "3"], 2, "Every registered listener runs once per emit, so two lines are printed.", "Each listener runs once.")],
    }),
    topic("non-blocking-io", "Non-blocking I/O", "How Node.js performs input and output without freezing the program.", {
      objectives: ["Explain non-blocking I/O", "Use callback and promise based fs APIs", "Explain the role of the thread pool"],
      text: [
        "**I/O** (input/output) means reading files, talking to the network or querying a database. Node.js performs I/O asynchronously: the call returns immediately, the operating system or a small **thread pool** (managed by libuv) does the work, and the result is delivered to your callback or promise when it is ready.",
        "Because the main thread never waits, one process can have thousands of operations in flight. The cost is that you must think in callbacks, promises or async/await, and that any CPU-heavy code you write blocks everything else.",
      ],
      code: { code: `const fs = require("fs/promises");

async function readBoth() {
  const [a, b] = await Promise.all([
    fs.readFile("a.txt", "utf8"),
    fs.readFile("b.txt", "utf8"),
  ]);
  console.log(a.length + b.length);
}
readBoth().catch((error) => console.log("Error:", error.code));`, explanation: ["fs/promises is the promise-based file API.", "Promise.all starts both reads at the same time.", "catch handles the case where a file does not exist (ENOENT)."] },
      mistake: { title: "Mixing *Sync and async styles", body: "Pick one style per function. Awaiting a callback-style call does nothing because it returns undefined, not a promise." },
      checks: [mcq("What happens when you call an asynchronous fs function?", ["It blocks until the file is read", "It returns immediately and delivers the result later", "It throws", "It reads the file on the main thread"], 1, "Asynchronous I/O returns immediately; the result arrives through a callback or promise.", "The thread must stay free."), tf("A long CPU-heavy loop in Node.js blocks other requests.", true, "The single thread is busy with the loop, so nothing else can run until it finishes.", "How many threads run your JavaScript?")],
    }),
    topic("nodejs-event-loop", "The Node.js event loop", "The phases of the loop that make non-blocking I/O work.", {
      objectives: ["Name the main phases", "Explain where timers, I/O and immediates run", "Use setImmediate and process.nextTick appropriately"],
      text: [
        "Node.js's event loop runs in phases. **Timers** run expired `setTimeout` and `setInterval` callbacks. **Pending callbacks** run deferred system callbacks. **Poll** retrieves new I/O events and runs their callbacks, waiting if necessary. **Check** runs `setImmediate` callbacks. **Close callbacks** handle closed sockets. Between every phase the microtask queue is drained.",
        "`process.nextTick` runs before the loop continues, ahead of promises, so it should be used sparingly. `setImmediate` runs in the check phase, after the poll phase. For most application code the distinction does not matter; it matters when you need to yield to the loop between heavy pieces of work.",
      ],
      diagram: { kind: "cycle", title: "Event loop phases", nodes: [{ label: "timers", note: "setTimeout, setInterval", tone: "accent" }, { label: "pending callbacks" }, { label: "poll", note: "I/O callbacks", tone: "good" }, { label: "check", note: "setImmediate" }, { label: "close callbacks", tone: "muted" }] },
      code: { code: `setImmediate(() => console.log("immediate"));
setTimeout(() => console.log("timer"), 0);
process.nextTick(() => console.log("nextTick"));
Promise.resolve().then(() => console.log("promise"));
console.log("sync");
// sync, nextTick, promise, then timer/immediate in loop order`, explanation: ["Synchronous code runs first.", "nextTick callbacks run before promise microtasks.", "Timer and immediate order can vary at the top level; inside an I/O callback, immediates always run first."] },
      mistake: { title: "Overusing process.nextTick", body: "nextTick callbacks run before the loop continues, so a recursive nextTick chain starves I/O. Use setImmediate to yield." },
      checks: [mcq("In which phase do setImmediate callbacks run?", ["timers", "poll", "check", "close"], 2, "setImmediate callbacks run in the check phase, after the poll phase.", "The API is named after the phase."), tf("Microtasks are drained between event loop phases.", true, "After each phase the engine drains the microtask queue before moving on.", "What happens between phases?")],
    }),
    topic("installing-nodejs", "Installing Node.js", "Install Node.js and npm, verify the installation and choose a version.", {
      objectives: ["Install Node.js from the official site", "Verify node and npm", "Explain LTS versus current releases"],
      text: [
        "Download Node.js from nodejs.org. Choose the **LTS** (Long Term Support) release for real projects: it receives security and maintenance updates for years. The **Current** release has the newest features but a shorter support window. Version numbers are even for LTS lines (20, 22, 24) and odd for current lines.",
        "After installing, verify with `node -v` and `npm -v` in a terminal. A version manager such as nvm or fnm is useful when you need several Node.js versions side by side.",
      ],
      code: { language: "bash", code: `$ node -v
v22.23.4
$ npm -v
10.9.9
$ which node
/usr/local/bin/node`, explanation: ["node -v prints the runtime version.", "npm -v prints the package manager version.", "which node shows where the binary lives, which helps diagnose path problems."], runnable: false },
      mistake: { title: "Installing with sudo", body: "Running npm install -g with sudo can create permission problems. Install Node.js in your user directory or use a version manager." },
      checks: [mcq("Which Node.js release should most projects use?", ["The newest Current release", "The LTS release", "The oldest supported release", "Any version"], 1, "LTS releases are supported for years and are the safest choice for production.", "Long Term Support."), tf("npm is installed together with Node.js.", true, "The official Node.js installer bundles npm.", "Which package manager comes with Node.js?")],
    }),
    topic("npm", "npm", "The Node Package Manager: find, install and manage third-party code.", {
      objectives: ["Explain what npm is", "Install a package locally and globally", "Run npm commands"],
      text: [
        "**npm** is the default package manager for Node.js and the largest software registry in the world. It does three jobs: it stores and serves packages, it installs them into your project, and it runs scripts. Every project gets a `node_modules` folder and a `package.json` file describing its dependencies.",
        "Install a package with `npm install name` (saved to dependencies), `npm install -D name` (saved to devDependencies) or `npm install -g name` (globally, for tools). Use `npm ls` to see what is installed and `npm outdated` to see what can be updated.",
      ],
      code: { language: "bash", code: `$ npm init -y              # create package.json
$ npm install express      # add a runtime dependency
$ npm install -D vitest    # add a development dependency
$ npm ls --depth=0         # list direct dependencies`, explanation: ["npm init -y creates a package.json with sensible defaults.", "express is saved under dependencies because the app needs it at runtime.", "vitest is a devDependency: needed for development and tests, not in production."], runnable: false },
      mistake: { title: "Committing node_modules", body: "node_modules is large and reproducible from package.json and package-lock.json. Add it to .gitignore." },
      checks: [mcq("Which command adds a package as a development dependency?", ["npm install name", "npm install -D name", "npm add -g name", "npm init name"], 1, "The -D (or --save-dev) flag records the package under devDependencies.", "The flag stands for dev."), tf("npm can run scripts defined in package.json.", true, "npm run <script> executes the command defined under scripts.", "What does npm run do?")],
    }),
    topic("node-repl", "Node REPL", "An interactive prompt for trying JavaScript and Node.js APIs quickly.", {
      objectives: ["Start and leave the REPL", "Use REPL shortcuts", "Load a module in the REPL"],
      text: [
        "Typing `node` with no file opens the **REPL** (Read-Eval-Print Loop): an interactive prompt that evaluates each expression you type and prints the result. It is the fastest way to check a method, explore a module or test an idea.",
        "Useful commands: `.help` lists commands, `.exit` (or Ctrl+D) leaves, `.editor` opens multi-line editing, `_` refers to the previous result, and `require('path')` loads a module. You can also preload modules with `node -e \"console.log(1+1)\"` for one-off commands.",
      ],
      code: { language: "bash", code: `$ node
> 2 + 2
4
> const path = require('path')
> path.extname('report.pdf')
'.pdf'
> [1,2,3].map(n => n * 2)
[ 2, 4, 6 ]
> .exit`, explanation: ["The prompt evaluates expressions and prints results.", "require works in the REPL for CommonJS.", ".exit returns you to the shell."], runnable: false },
      mistake: { title: "Expecting variables to persist between REPL sessions", body: "Each REPL session starts fresh. Anything you want to keep belongs in a file." },
      checks: [mcq("How do you open the Node REPL?", ["node --repl", "node with no file name", "npm repl", "node start"], 1, "Running node without arguments starts the interactive prompt.", "No file, no script."), tf("The underscore variable _ holds the previous result in the REPL.", true, "The REPL assigns the last evaluated value to _.", "It is a REPL convenience.")],
    }),
    topic("running-javascript-files", "Running JavaScript files with Node", "Execute scripts, pass arguments and read exit codes.", {
      objectives: ["Run a file with node", "Pass and read command-line arguments", "Understand exit codes"],
      text: [
        "Run a script with `node file.js`. Anything after the file name becomes a command-line argument: `node report.js 2026 --verbose`. Inside the script, `process.argv` is an array whose first two entries are the path to node and the path to the script; your arguments start at index 2.",
        "A process exits with code 0 on success and a non-zero code on failure. `process.exit(1)` ends the program immediately with an error code, which is how shell scripts and CI pipelines detect failure. Throwing an uncaught error also exits with a non-zero code.",
      ],
      code: { code: `// node greet.js Ada
const args = process.argv.slice(2);
const name = args[0] || "world";
console.log(\`Hello, \${name}!\`);

if (args.includes("--shout")) {
  console.log("HELLO!");
  process.exitCode = 0;
}`, explanation: ["slice(2) removes the node and script paths.", "The first argument is used as the name, with a fallback.", "process.exitCode sets the exit status without killing the process immediately."] },
      mistake: { title: "Reading arguments from index 0", body: "process.argv[0] is the node binary and [1] is the script path. Your own arguments start at index 2." },
      checks: [mcq("Where do user arguments start in process.argv?", ["Index 0", "Index 1", "Index 2", "Index 3"], 2, "The first two entries are the node executable and the script path.", "Two entries come before yours."), tf("An uncaught exception makes the process exit with a non-zero code.", true, "Node.js prints the error and exits with code 1, which signals failure to the shell.", "How do shells detect failure?")],
    }),
    topic("nodejs-documentation", "Node.js documentation", "Find accurate answers in the official documentation and read API pages effectively.", {
      objectives: ["Navigate the Node.js documentation", "Read a method signature and its options", "Check version compatibility"],
      text: [
        "The official documentation at nodejs.org/docs is the reference for every core module. Each page lists the module's classes, methods and events with signatures, parameters, return values and examples. The **Stability index** at the top of a page tells you how safe an API is to rely on: 0 is deprecated, 1 is experimental, 2 is stable.",
        "Read the version selector carefully: an API that exists in Node.js 24 may not exist in Node.js 18. When you are unsure about a method, check the signature for whether it is synchronous, callback-based or promise-based; modern Node.js offers promise versions of most fs methods under `require('node:fs/promises')`.",
      ],
      code: { code: `// The 'node:' prefix makes it explicit that a module is built in
const fs = require("node:fs/promises");
const path = require("node:path");

console.log(typeof fs.readFile, typeof path.join);`, explanation: ["The node: prefix is optional but recommended: it avoids confusion with npm packages of the same name.", "fs/promises is the promise-based file API.", "Documentation pages show which form each method takes."] },
      mistake: { title: "Trusting outdated blog posts", body: "Search results often show tutorials for older versions. Check the documentation for your Node.js version." },
      checks: [mcq("What does a stability index of 0 mean on a documentation page?", ["Stable", "Deprecated", "Experimental", "New"], 1, "Stability 0 means deprecated; 1 is experimental and 2 is stable.", "It is the lowest level."), tf("The node: prefix is required to load built-in modules.", false, "It is optional. It makes the import explicit and avoids clashes with npm packages.", "Can you require('fs') without the prefix?")],
    }),
    topic("project-structure", "Project structure", "Organise a Node.js project so it stays understandable as it grows.", {
      objectives: ["Choose a folder layout", "Separate entry points, routes, services and utilities", "Keep configuration out of code"],
      text: [
        "A small project can be a single file. As soon as it grows, separate concerns: an **entry point** (`src/index.js` or `server.js`) that starts the program, **routes** that define endpoints, **controllers** that handle requests, **services** that hold business logic, **models** that talk to the database, and **utils** for small helpers. Tests live in `tests/` or beside the code.",
        "Keep configuration (ports, database URLs, secrets) in environment variables, read them in one config module, and never commit secrets. A `README.md` explains how to install, run and test the project.",
      ],
      diagram: { kind: "flow", title: "A typical layout", nodes: [{ label: "src/index.js", note: "entry point", tone: "accent" }, { label: "src/routes", note: "URL mapping" }, { label: "src/controllers", note: "request handling" }, { label: "src/services", note: "business logic", tone: "good" }, { label: "src/models", note: "database access", tone: "warn" }] },
      code: { language: "bash", code: `my-app/
  package.json
  .env.example
  README.md
  src/
    index.js        # entry point
    config.js       # reads environment variables
    routes/
    controllers/
    services/
    models/
    utils/
  tests/`, explanation: ["The entry point wires everything together and starts the server.", "config.js is the only place that reads process.env.", "Tests sit outside src so they are not deployed."], runnable: false },
      mistake: { title: "Putting everything in one file", body: "A 2000-line server file is hard to test and review. Split by responsibility early; it costs little and pays off quickly." },
      checks: [mcq("Where should environment variables be read?", ["In every file that needs them", "In one configuration module", "In the README", "In package.json"], 1, "A single config module validates and exports configuration, so the rest of the code does not touch process.env.", "One place to validate."), tf("Business logic should live inside route definitions.", false, "Routes should be thin: they map URLs to controllers. Business logic belongs in services so it can be tested without HTTP.", "Which layer should be testable without a server?")],
    }),
  ],
  practical: topic("command-line-application", "Practical: Build a command-line application", "Write a small CLI that parses arguments, validates input and prints a report.", {
    objectives: ["Parse command-line arguments", "Validate input and report errors", "Print formatted output and set an exit code"],
    text: [
      "A command-line application reads `process.argv`, validates the arguments, does the work and prints a result. Good CLIs print usage information when arguments are missing, use exit codes to signal failure, and keep output easy to read.",
      "In this practical you implement the argument parser and the report function. The tests call your functions directly and also check the printed output.",
    ],
    code: { code: `// node marks.js Ada 92 Ben 58
// parseArgs turns ["Ada", "92", "Ben", "58"] into [{ name: "Ada", score: 92 }, ...]`, explanation: ["Arguments arrive as strings, so scores must be converted with Number().", "Invalid scores should produce an error rather than NaN.", "The report is built from the parsed records."] },
    steps: [
      { title: "Parse pairs", body: "Read arguments in pairs: name then score." },
      { title: "Validate", body: "A score must be a number from 0 to 100; otherwise throw an Error naming the problem." },
      { title: "Report", body: "Count students, count passes and compute the average." },
      { title: "Print", body: "main() prints the report and uses process.exitCode = 1 on error." },
    ],
    checks: [mcq("Why does a CLI set a non-zero exit code on failure?", ["To slow the program", "So scripts and CI can detect that it failed", "To print more text", "It is required by Node.js"], 1, "Shell scripts and CI pipelines rely on exit codes to know whether a command succeeded.", "How does a shell know it failed?")],
    exercise: ex("m3-cli-marks", "Command-line marks report", "terminal", "Implement three functions. `parseArgs(args)` receives an array of strings in name/score pairs and returns an array of `{ name, score }` objects; it must throw `new Error(\"Invalid score for \" + name)` when a score is missing or not a number from 0 to 100. `buildReport(students)` returns `{ count, passed, average }` where `passed` counts scores of 60 or more and `average` is rounded to one decimal (0 for an empty list). `main(args)` parses the arguments, prints `Students: N`, `Passed: N`, `Average: X` on separate lines and returns 0; on error it prints `Error: <message>` and returns 1. Call `console.log(buildReport(parseArgs(process.argv.slice(2))))` at the end so the output panel shows something when you run it.", `function parseArgs(args) {
  // Convert ["Ada", "92", "Ben", "58"] into records
}

function buildReport(students) {
  // Return { count, passed, average }
}

function main(args) {
  // Print the report or an error; return an exit code
}

console.log(buildReport(parseArgs(process.argv.slice(2))));`, `function parseArgs(args) {
  const students = [];
  for (let i = 0; i < args.length; i += 2) {
    const name = args[i];
    const raw = args[i + 1];
    const score = Number(raw);
    if (raw === undefined || Number.isNaN(score) || score < 0 || score > 100) {
      throw new Error("Invalid score for " + name);
    }
    students.push({ name, score });
  }
  return students;
}

function buildReport(students) {
  const count = students.length;
  if (count === 0) return { count: 0, passed: 0, average: 0 };
  const total = students.reduce((sum, s) => sum + s.score, 0);
  return {
    count,
    passed: students.filter((s) => s.score >= 60).length,
    average: Math.round((total / count) * 10) / 10,
  };
}

function main(args) {
  try {
    const report = buildReport(parseArgs(args));
    console.log("Students: " + report.count);
    console.log("Passed: " + report.passed);
    console.log("Average: " + report.average);
    return 0;
  } catch (error) {
    console.log("Error: " + error.message);
    return 1;
  }
}

console.log(buildReport(parseArgs(process.argv.slice(2))));`, [
      test("parses pairs", "parseArgs(['Ada', '92', 'Ben', '58'])", [{ name: "Ada", score: 92 }, { name: "Ben", score: 58 }]),
      test("empty arguments give an empty list", "parseArgs([])", []),
      test("rejects a non-numeric score", "(() => { try { parseArgs(['Ada', 'x']); return false; } catch (e) { return e.message; } })()", "Invalid score for Ada"),
      test("rejects a score above 100", "(() => { try { parseArgs(['Ada', '101']); return false; } catch (e) { return true; } })()", true),
      test("builds the report", "buildReport([{ name: 'A', score: 90 }, { name: 'B', score: 50 }])", { count: 2, passed: 1, average: 70 }),
      test("empty report", "buildReport([])", { count: 0, passed: 0, average: 0 }),
      test("main returns 0 on success", "main(['Ada', '92'])", 0),
      test("main returns 1 on error", "main(['Ada'])", 1),
    ], [
      "Loop with i += 2 so each iteration handles one name and one score.",
      "Number('x') is NaN, so check with Number.isNaN.",
      "main wraps everything in try/catch and returns 0 or 1.",
    ], "Parsing arguments into validated records and then building a report is the same structure as an HTTP handler: parse input, validate, do the work, return a result.", 50),
    minutes: 40,
    quest: { title: "The Silent Terminal", briefing: ["The laboratory's terminal only prints 'command not understood'. Every tool here needs arguments, and nobody has written the parser.", "Build the marks report tool. Once the lab can read its own commands, the rest of the machines will follow."], success: "The terminal answers every command correctly. The laboratory is talking again.", failHint: "Check that you validate scores before building the report." },
  }),
  assessment: {
    title: "Node.js Fundamentals Assessment",
    passScore: 70,
    questions: [
      mcq("What is Node.js?", ["A JavaScript framework", "A runtime for executing JavaScript outside the browser", "A web browser", "A database"], 1, "Node.js is a runtime built on the V8 engine with server-side APIs.", "It runs JavaScript; it is not a library."),
      mcq("Which global object exists in Node.js but not in browsers?", ["window", "document", "process", "localStorage"], 2, "process describes the running Node.js program.", "Which one describes the program itself?"),
      predict("What is printed?", `console.log(typeof document, typeof process);`, ["object object", "undefined object", "object undefined", "undefined undefined"], 1, "In Node.js document is undefined while process is an object.", "One of these is browser-only."),
      mcq("What does the V8 engine do?", ["Handles HTTP", "Parses, compiles and executes JavaScript", "Stores files", "Manages npm"], 1, "V8 is the JavaScript engine used by Chrome and Node.js.", "It is the engine."),
      mcq("Which module lets you react to events?", ["path", "events", "os", "url"], 1, "The events module provides EventEmitter.", "The module is named after its main class."),
      predict("What is printed?", `const { EventEmitter } = require("events");\nconst e = new EventEmitter();\ne.on("go", (n) => console.log("go", n));\ne.emit("go", 1);\ne.emit("go", 2);`, ["go 1", "go 1 go 2", "go 2", "nothing"], 1, "Each emit triggers the listener once, so both lines print.", "The listener stays registered."),
      mcq("Why is Node.js poor at long CPU-heavy computations?", ["It has no loops", "CPU work blocks the single thread and every other request", "It cannot use memory", "JavaScript is too slow for any maths"], 1, "Heavy computation occupies the event loop, so nothing else can be served.", "There is one thread."),
      mcq("Where do user command-line arguments start in process.argv?", ["Index 0", "Index 1", "Index 2", "Index 4"], 2, "Indices 0 and 1 are the node binary and the script path.", "Two entries come first."),
      tf("npm is installed together with Node.js.", true, "The official installer bundles npm.", "Which package manager ships with Node.js?"),
      order("Arrange the layers of Node.js from top to bottom.", ["Your JavaScript code", "Node.js core modules", "V8 engine", "Operating system"], [0, 1, 2, 3], "Code calls core modules, which rely on the engine and the operating system beneath.", "Start with what you write."),
      mcq("Which command installs a package as a development dependency?", ["npm install pkg", "npm install -D pkg", "npm install -g pkg", "npm run pkg"], 1, "-D saves the package under devDependencies.", "The flag stands for dev."),
    ],
  },
};
