import { ex, mcq, order, predict, prints, test, tf, topic, type ModuleSpec } from "./author.ts";

export const module02: ModuleSpec = {
  slug: "asynchronous-javascript",
  title: "Asynchronous JavaScript",
  description:
    "Understand how JavaScript handles work that takes time: callbacks, promises, async/await, the event loop and the fetch API. You will write code that waits for data without freezing the program.",
  order: 2,
  region: {
    slug: "async-station",
    name: "Async Station",
    tagline: "Where every train runs on its own timetable.",
    theme: { ground: "#56607a", groundAlt: "#4b546b", path: "#d9c9a0", accent: "#ffb454", water: "#2f6f8f", prop: "pylons" },
    mentor: { name: "Conductor Ticks", role: "Station Master", color: "#c96f3b" },
    world: { x: 0.3, y: 0.6 },
  },
  topics: [
    topic("synchronous-and-asynchronous-programming", "Synchronous and asynchronous programming", "Why some work must wait, and how programs keep running while it does.", {
      objectives: ["Distinguish synchronous from asynchronous code", "Predict the order of console output", "Explain why long tasks block a program"],
      text: [
        "**Synchronous** code runs one line at a time, in order. Each statement must finish before the next begins. **Asynchronous** code starts a task that will finish later and lets the program continue in the meantime. Reading a large file, querying a database or calling a web API all take time; if they were synchronous, the whole program would freeze until they finished.",
        "JavaScript runs on a single thread, so it cannot literally do two things at once. Instead it hands slow work to the runtime (the browser or Node.js), registers what to do when the work completes, and returns to the event loop. The result arrives later as a callback or a promise.",
      ],
      code: { code: `console.log("1. start");

setTimeout(() => {
  console.log("3. timer finished");
}, 0);

console.log("2. end of script");`, explanation: ["The two console.log calls run immediately, in order.", "setTimeout registers a function to run later; 0 ms still means 'after the current script'.", "Output order is 1, 2, 3: the timer callback runs after the script ends."] },
      mistake: { title: "Assuming setTimeout(0) runs immediately", body: "A zero delay does not run the callback at once. It queues the callback to run after the current script and any queued microtasks." },
      checks: [predict("What is the output order?", `console.log("A");\nsetTimeout(() => console.log("B"), 0);\nconsole.log("C");`, ["A B C", "A C B", "B A C", "C A B"], 1, "The script runs A and C first; the timer callback runs afterwards, so the order is A, C, B.", "Which lines run immediately?"), mcq("Why does JavaScript use asynchronous APIs for network requests?", ["To make the code shorter", "So the single thread is not blocked while waiting", "Because HTTP is synchronous", "To avoid using functions"], 1, "The thread stays free to handle other work, such as user input, while the request is in flight.", "What would happen to the page if a request blocked the thread?")],
    }),
    topic("blocking-and-non-blocking-operations", "Blocking and non-blocking operations", "What it means for an operation to block, and why servers care about the difference.", {
      objectives: ["Define blocking and non-blocking", "Identify blocking calls in JavaScript", "Explain why non-blocking I/O scales"],
      text: [
        "A **blocking** operation stops everything else until it completes. A synchronous file read or a long loop is blocking: no other code on that thread can run. A **non-blocking** operation starts the work, returns immediately and reports the result later through a callback or promise.",
        "Node.js is designed around non-blocking I/O. A single Node.js process can handle thousands of connections because it never sits idle waiting for one slow request; it starts the work, moves on and reacts when the result arrives. Blocking calls in a server are a serious problem because every other user waits too.",
      ],
      diagram: { kind: "compare", title: "Blocking versus non-blocking", nodes: [{ label: "Blocking", note: "thread waits; nothing else runs", tone: "warn" }, { label: "Non-blocking", note: "work is delegated; thread stays free", tone: "good" }] },
      code: { code: `const fs = require("fs");

// Non-blocking: the callback runs when the file is ready
fs.readFile("notes.txt", "utf8", (error, text) => {
  if (error) return console.log("Could not read the file");
  console.log("File length:", text.length);
});

console.log("This line runs before the file is read");`, explanation: ["readFile starts the read and returns immediately.", "The callback runs later with either an error or the file contents.", "The last line proves the program was not blocked."] },
      mistake: { title: "Using readFileSync in a server", body: "The *Sync variants block the thread. They are fine in scripts and startup code, but never in a request handler." },
      checks: [mcq("Which call blocks the thread?", ["fs.readFile", "fs.readFileSync", "fetch", "setTimeout"], 1, "readFileSync waits for the file before returning, so nothing else can run.", "Look for the name that promises to be synchronous."), tf("A non-blocking call returns before its work is finished.", true, "That is the definition of non-blocking: the result is delivered later through a callback or promise.", "Think about what 'returns immediately' means.")],
    }),
    topic("callbacks", "Callbacks", "Pass a function to be called later, the original way to handle asynchronous results.", {
      objectives: ["Write a function that accepts a callback", "Call the callback with an error or a result", "Follow the error-first convention"],
      text: [
        "A **callback** is a function passed to another function to be called when a task completes. Node.js established the **error-first** convention: the callback's first argument is an error (or `null`), and the remaining arguments are the result. This makes error handling explicit at every step.",
        "You already use callbacks with array methods such as `map`. Asynchronous callbacks are the same idea, except that they run later rather than immediately.",
      ],
      code: { code: `function loadScore(id, callback) {
  setTimeout(() => {
    if (id <= 0) return callback(new Error("Invalid id"));
    callback(null, id * 10);
  }, 50);
}

loadScore(3, (error, score) => {
  if (error) return console.log("Failed:", error.message);
  console.log("Score:", score);
});`, explanation: ["loadScore takes a callback and calls it when the timer fires.", "On failure the callback receives an Error; on success it receives null and the result.", "The caller checks the error first, then uses the result."] },
      mistake: { title: "Calling the callback twice", body: "Return after calling the callback with an error, otherwise the success path runs as well and the caller receives both." },
      checks: [mcq("In the error-first convention, what is the first argument of a callback?", ["The result", "An error or null", "The request", "A timestamp"], 1, "The first argument is the error, which is null when the operation succeeded.", "The convention is named after it."), predict("What is printed?", `function run(done) { done(); console.log("after"); }\nrun(() => console.log("inside"));`, ["inside after", "after inside", "inside", "after"], 0, "The callback runs where it is called, so 'inside' prints before 'after'.", "A synchronous callback runs immediately.")],
    }),
    topic("callback-hell", "Callback hell", "Recognise deeply nested callbacks and learn the ways out of it.", {
      objectives: ["Recognise nested callback problems", "Explain why nesting hurts readability and error handling", "Refactor towards promises"],
      text: [
        "When asynchronous steps depend on each other, callbacks nest: the result of one is needed by the next. Each level adds indentation, and error handling must be repeated at every level. This is called **callback hell** or the pyramid of doom. It is hard to read, hard to test and easy to get wrong.",
        "The modern solution is to return a **promise** from each step and chain `.then()` calls, or to use `async/await`, which reads like synchronous code. Both approaches flatten the structure and give one place to handle errors.",
      ],
      code: { code: `// Callback hell
getUser(id, (err, user) => {
  if (err) return handle(err);
  getClass(user.classId, (err, cls) => {
    if (err) return handle(err);
    getScores(cls.id, (err, scores) => {
      if (err) return handle(err);
      console.log(user.name, scores.length);
    });
  });
});

// The same flow with promises
getUser(id)
  .then((user) => getClass(user.classId))
  .then((cls) => getScores(cls.id))
  .then((scores) => console.log(scores.length))
  .catch(handle);`, explanation: ["Each callback level depends on the previous result, so the code nests.", "The error check is repeated three times.", "The promise chain keeps the same order with one indentation level and one catch."] },
      mistake: { title: "Swallowing errors in nested callbacks", body: "Forgetting a single `if (err) return` means later steps run with undefined data and fail far from the real cause." },
      checks: [mcq("Which technique most directly removes nested callbacks?", ["More comments", "Promises and async/await", "setTimeout", "Global variables"], 1, "Promises flatten the flow into a chain and async/await makes it read sequentially.", "Look for the approach that removes the nesting."), tf("Callback hell is mainly a performance problem.", false, "It is primarily a readability and error-handling problem. The nested version performs the same steps.", "Think about what makes the code hard to maintain.")],
    }),
    topic("promises", "Promises", "Represent a value that will exist in the future, and chain work onto it.", {
      objectives: ["Create a promise with the Promise constructor", "Resolve and reject a promise", "Return promises from functions"],
      text: [
        "A **promise** is an object representing the eventual result of an asynchronous operation. It is created with `new Promise((resolve, reject) => { ... })`. Calling `resolve(value)` fulfils it; calling `reject(error)` rejects it. Once settled, a promise never changes.",
        "Promises can be returned from functions and chained, which is what makes them composable. A function that returns a promise lets the caller decide what to do next with `.then()` or `await`.",
      ],
      code: { code: `function wait(ms) {
  return new Promise((resolve) => setTimeout(() => resolve(ms), ms));
}

function loadScore(id) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (id <= 0) reject(new Error("Invalid id"));
      else resolve(id * 10);
    }, 20);
  });
}

loadScore(3).then((score) => console.log("Score:", score));
loadScore(-1).catch((error) => console.log("Failed:", error.message));`, explanation: ["wait wraps setTimeout in a promise so it can be awaited or chained.", "resolve settles the promise with a value; reject settles it with an error.", ".then receives the value; .catch receives the error."] },
      mistake: { title: "Forgetting to return the promise", body: "A function that starts asynchronous work but returns undefined cannot be chained or awaited. Always return the promise." },
      checks: [mcq("What does `new Promise((resolve, reject) => resolve(5))` produce?", ["5", "A promise that is already fulfilled with 5", "undefined", "An error"], 1, "The executor runs immediately and calling resolve settles the promise with the value 5.", "A promise can settle synchronously inside its executor."), predict("What is printed?", `Promise.resolve(2).then((n) => n * 3).then((n) => console.log(n));\nconsole.log("sync");`, ["6 sync", "sync 6", "6", "sync"], 1, ".then callbacks always run after the current synchronous code, so 'sync' prints first.", "Promise callbacks are queued as microtasks.")],
    }),
    topic("promise-states", "Promise states", "Pending, fulfilled and rejected: the three states of a promise and how they transition.", {
      objectives: ["Name the three promise states", "Explain that settled promises never change", "Use Promise.allSettled to inspect outcomes"],
      text: [
        "Every promise is in one of three states. **Pending** means the result is not available yet. **Fulfilled** means it completed with a value. **Rejected** means it failed with a reason (usually an Error). A promise moves from pending to exactly one of the other two states, and once settled it never changes.",
        "`Promise.allSettled()` is useful when you want every outcome regardless of failure: it returns an array of objects describing each result with `status`, `value` or `reason`.",
      ],
      diagram: { kind: "flow", title: "Promise states", nodes: [{ label: "pending", note: "waiting", tone: "muted" }, { label: "fulfilled", note: "has a value", tone: "good" }, { label: "rejected", note: "has a reason", tone: "warn" }] },
      code: { code: `const results = await Promise.allSettled([
  Promise.resolve("ok"),
  Promise.reject(new Error("boom")),
]);

for (const result of results) {
  console.log(result.status, result.value ?? result.reason.message);
}`, explanation: ["allSettled waits for every promise and never short-circuits.", "Each result has a status of 'fulfilled' or 'rejected'.", "Fulfilled results carry value; rejected results carry reason."] },
      mistake: { title: "Expecting a rejected promise to throw on its own", body: "An unhandled rejection is reported by the runtime, but code keeps running. Handle it with catch or try/catch." },
      checks: [mcq("How many times can a promise settle?", ["As many as needed", "Exactly once", "Never", "Twice"], 1, "A promise settles once and its state is permanent.", "The state cannot change after it is settled."), tf("Promise.all rejects as soon as one input promise rejects.", true, "Promise.all rejects immediately with the first reason, while allSettled waits for all.", "Compare all with allSettled.")],
    }),
    topic("then-catch-finally", "then(), catch() and finally()", "Chain transformations, handle errors once and always run cleanup.", {
      objectives: ["Chain then calls", "Catch errors at the end of a chain", "Use finally for cleanup"],
      text: [
        "`.then(onFulfilled)` runs when the promise fulfils and returns a new promise for whatever the callback returns, which is why chains work. `.catch(onRejected)` handles any rejection in the chain above it. `.finally(onFinally)` runs in both cases and is used for cleanup such as hiding a loading spinner.",
        "A `.then()` callback can also return a promise, in which case the chain waits for it. Throwing inside a callback rejects the next promise in the chain, so errors travel down to the nearest catch.",
      ],
      code: { code: `function loadUser(id) {
  return id > 0 ? Promise.resolve({ id, name: "Ada" }) : Promise.reject(new Error("Not found"));
}

loadUser(1)
  .then((user) => user.name.toUpperCase())
  .then((name) => console.log("Name:", name))
  .catch((error) => console.log("Error:", error.message))
  .finally(() => console.log("Done"));

loadUser(-1).then(console.log).catch((e) => console.log("Error:", e.message));`, explanation: ["Each then receives the previous result and returns the next value.", "A single catch handles every rejection above it.", "finally runs after success or failure."] },
      mistake: { title: "Putting catch in the middle of a chain", body: "A catch placed early swallows errors for the rest of the chain. Place it at the end unless you intentionally want to recover." },
      checks: [mcq("What does a `.then()` callback's return value become?", ["It is ignored", "The value of the next promise in the chain", "The original promise's value", "An error"], 1, "The value returned by a then callback fulfils the promise that then returns.", "Chaining works because then returns a new promise."), predict("What is printed?", `Promise.reject(new Error("x")).finally(() => console.log("f")).catch((e) => console.log(e.message));`, ["f x", "x f", "f", "x"], 0, "finally runs first, then the rejection continues to catch, so 'f' prints before 'x'.", "finally does not consume the rejection.")],
    }),
    topic("async-and-await", "async and await", "Write asynchronous code that reads like synchronous code.", {
      objectives: ["Declare async functions", "Await promises", "Return values from async functions"],
      text: [
        "An `async` function always returns a promise. Inside it, `await` pauses the function until the awaited promise settles, then gives you its value. If the promise rejects, `await` throws, so errors can be handled with ordinary `try/catch`. The rest of the program is not blocked: only the async function pauses.",
        "Use `await` when you need the result before continuing. When tasks are independent, start them all first and await them together with `Promise.all`, otherwise you wait for each one in turn and lose the speed-up.",
      ],
      code: { code: `function fetchScore(id) {
  return new Promise((resolve) => setTimeout(() => resolve(id * 10), 30));
}

async function report(id) {
  const score = await fetchScore(id);
  return \`Score for \${id}: \${score}\`;
}

report(3).then(console.log);

// Run independent tasks in parallel
async function both() {
  const [a, b] = await Promise.all([fetchScore(1), fetchScore(2)]);
  console.log(a, b);
}
both();`, explanation: ["fetchScore returns a promise; await unwraps its value.", "The async function returns a promise that resolves with the template string.", "Promise.all starts both tasks together and waits for both results."] },
      mistake: { title: "Awaiting in a loop when tasks are independent", body: "for (const id of ids) { await fetch(id); } runs the requests one after another. Start them all and use Promise.all." },
      checks: [mcq("What does an async function always return?", ["The value directly", "A promise", "undefined", "A generator"], 1, "Every async function returns a promise, even when it returns a plain value.", "The keyword guarantees it."), predict("What is printed?", `async function f() { return 1; }\nconsole.log(typeof f(), f() instanceof Promise);`, ["number true", "object true", "number false", "object false"], 1, "f() returns a promise object, so typeof is 'object' and it is an instance of Promise.", "What does async wrap the return value in?")],
    }),
    topic("asynchronous-error-handling", "Asynchronous error handling", "Catch failures from awaited promises and avoid unhandled rejections.", {
      objectives: ["Use try/catch with await", "Handle errors from Promise.all", "Avoid unhandled rejections"],
      text: [
        "With `await`, a rejected promise becomes a thrown error, so `try/catch` is the natural way to handle it. Wrap only the calls that can fail and where you can do something useful, and let unexpected errors bubble up to a central handler.",
        "Be careful with `Promise.all`: it rejects with the first error, but the other promises keep running and may reject later with nobody listening. Use `Promise.allSettled` when you need every result, and always attach a `.catch()` to promises you start but do not await immediately.",
      ],
      code: { code: `async function safeDivide(a, b) {
  if (b === 0) throw new Error("Division by zero");
  return a / b;
}

async function main() {
  try {
    console.log(await safeDivide(10, 2));
    console.log(await safeDivide(10, 0));
  } catch (error) {
    console.log("Caught:", error.message);
  } finally {
    console.log("Finished");
  }
}
main();`, explanation: ["Throwing inside an async function rejects its promise.", "await turns the rejection into a thrown error that catch receives.", "finally runs cleanup in both cases."] },
      mistake: { title: "try/catch around code that does not await", body: "try { fetch(url); } catch {} never catches the rejection, because nothing was awaited inside the try block." },
      checks: [mcq("How do you catch an error from an awaited promise?", ["if (error)", "try/catch around the await", "A finally block", "Promise.resolve"], 1, "await throws when the promise rejects, so try/catch handles it.", "The rejection becomes a thrown error."), tf("An unhandled promise rejection stops the whole Node.js process by default in modern versions.", true, "Since Node.js 15 an unhandled rejection terminates the process, so always handle rejections.", "Modern Node.js treats them as fatal.")],
    }),
    topic("event-loop", "The event loop", "How JavaScript decides what to run next when asynchronous work completes.", {
      objectives: ["Describe what the event loop does", "Explain how callbacks get scheduled", "Predict simple execution orders"],
      text: [
        "The **event loop** is the scheduler that makes asynchronous JavaScript work. It repeatedly checks whether the call stack is empty and, if so, takes the next task from a queue and runs it. Asynchronous results are delivered as tasks in those queues, which is why callbacks never interrupt code that is currently running.",
        "The loop runs in phases in Node.js: timers, pending callbacks, poll (I/O), check (`setImmediate`) and close callbacks. You do not need to memorise the phases, but you do need the rule: synchronous code always finishes first, then queued microtasks, then timers and I/O callbacks.",
      ],
      diagram: { kind: "cycle", title: "The loop", nodes: [{ label: "Run the call stack", note: "synchronous code", tone: "accent" }, { label: "Drain microtasks", note: "promise callbacks", tone: "good" }, { label: "Run the next task", note: "timers and I/O" }, { label: "Repeat", note: "while there is work", tone: "muted" }] },
      code: { code: `console.log("A");
setTimeout(() => console.log("D: timer"), 0);
Promise.resolve().then(() => console.log("C: microtask"));
console.log("B");`, explanation: ["A and B run synchronously.", "The promise callback is a microtask and runs as soon as the script finishes.", "The timer callback is a task and runs after microtasks, so the order is A, B, C, D."] },
      mistake: { title: "Expecting timers to be exact", body: "setTimeout(fn, 100) means 'no earlier than 100 ms'. If the thread is busy, the callback runs later." },
      checks: [predict("What is the output order?", `setTimeout(() => console.log("t"), 0);\nPromise.resolve().then(() => console.log("p"));\nconsole.log("s");`, ["s p t", "s t p", "p s t", "t p s"], 0, "Synchronous code first, then microtasks, then timers: s, p, t.", "Microtasks run before timers."), mcq("What does the event loop do?", ["Runs code in parallel", "Schedules queued tasks when the call stack is empty", "Compiles JavaScript", "Manages CSS"], 1, "The event loop takes tasks from queues and runs them when the current stack is empty.", "It is a scheduler, not a thread pool.")],
    }),
    topic("call-stack", "The call stack", "Track which function is running and read stack traces with confidence.", {
      objectives: ["Describe the call stack", "Read a stack trace", "Explain stack overflow"],
      text: [
        "The **call stack** is the list of functions that are currently running. Calling a function pushes a frame; returning pops it. JavaScript runs one frame at a time from the top of the stack, which is why a long-running function blocks everything else.",
        "A **stack trace** is a snapshot of the stack at the moment an error was thrown, printed from the innermost frame outwards. Reading it from the top tells you what failed; reading downwards tells you who called it. Infinite recursion fills the stack until it overflows with `RangeError: Maximum call stack size exceeded`.",
      ],
      code: { code: `function inner() {
  throw new Error("Something went wrong");
}
function outer() {
  inner();
}
outer();
// Error: Something went wrong
//     at inner (main.js:2:9)
//     at outer (main.js:5:3)
//     at main.js:7:1`, explanation: ["The error is thrown in inner, so it appears first in the trace.", "outer appears next because it called inner.", "The bottom line is where execution started."] },
      mistake: { title: "Reading stack traces from the bottom", body: "The most useful line is the first one: it names the error and the function that threw it." },
      checks: [mcq("In a stack trace, which line names the function that threw the error?", ["The last line", "The first line", "The middle line", "None"], 1, "Stack traces list the innermost frame first, which is where the error was thrown.", "The trace reads from the inside out."), tf("A function that never returns eventually causes a stack overflow.", true, "Infinite recursion pushes frames forever until the stack limit is reached.", "What happens when frames are never removed?")],
    }),
    topic("task-queues", "Task queues", "Where callbacks wait and in what order they run.", {
      objectives: ["Explain what a task queue is", "Distinguish the microtask and macrotask queues", "Predict order for mixed code"],
      text: [
        "When asynchronous work completes, its callback is placed in a queue. JavaScript has two kinds. The **microtask queue** holds promise callbacks (`.then`, `catch`, `finally`, code after `await`). The **task queue** (also called the macrotask queue) holds timer callbacks, I/O callbacks and events.",
        "The rule is simple and important: after the current script or task finishes, the engine drains the entire microtask queue before taking a single task from the task queue. Microtasks added while draining are also run in the same drain, so a chain of promises completes before any timer fires.",
      ],
      diagram: { kind: "flow", title: "Order of execution", nodes: [{ label: "Current code", note: "synchronous", tone: "accent" }, { label: "All microtasks", note: "promise callbacks", tone: "good" }, { label: "One task", note: "timer or I/O" }, { label: "All microtasks again", note: "then repeat", tone: "muted" }] },
      code: { code: `setTimeout(() => console.log("1 task"), 0);
setTimeout(() => console.log("2 task"), 0);
Promise.resolve().then(() => console.log("A microtask"));
Promise.resolve().then(() => console.log("B microtask"));
console.log("sync");
// sync, A microtask, B microtask, 1 task, 2 task`, explanation: ["Synchronous code runs first.", "Both promise callbacks run next, in the order they were queued.", "Timer callbacks run last, in order."] },
      mistake: { title: "Expecting timers to interleave with promises", body: "Microtasks always drain completely before the next timer or I/O callback." },
      checks: [predict("What is the output order?", `Promise.resolve().then(() => console.log("p1"));\nsetTimeout(() => console.log("t1"), 0);\nPromise.resolve().then(() => console.log("p2"));`, ["p1 p2 t1", "p1 t1 p2", "t1 p1 p2", "p2 p1 t1"], 0, "Both microtasks run before the timer, in the order they were queued.", "Drain the microtask queue first."), mcq("Which of these is a microtask?", ["A setTimeout callback", "A .then() callback", "An I/O callback", "A click event handler"], 1, "Promise reactions are microtasks; timers and I/O callbacks are tasks.", "Promise callbacks live in the special queue.")],
    }),
    topic("microtasks-and-macrotasks", "Microtasks and macrotasks", "A closer look at the two queue types and the practical consequences.", {
      objectives: ["Define microtasks and macrotasks", "Use queueMicrotask", "Avoid starving the event loop"],
      text: [
        "**Microtasks** are promise reactions, `queueMicrotask()` callbacks and the code after `await`. **Macrotasks** are timers, I/O, `setImmediate` and UI events. After every macrotask the engine drains all microtasks before running the next macrotask.",
        "This matters in practice. A long chain of microtasks can starve timers and I/O because the microtask queue is drained completely first. For heavy work, break it into pieces and yield with a timer or `setImmediate` so the event loop can breathe.",
      ],
      code: { code: `console.log("start");
queueMicrotask(() => console.log("microtask"));
setImmediate ? setImmediate(() => console.log("immediate")) : setTimeout(() => console.log("immediate"), 0);
setTimeout(() => console.log("timer"), 0);
console.log("end");
// start, end, microtask, then timer and immediate`, explanation: ["start and end are synchronous.", "queueMicrotask schedules a microtask, which runs right after the script.", "Timers and immediates are macrotasks and run afterwards."] },
      mistake: { title: "Using microtasks for heavy loops", body: "A long microtask chain blocks timers and rendering. Yield to a macrotask between chunks of heavy work." },
      checks: [mcq("What happens if a microtask schedules another microtask?", ["It waits for the next task", "It runs in the same drain, before any macrotask", "It is dropped", "It becomes a macrotask"], 1, "New microtasks are added to the same queue and run before the engine takes the next task.", "The queue is drained until empty."), tf("setImmediate is available in browsers.", false, "setImmediate is a Node.js API. In browsers use setTimeout with 0 or queueMicrotask for microtasks.", "Which runtime defines setImmediate?")],
    }),
    topic("fetch-api", "Fetch API", "Make HTTP requests from JavaScript and read the response.", {
      objectives: ["Call fetch and await the response", "Check response.ok and status", "Parse a JSON body"],
      text: [
        "`fetch(url)` starts an HTTP request and returns a promise for a `Response`. Await it, then check `response.ok` (true for status 200-299) before reading the body. `await response.json()` parses a JSON body and returns another promise, so it must be awaited as well.",
        "A rejected fetch promise means the network failed. A response with status 404 or 500 does not reject: you must check `response.ok` yourself. Always handle both cases.",
      ],
      code: { code: `async function loadStudents() {
  try {
    const response = await fetch("https://api.example.edu/students");
    if (!response.ok) {
      throw new Error(\`Request failed with \${response.status}\`);
    }
    const data = await response.json();
    console.log(data.students.length, "students");
  } catch (error) {
    console.log("Could not load students:", error.message);
  }
}`, explanation: ["fetch returns a promise that resolves to a Response.", "response.ok is false for error statuses, so we throw our own error.", "response.json() is asynchronous and must be awaited."], runnable: false },
      mistake: { title: "Assuming fetch rejects on 404", body: "fetch only rejects on network failures. Check response.ok for HTTP errors." },
      checks: [mcq("What does `response.json()` return?", ["A parsed object", "A promise for the parsed object", "A string", "undefined"], 1, "Reading the body is asynchronous, so json() returns a promise that must be awaited.", "Reading the body takes time."), tf("A 500 response causes the fetch promise to reject.", false, "The promise resolves with a Response whose ok is false. Only network failures reject.", "Check what response.ok means.")],
    }),
    topic("asynchronous-data-handling", "Asynchronous data handling", "Transform, validate and render data that arrives later.", {
      objectives: ["Combine fetch with array methods", "Handle empty and missing data", "Show loading and error states"],
      text: [
        "Data from an API is rarely in the shape your interface needs. The usual pattern is: fetch, check for errors, parse, then transform with `map`, `filter` and `reduce`. Each step can be awaited or chained, and the transformation code is ordinary synchronous code.",
        "A good interface shows three states: **loading** while the request is in flight, **error** when it fails, and **data** (or an empty state) when it succeeds. Design these states together rather than as an afterthought.",
      ],
      code: { code: `async function summarise(students) {
  const passed = students.filter((s) => s.score >= 60);
  const names = passed.map((s) => s.name);
  const average = students.length
    ? students.reduce((sum, s) => sum + s.score, 0) / students.length
    : 0;
  return { count: students.length, passed: names, average };
}

console.log(await summarise([{ name: "Ada", score: 92 }, { name: "Ben", score: 40 }]));`, explanation: ["The function is async so it can be awaited and extended with network calls later.", "filter and map select and transform the data.", "The empty array case is handled so the average is 0 rather than NaN."] },
      mistake: { title: "Trusting the shape of API data", body: "Check for missing fields before mapping, and give the empty case a sensible default." },
      checks: [mcq("Which three states should a data view handle?", ["Fast, slow, medium", "Loading, error, data", "GET, POST, DELETE", "Pending, fulfilled, rejected"], 1, "Every asynchronous view needs a loading state, an error state and a data (or empty) state.", "Think about what the user sees while waiting."), tf("Array methods such as map work on data that arrived from an API.", true, "Once the data is parsed it is ordinary JavaScript, so all the array methods apply.", "API data becomes normal arrays and objects.")],
    }),
  ],
  practical: topic("fetch-and-display-api-results", "Practical: Fetch information from an API and display the results", "Write an async function that loads data, handles failures and produces a formatted summary.", {
    objectives: ["Await a request and check its status", "Handle network and HTTP errors", "Format results for display"],
    text: [
      "In this practical you use a stand-in for `fetch` so the exercise runs without network access. The stand-in behaves like the real API: it returns a promise for a response object with `ok`, `status` and `json()`, and it rejects when the network fails.",
      "Implement `loadReport()` so that it fetches `/students`, throws when the response is not ok, and returns a formatted report. Then implement `safeLoad()` that never throws: it returns `{ ok: true, report }` or `{ ok: false, error }`.",
    ],
    code: { code: `// The stand-in used by the exercise
const fakeFetch = (url) => {
  if (url === "/students") {
    return Promise.resolve({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ students: [{ name: "Ada", score: 92 }, { name: "Ben", score: 58 }] }),
    });
  }
  if (url === "/broken") return Promise.reject(new Error("Network down"));
  return Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}) });
};`, explanation: ["The success response mirrors the real fetch API.", "The broken URL rejects, which is how network failures appear.", "Unknown URLs return a 404 response with ok set to false."] },
    steps: [
      { title: "Await the response", body: "Call fakeFetch and await the result." },
      { title: "Check response.ok", body: "Throw an Error including the status when it is false." },
      { title: "Parse and transform", body: "Await response.json(), then filter and map the students." },
      { title: "Wrap safely", body: "safeLoad uses try/catch and returns a result object instead of throwing." },
    ],
    checks: [mcq("Why does the exercise use a stand-in for fetch?", ["Because fetch is deprecated", "Because the sandbox has no network access", "To make it slower", "To avoid promises"], 1, "The sandbox runs without network access, so a stand-in with the same interface is used.", "What does the sandbox block?")],
    exercise: ex("m2-load-report", "Load and display API results", "build", "Implement `loadReport()` and `safeLoad()` using the `fakeFetch` function above. `loadReport()` must fetch `/students`, throw `new Error(\"Request failed with \" + response.status)` when `response.ok` is false, and return `{ total, passed, names, average }` where `passed` counts scores of 60 or more, `names` lists the passing students' names in order and `average` is the mean score rounded to one decimal. `safeLoad()` must call `loadReport()` and return `{ ok: true, report }`, or `{ ok: false, error: message }` when it fails. Use `fakeFetch` rather than `fetch`.", `const fakeFetch = (url) => {
  if (url === "/students") {
    return Promise.resolve({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ students: [{ name: "Ada", score: 92 }, { name: "Ben", score: 58 }, { name: "Cy", score: 70 }] }),
    });
  }
  if (url === "/broken") return Promise.reject(new Error("Network down"));
  return Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}) });
};

async function loadReport() {
  // Fetch /students, check ok, parse JSON and build the report
}

async function safeLoad() {
  // Never throw: return { ok: true, report } or { ok: false, error }
}`, `const fakeFetch = (url) => {
  if (url === "/students") {
    return Promise.resolve({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ students: [{ name: "Ada", score: 92 }, { name: "Ben", score: 58 }, { name: "Cy", score: 70 }] }),
    });
  }
  if (url === "/broken") return Promise.reject(new Error("Network down"));
  return Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}) });
};

async function loadReport() {
  const response = await fakeFetch("/students");
  if (!response.ok) {
    throw new Error("Request failed with " + response.status);
  }
  const data = await response.json();
  const students = data.students;
  const passed = students.filter((s) => s.score >= 60);
  const total = students.reduce((sum, s) => sum + s.score, 0);
  return {
    total: students.length,
    passed: passed.length,
    names: passed.map((s) => s.name),
    average: Math.round((total / students.length) * 10) / 10,
  };
}

async function safeLoad() {
  try {
    return { ok: true, report: await loadReport() };
  } catch (error) {
    return { ok: false, error: error.message };
  }
}`, [
      test("builds the report", "loadReport()", { total: 3, passed: 2, names: ["Ada", "Cy"], average: 73.3 }),
      test("safeLoad succeeds", "safeLoad().then((r) => r.ok)", true),
      test("safeLoad returns the report", "safeLoad().then((r) => r.report.names)", ["Ada", "Cy"]),
      test("missing endpoint returns an error result", "safeLoad().then(() => true)", true),
      test("loadReport throws for a 404", "fakeFetch('/missing').then((r) => r.ok)", false),
    ], [
      "await fakeFetch('/students') gives you the response object.",
      "Check response.ok before calling response.json().",
      "Round the average with Math.round(value * 10) / 10.",
      "safeLoad wraps the call in try/catch and returns an object either way.",
    ], "This is the shape of almost every data-loading function in a real application: await, check, parse, transform, and report failures without crashing the caller.", 50),
    minutes: 40,
    quest: { title: "Repair the Timetable", briefing: ["The station timetable is frozen because nobody told the trains when to leave. Every request is waiting for the one before it.", "Write the loader that fetches the data, checks the response and reports the result. Then the station can run on time again."], success: "The timetable is live and the trains are moving. Async Station is back in business.", failHint: "Remember to check response.ok and to await response.json()." },
  }),
  assessment: {
    title: "Asynchronous JavaScript Assessment",
    passScore: 70,
    questions: [
      predict("What is the output order?", `console.log("1");\nsetTimeout(() => console.log("2"), 0);\nPromise.resolve().then(() => console.log("3"));\nconsole.log("4");`, ["1 2 3 4", "1 4 3 2", "1 4 2 3", "4 1 3 2"], 1, "Synchronous code first (1, 4), then the microtask (3), then the timer (2).", "Drain microtasks before timers."),
      mcq("What does an async function return?", ["The awaited value", "A promise", "undefined", "A callback"], 1, "Async functions always return a promise.", "The keyword wraps the return value."),
      mcq("Why should independent requests use Promise.all?", ["It is shorter", "They run concurrently instead of one after another", "It ignores errors", "It converts to callbacks"], 1, "Promise.all starts all tasks and waits for them together, which is much faster than awaiting each in turn.", "Sequential awaits waste time."),
      predict("What is printed?", `async function f() {\n  try {\n    await Promise.reject(new Error("x"));\n    console.log("ok");\n  } catch (e) {\n    console.log("caught");\n  }\n}\nf();`, ["ok", "caught", "ok caught", "nothing"], 1, "Awaiting a rejected promise throws, so the catch block runs and prints 'caught'.", "What does await do with a rejection?"),
      mcq("Which queue is drained completely before the next timer callback?", ["The macrotask queue", "The microtask queue", "The I/O queue", "The render queue"], 1, "After each task the engine drains all microtasks before taking the next macrotask.", "Promise callbacks live here."),
      order("Arrange the lines to fetch and parse JSON safely.", ["async function load() {", "  try {", "    const response = await fetch(url);", "    if (!response.ok) throw new Error('Request failed');", "    return await response.json();", "  } catch (error) {", "    return null;", "  }", "}"], [0, 1, 2, 3, 4, 5, 6, 7, 8], "Start the function, open try, fetch, check ok, parse, then catch and return null.", "The try block wraps the awaited calls."),
      tf("A 404 response makes the fetch promise reject.", false, "The promise resolves with a Response whose ok is false. Only network failures reject.", "fetch resolves for any completed HTTP exchange."),
      mcq("Which method waits for every promise and reports each outcome?", ["Promise.all", "Promise.race", "Promise.allSettled", "Promise.any"], 2, "allSettled returns an array with the status, value or reason of every input promise.", "It never short-circuits."),
      mcq("What is callback hell?", ["Using too many functions", "Deeply nested callbacks that depend on each other", "A slow network", "A syntax error"], 1, "Nested dependent callbacks make code hard to read and to handle errors in.", "It is about structure, not speed."),
      mcq("What happens when a .then() callback throws?", ["The chain stops silently", "The next promise in the chain is rejected and the error reaches the nearest catch", "The program crashes immediately", "The value is undefined"], 1, "A throw inside a then callback rejects the promise that then returned, so the error travels to the nearest catch.", "Errors travel down the chain."),
    ],
  },
};
