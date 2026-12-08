import { ex, mcq, order, predict, test, tf, topic, type ModuleSpec } from "./author.ts";

export const module13: ModuleSpec = {
  slug: "testing-and-debugging",
  title: "Testing and Debugging",
  description:
    "Find and prevent bugs: testing fundamentals, debugging Node.js, console logging, the debugger, unit, integration, API and end-to-end testing, the Node.js test runner, Jest and Vitest, Supertest, authentication, database and error testing, and Postman.",
  order: 13,
  region: {
    slug: "testing-arena",
    name: "Testing Arena",
    tagline: "Every claim must be demonstrated.",
    theme: { ground: "#8a5a4a", groundAlt: "#7a4e40", path: "#f0dccf", accent: "#ffd166", water: "#2f6f8f", prop: "flags" },
    mentor: { name: "Referee Assert", role: "Arena Referee", color: "#c0392b" },
    world: { x: 0.7, y: 0.16 },
  },
  topics: [
    topic("software-testing-fundamentals", "Software testing fundamentals", "Why we test, what to test and what a good test looks like.", {
      objectives: ["Explain why tests exist", "Describe the test levels", "Write a clear test"],
      text: [
        "**Testing** checks that software does what it is supposed to do, now and after changes. Tests catch regressions (things that used to work), document expected behaviour, and give you the confidence to refactor. They are cheapest when written close to the code they cover.",
        "The main levels are **unit** (one function or module in isolation), **integration** (several parts working together, often with a real database), **API** (endpoints over HTTP) and **end-to-end** (the whole application through the interface). A good test is small, independent, deterministic, clearly named and fails for one reason.",
      ],
      diagram: { kind: "layers", title: "The test pyramid", nodes: [{ label: "End-to-end", note: "few, slow, broad", tone: "warn" }, { label: "API / integration", note: "some" }, { label: "Unit", note: "many, fast, focused", tone: "good" }] },
      code: { code: `// A test is a function with a clear name and one assertion focus
function add(a, b) { return a + b; }

function testAdd() {
  if (add(2, 3) !== 5) throw new Error("add(2, 3) should be 5");
  if (add(-1, 1) !== 0) throw new Error("add(-1, 1) should be 0");
}
testAdd();
console.log("add tests passed");`, explanation: ["Each check has a message that explains the expectation.", "The tests are independent and deterministic.", "A failing check throws with a clear reason."] },
      mistake: { title: "Testing implementation details", body: "Tests that assert on private internals break on every refactor. Test behaviour through the public interface." },
      checks: [mcq("What is a regression?", ["A new feature", "Something that used to work and now does not", "A slow test", "A deployment"], 1, "A regression is a previously working behaviour that has broken.", "It used to work."), mcq("Which test level is fastest and most numerous?", ["End-to-end", "Unit", "Manual", "Load"], 1, "Unit tests are fast, focused and numerous, forming the base of the pyramid.", "Unit tests.")],
    }),
    topic("manual-testing", "Manual testing", "Exploratory testing that complements automation.", {
      objectives: ["Plan a manual test pass", "Use a checklist", "Record reproducible bug reports"],
      text: [
        "**Manual testing** means a person exercises the application: following a checklist for a release, exploring new features and trying to break things. It is slower than automation but finds problems that scripts do not consider, especially usability and edge cases.",
        "A good bug report contains the environment, the exact steps, the expected result, the actual result and any evidence (screenshots, logs, request ids). A reproducible report is worth ten vague ones.",
      ],
      code: { code: `// A checklist for a release
const checklist = [
  "Sign up, sign in, sign out",
  "Create, edit and delete a student",
  "Try invalid input on every form",
  "Open the app on a phone and a desktop browser",
  "Check the main flows as a student and as an admin",
];
console.log(checklist.map((item, i) => \`\${i + 1}. \${item}\`).join("\\n"));`, explanation: ["A checklist ensures the main flows are covered.", "Roles and devices are included.", "The list is short enough to run on every release."] },
      mistake: { title: "Only testing the happy path", body: "Try empty inputs, very long inputs, wrong roles, missing records and rapid repeated clicks." },
      checks: [mcq("What makes a bug report useful?", ["A long description", "Environment, exact steps, expected and actual results", "A screenshot only", "The developer's name"], 1, "Reproducible steps and expected versus actual results let someone fix it quickly.", "Reproducible."), tf("Manual testing is obsolete once you have automated tests.", false, "Exploratory manual testing finds issues automation does not consider.", "Complementary.")],
    }),
    topic("debugging-nodejs", "Debugging Node.js", "A repeatable process for finding the cause of a bug.", {
      objectives: ["Follow a debugging process", "Reproduce and isolate", "Form and test hypotheses"],
      text: [
        "Debugging is a process: **reproduce** the problem reliably, **read the error** and stack trace carefully, **isolate** the failing part (smallest input, one function), form a **hypothesis**, **test** it with a change or a log, and then fix and verify. Avoid changing several things at once, because you will not know which change mattered.",
        "Most bugs are found by reading the error message, checking assumptions with a quick log, and comparing what the data actually is with what you expected. Keep a note of what you ruled out.",
      ],
      diagram: { kind: "cycle", title: "The debugging loop", nodes: [{ label: "Reproduce", tone: "accent" }, { label: "Read the error" }, { label: "Isolate" }, { label: "Hypothesise" }, { label: "Test", tone: "good" }, { label: "Fix and verify", tone: "good" }] },
      code: { code: `// Isolate by testing the smallest input
function average(numbers) {
  return numbers.reduce((sum, n) => sum + n, 0) / numbers.length;
}

console.log(average([80, 90]));        // works
console.log(average([]));              // NaN: the bug
console.log(average(["80", "90"]));    // string concatenation bug`, explanation: ["The happy path works, so the bug is in the edge cases.", "An empty array gives NaN because of division by zero.", "Strings are concatenated instead of added, which is a type bug."] },
      mistake: { title: "Changing code randomly until it works", body: "You may fix the symptom and not the cause. Form a hypothesis and test it." },
      checks: [mcq("What is the first step in debugging?", ["Rewrite the function", "Reproduce the problem reliably", "Add more features", "Deploy"], 1, "Without a reliable reproduction you cannot tell whether a change fixed anything.", "Reproduce first."), mcq("Why change one thing at a time?", ["It is faster", "So you know which change had which effect", "To avoid logs", "To satisfy the linter"], 1, "One change at a time keeps cause and effect clear.", "Isolate variables.")],
    }),
    topic("console-logging", "Console logging", "The quickest debugging tool, used well.", {
      objectives: ["Log values and types", "Use console.table and console.dir", "Avoid leaving debug logs behind"],
      text: [
        "`console.log` is the fastest way to see what your code is doing. Log the value **and** what it is: `console.log('user:', user)`, or `console.log(typeof value, value)`. For arrays of objects use `console.table(rows)`; for deeply nested objects use `console.dir(obj, { depth: null })`. Add a marker such as a function name so you can tell which log is which.",
        "Remove debug logs before committing, or use a logger with a debug level that is off in production. Never log secrets or personal data.",
      ],
      code: { code: `const students = [{ name: "Ada", score: 92 }, { name: "Ben", score: 58 }];
console.log("students:", students.length, typeof students);
console.table(students);
console.log("average:", students.reduce((s, x) => s + x.score, 0) / students.length);`, explanation: ["Logging the count and type catches the common mistakes.", "console.table prints objects in a readable grid.", "A labelled log is easy to find in a busy output."] },
      mistake: { title: "Logging 'here' instead of values", body: "A log that says 'here' tells you nothing about the state. Log the values you are unsure about." },
      checks: [mcq("Which console method prints an array of objects as a table?", ["console.log", "console.table", "console.dir", "console.trace"], 1, "console.table renders tabular data clearly.", "Table."), tf("Debug logs should be removed or disabled before release.", true, "Leftover logs clutter output and can leak data; use a logger level instead.", "Clean up.")],
    }),
    topic("nodejs-debugger", "Node.js debugger", "Step through code and inspect variables with the built-in debugger.", {
      objectives: ["Start the debugger", "Set breakpoints", "Inspect variables and the call stack"],
      text: [
        "Node.js has a built-in debugger: run `node --inspect src/index.js` and open `chrome://inspect` in Chrome, or use your editor's debugger (VS Code attaches to the same protocol). Add `debugger;` statements, or set breakpoints in the editor, to pause execution at a line.",
        "While paused you can inspect variables, evaluate expressions, step over and into functions, and see the call stack. This is far more efficient than adding logs for anything beyond a quick check. In tests, run the test runner with `--inspect` to debug a failing test.",
      ],
      code: { code: `function average(numbers) {
  const total = numbers.reduce((sum, n) => sum + n, 0);
  debugger; // execution pauses here when a debugger is attached
  return total / numbers.length;
}
console.log(average([80, 90, 100]));`, explanation: ["The debugger statement is a breakpoint in code.", "When paused, inspect total and numbers.", "Without an attached debugger the statement is ignored."] },
      mistake: { title: "Debugging by guessing", body: "Pause at the point where the data is wrong and look at it. A debugger shows the real values immediately." },
      checks: [mcq("Which flag starts Node.js with the inspector?", ["--debug", "--inspect", "--trace", "--watch"], 1, "node --inspect starts the inspector for Chrome DevTools or an editor.", "--inspect."), mcq("What does a debugger statement do?", ["Throws an error", "Pauses execution when a debugger is attached", "Logs a value", "Skips the line"], 1, "It acts as a breakpoint when a debugger is connected.", "Breakpoint.")],
    }),
    topic("unit-testing", "Unit testing", "Test one function or module in isolation.", {
      objectives: ["Write unit tests", "Use assertions", "Test edge cases"],
      text: [
        "A **unit test** exercises one small unit (a function, class or module) with known inputs and checks the output. Dependencies are replaced with fakes or mocks so the test is fast and deterministic. Unit tests are the bulk of a test suite because they are quick to write and to run.",
        "Test the behaviour, including edge cases: empty inputs, boundaries, invalid values and error paths. Use descriptive names (`returns 0 for an empty array`) and one logical assertion per test.",
      ],
      code: { code: `function grade(score) {
  if (score >= 90) return "A";
  if (score >= 75) return "B";
  if (score >= 60) return "C";
  return "F";
}

const cases = [[95, "A"], [90, "A"], [75, "B"], [60, "C"], [59, "F"], [0, "F"]];
for (const [score, expected] of cases) {
  if (grade(score) !== expected) throw new Error(\`grade(\${score}) should be \${expected}\`);
}
console.log(cases.length, "cases passed");`, explanation: ["Boundary values (90, 75, 60, 59) catch off-by-one errors.", "A table of cases keeps the test short.", "Each case has a clear failure message."] },
      mistake: { title: "Testing only the happy path", body: "Most bugs live at the boundaries: empty input, zero, maximum values and invalid types." },
      checks: [mcq("What should a unit test replace?", ["The function under test", "Its dependencies, with fakes or mocks", "The assertions", "The test runner"], 1, "Dependencies are replaced so the unit is tested in isolation.", "Isolate the unit."), mcq("Why test boundary values?", ["For coverage numbers", "Because off-by-one errors hide at the edges of ranges", "To slow the suite", "To test the database"], 1, "Boundaries (exactly 90, 59) are where range logic usually breaks.", "Edges break.")],
    }),
    topic("integration-testing", "Integration testing", "Test several parts working together.", {
      objectives: ["Explain what integration tests cover", "Use real dependencies where it matters", "Manage test data"],
      text: [
        "An **integration test** checks that parts work together: a service with a real database, a controller with its router, a module with the file system. Unit tests can pass while integration fails, for example when a query returns a different column type than the code expects.",
        "Use real dependencies where the integration is the thing you want to verify (a real test database, a real file system in a temp folder), and keep external services (email, payments) faked. Each test must leave the data clean: use transactions that roll back, or reset the database before each test.",
      ],
      code: { code: `// An integration test with a real database, using a rollback
async function testCreateStudent(db) {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query(
      "INSERT INTO students (name, email) VALUES ($1, $2) RETURNING id",
      ["Test Student", "test@example.edu"]
    );
    if (!rows[0].id) throw new Error("expected an id");
    console.log("integration test passed");
  } finally {
    await client.query("ROLLBACK");
    await client.release();
  }
}
console.log(typeof testCreateStudent);`, explanation: ["The test runs against the real database.", "A transaction lets the test write and then undo the change.", "The client is always released."] },
      mistake: { title: "Sharing state between tests", body: "A test that leaves rows behind makes later tests fail randomly. Reset or roll back." },
      checks: [mcq("What does an integration test verify?", ["One function in isolation", "That several parts work together", "The user interface only", "The deployment"], 1, "Integration tests exercise the boundaries between components.", "Parts together."), mcq("How do you keep database tests independent?", ["Share one database", "Roll back a transaction or reset the data for each test", "Run tests in parallel on one table", "Skip cleanup"], 1, "Each test must leave the database clean.", "Clean state per test.")],
    }),
    topic("api-testing", "API testing", "Test endpoints through HTTP requests and responses.", {
      objectives: ["Test status codes and bodies", "Cover error cases", "Verify headers"],
      text: [
        "**API tests** send requests to your endpoints and assert on the response: status code, headers, body shape and side effects. They cover the contract the frontend depends on. A thorough API suite tests success paths, validation errors, authentication, authorisation and missing resources.",
        "Run them against the app object rather than a deployed server where possible, so tests are fast and do not need a port. Check that error bodies follow the same shape as success bodies, and assert on headers such as `content-type` and `cache-control` where they matter.",
      ],
      code: { code: `// What an API test asserts
const expectations = [
  "status is 200 and content-type is application/json",
  "body.data is an array and every item has id, name and score",
  "invalid input returns 400 with error.code VALIDATION_ERROR",
  "unknown id returns 404",
  "unauthenticated request returns 401",
];
console.log(expectations.join("\\n"));`, explanation: ["Each assertion checks part of the contract.", "Error shapes are part of the contract too.", "Authentication and authorisation are tested explicitly."] },
      mistake: { title: "Testing only 200 responses", body: "The error paths are where most production bugs live. Test 400, 401, 403, 404 and 409." },
      checks: [mcq("What should API tests assert?", ["Only the status code", "Status, headers, body shape and side effects", "Only the response time", "Only the HTML"], 1, "The contract includes status, headers, body and effects.", "The whole contract."), mcq("Why test 401 and 403?", ["For coverage", "Because access control bugs are common and serious", "To slow the suite", "To test the database"], 1, "Authentication and authorisation failures are security-critical.", "Access control.")],
    }),
    topic("end-to-end-testing", "End-to-end testing", "Test the whole application through the user interface.", {
      objectives: ["Describe E2E testing", "Use a browser automation tool", "Keep E2E tests few and stable"],
      text: [
        "**End-to-end (E2E) tests** drive a real browser through real user flows: sign in, create a student, see it in the list, delete it. They give the highest confidence that the product works, but they are slow, fragile and expensive to maintain, so keep them few and focused on critical journeys.",
        "Tools include Playwright, Cypress and Selenium. Prefer accessible selectors (roles and labels) over CSS classes or text that changes, wait for conditions rather than fixed delays, and run E2E tests against a seeded test environment.",
      ],
      code: { code: `// What a stable E2E test looks like
const steps = [
  "goto('/login')",
  "fill the email field by its label",
  "fill the password field by its label",
  "click the button with role 'button' and name 'Sign in'",
  "expect the heading 'Students' to be visible",
  "click 'Add student', fill the form and submit",
  "expect the new student to appear in the list",
];
console.log(steps.join("\\n"));`, explanation: ["Selectors use roles and labels, which are stable.", "The test waits for visible conditions.", "The flow covers a critical journey end to end."] },
      mistake: { title: "Using fixed sleeps in E2E tests", body: "Sleeps are slow when they are long and flaky when they are short. Wait for a condition instead." },
      checks: [mcq("Why keep E2E tests few?", ["Browsers are expensive", "They are slow and fragile, so they should cover critical journeys only", "They cannot test forms", "They do not work with React"], 1, "E2E tests are expensive; reserve them for the most important flows.", "Expensive and fragile."), mcq("Which selectors are most stable?", ["CSS classes", "Roles and accessible labels", "XPath by position", "Inline styles"], 1, "Roles and labels change less often than styling classes.", "Accessible selectors.")],
    }),
    topic("nodejs-test-runner", "Node.js test runner", "Write and run tests with the built-in runner.", {
      objectives: ["Use node:test and node:assert", "Run tests from the command line", "Use hooks and subtests"],
      text: [
        "Node.js ships with a test runner: `node --test` discovers files matching `*.test.js` and runs them. Tests are written with `test()` (or `describe`/`it`) from `node:test` and assertions with `node:assert/strict`, which compares values strictly.",
        "It supports asynchronous tests, `before`/`after`/`beforeEach`/`afterEach` hooks, subtests and a TAP or spec reporter. No dependency is needed, which makes it a good default for small projects; larger projects often choose Vitest or Jest for features such as mocking and coverage.",
      ],
      code: { code: `const test = require("node:test");
const assert = require("node:assert/strict");

test("adds numbers", () => {
  assert.equal(2 + 3, 5);
});

test("handles async", async () => {
  const value = await Promise.resolve(7);
  assert.equal(value, 7);
});`, explanation: ["node:test provides test and hooks.", "assert/strict uses strict equality by default.", "Async tests are awaited automatically."] },
      mistake: { title: "Using loose equality in assertions", body: "assert.equal with loose comparison lets type bugs pass. Use assert/strict." },
      checks: [mcq("Which command runs the built-in test runner?", ["node test", "node --test", "npm test --run", "node --spec"], 1, "node --test discovers and runs test files.", "--test."), mcq("Why prefer assert/strict?", ["It is faster", "It compares strictly, so type differences are not hidden", "It prints colours", "It mocks modules"], 1, "Strict assertions catch type mismatches that loose equality hides.", "Strict comparison.")],
    }),
    topic("jest-or-vitest", "Jest or Vitest", "Popular test frameworks and when to choose them.", {
      objectives: ["Compare Jest and Vitest", "Use matchers and mocks", "Know the trade-offs"],
      text: [
        "**Jest** is the long-established JavaScript test framework with a rich ecosystem; **Vitest** is newer, built on Vite, fast and compatible with Jest's API (`expect`, `describe`, `it`, `vi.mock`). For a Vite or modern TypeScript project, Vitest is usually the natural choice; for existing Jest projects, keep Jest.",
        "Both provide matchers (`expect(value).toBe(5)`), setup files, coverage (`--coverage`) and mocking. Mock only what you need: over-mocking makes tests pass while the real integration is broken.",
      ],
      code: { code: `// The same test in both frameworks
import { describe, it, expect } from "vitest"; // or from "@jest/globals"

describe("grade", () => {
  it("returns A for 90 and above", () => {
    expect(grade(90)).toBe("A");
  });
  it("returns F below 60", () => {
    expect(grade(59)).toBe("F");
  });
});`, explanation: ["describe groups related tests.", "it names one behaviour.", "expect(...).toBe(...) is a strict comparison."] },
      mistake: { title: "Mocking everything", body: "Tests that mock every dependency verify your mocks, not your code. Mock external services, not your own logic." },
      checks: [mcq("What does expect(value).toBe(5) do?", ["Logs the value", "Asserts strict equality with 5", "Mocks a module", "Measures time"], 1, "toBe performs a strict equality check.", "Strict equality."), mcq("Why avoid mocking everything?", ["It is slower", "Tests then verify the mocks rather than real behaviour", "Mocks are deprecated", "Coverage drops"], 1, "Over-mocking hides integration bugs.", "Mocks hide reality.")],
    }),
    topic("supertest", "Supertest", "Test Express apps through HTTP without opening a port.", {
      objectives: ["Use supertest with an Express app", "Send bodies and headers", "Assert on responses"],
      text: [
        "**Supertest** makes HTTP assertions against an Express app object: `const response = await request(app).get('/api/students').expect(200)`. It starts an ephemeral server for the test, so no port management is needed and tests can run in parallel.",
        "Send JSON with `.send({...})`, set headers with `.set('Authorization', 'Bearer ...')` and assert with `.expect(status)` or on `response.body`. Combine it with a test database and a seeded user to test authentication and authorisation.",
      ],
      code: { code: `const request = require("supertest");
const app = require("../src/app");

async function run() {
  const list = await request(app).get("/api/students").expect(200);
  console.log(Array.isArray(list.body.data));

  const created = await request(app)
    .post("/api/students")
    .send({ name: "Ada", score: 92 })
    .expect(201);
  console.log(created.body.data.name);
}
console.log(typeof run);`, explanation: ["request(app) targets the app without a fixed port.", "expect(200) asserts the status.", "send sends a JSON body with the right content type."], runnable: false },
      mistake: { title: "Testing against a deployed server", body: "Tests that depend on a running server are slow and flaky. Use the app object with Supertest." },
      checks: [mcq("What does Supertest test?", ["Database queries", "HTTP endpoints of an Express app", "CSS", "Deployment"], 1, "Supertest sends HTTP requests to an Express app and asserts responses.", "HTTP endpoints."), mcq("Why not test against a real port?", ["Ports are limited", "An ephemeral server per test is faster and avoids conflicts", "Express cannot listen", "For coverage"], 1, "Supertest manages an ephemeral server, so tests do not conflict on ports.", "No port conflicts.")],
    }),
    topic("authentication-testing", "Authentication testing", "Test that protected routes really are protected.", {
      objectives: ["Test unauthenticated access", "Test roles and ownership", "Test token expiry"],
      text: [
        "Authentication tests answer three questions: does an anonymous request get 401, does a logged-in user without permission get 403, and does an authorised user succeed? Test each protected endpoint in all three states, and test expired or tampered tokens.",
        "In tests, create users with known roles, sign in through the real login endpoint (or mint a session directly), and assert on status and body. Add tests for logout invalidating the session and for password reset tokens being single-use.",
      ],
      code: { code: `// The matrix every protected endpoint should be tested against
const matrix = [
  { who: "anonymous", expect: 401 },
  { who: "student", expect: 403 },
  { who: "admin", expect: 200 },
];
console.log(matrix.map((row) => \`\${row.who} -> \${row.expect}\`).join("\\n"));`, explanation: ["Anonymous requests must be rejected.", "A user without the role must be forbidden.", "An authorised user succeeds."] },
      mistake: { title: "Testing only the authorised case", body: "A route that returns 200 for everyone passes that test. Test the anonymous and wrong-role cases too." },
      checks: [mcq("What should an anonymous request to a protected route return?", ["200", "401", "403", "404"], 1, "Missing authentication is 401.", "Not signed in."), mcq("What should a logged-in user without the role return?", ["401", "403", "200", "500"], 1, "Authenticated but not allowed is 403.", "Forbidden.")],
    }),
    topic("database-testing", "Database testing", "Test queries and data access against a real database.", {
      objectives: ["Use a test database", "Seed and clean data per test", "Test constraints and migrations"],
      text: [
        "Database tests run against a real test database (a separate database or schema), because the behaviour you care about is the database's: constraints, types, joins and transactions. Use migrations to create the schema so the test database matches production.",
        "Seed the data each test needs, and clean up afterwards with a transaction rollback or a truncate between tests. Test that constraints reject invalid data and that migrations apply from an empty database to the latest version.",
      ],
      code: { code: `// A database test that verifies a constraint
async function constraintTest(db) {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    await client.query("INSERT INTO students (name, email) VALUES ($1, $2)", ["A", "a@x.io"]);
    let rejected = false;
    try {
      await client.query("INSERT INTO students (name, email) VALUES ($1, $2)", ["B", "a@x.io"]);
    } catch (error) {
      rejected = error.code === "23505"; // unique violation
    }
    if (!rejected) throw new Error("duplicate email should be rejected");
  } finally {
    await client.query("ROLLBACK");
    await client.release();
  }
}
console.log(typeof constraintTest);`, explanation: ["The test inserts a row and then tries a duplicate.", "The unique constraint should reject it with code 23505.", "The transaction is rolled back so the database stays clean."] },
      mistake: { title: "Running database tests against the development database", body: "A test can wipe real data. Use a separate test database or schema." },
      checks: [mcq("Why use a real database in these tests?", ["Because mocks are slow", "Because constraints, types and joins are the behaviour under test", "To use more memory", "For coverage"], 1, "The database's own behaviour is what needs verifying.", "Test the real thing."), mcq("Which PostgreSQL error code means a unique violation?", ["23503", "23505", "42P01", "22001"], 1, "23505 is unique_violation; 23503 is foreign_key_violation.", "23505.")],
    }),
    topic("error-testing", "Error testing", "Test that failures happen correctly.", {
      objectives: ["Test thrown errors", "Test error responses", "Test edge cases and timeouts"],
      text: [
        "Error tests assert that the right thing fails in the right way: a function throws a specific error type with a helpful message, an endpoint returns 400 with a validation error, a missing record returns 404, and an unexpected failure returns 500 without leaking details.",
        "Also test boundaries and limits: maximum sizes, timeouts, rate limits and concurrent requests. A test that only checks 'it does not crash' is weak; assert on the error type, status and message.",
      ],
      code: { code: `function parseScore(value) {
  const score = Number(value);
  if (Number.isNaN(score)) throw new TypeError("Score must be a number");
  if (score < 0 || score > 100) throw new RangeError("Score must be between 0 and 100");
  return score;
}

const cases = [["85", 85], ["abc", TypeError], ["200", RangeError]];
for (const [input, expected] of cases) {
  try {
    const result = parseScore(input);
    if (result !== expected) throw new Error("unexpected result");
  } catch (error) {
    if (!(error instanceof expected)) throw new Error(\`wrong error for \${input}: \${error.name}\`);
  }
}
console.log("error cases passed");`, explanation: ["Each invalid input must throw the expected error type.", "instanceof checks the type.", "The message should be helpful; that can be asserted too."] },
      mistake: { title: "Writing try/catch without assertions", body: "A test that catches every error passes even when the wrong error is thrown. Assert on the type and message." },
      checks: [mcq("What should an error test assert?", ["That an error occurred", "The error type, message or status code", "The stack trace", "Nothing"], 1, "Assert the specific error so a wrong failure is caught.", "Type and message."), mcq("What should a 500 response hide from the client?", ["The status code", "Internal details such as stack traces", "The request id", "The content type"], 1, "Internal details are logged, not returned.", "Hide internals.")],
    }),
    topic("postman", "Postman", "Explore and document an API by hand.", {
      objectives: ["Create requests and collections", "Use environments and variables", "Write basic tests"],
      text: [
        "**Postman** (and alternatives such as Insomnia, Bruno and Hoppscotch) is a GUI for making HTTP requests. Create a collection per API, organise requests by resource, and store environments (base URL, tokens) as variables so you can switch between local, staging and production.",
        "Use it to explore an API while developing, to share examples with a team, and to write lightweight tests in JavaScript (`pm.test`). Automated suites usually move to code (Supertest, Vitest) so they run in CI, but a collection remains valuable as living documentation.",
      ],
      code: { code: `// A Postman test script (runs after the response)
pm.test("status is 200", function () {
  pm.response.to.have.status(200);
});

pm.test("returns an array of students", function () {
  const body = pm.response.json();
  pm.expect(body.data).to.be.an("array");
});`, explanation: ["pm.test names a check.", "to.have.status asserts the status code.", "pm.expect asserts on the body."] },
      mistake: { title: "Keeping the only test suite in Postman", body: "GUI tests do not run in CI. Move the important checks into your codebase and keep Postman for exploration." },
      checks: [mcq("What are Postman collections useful for?", ["Running the server", "Exploring an API and sharing request examples", "Database migrations", "CSS"], 1, "Collections organise requests and document an API.", "Exploration and documentation."), mcq("Why move important tests into code?", ["Postman is slow", "So they run in CI on every change", "To avoid HTTP", "For coverage"], 1, "Tests in the codebase run automatically in CI.", "Automation.")],
    }),
  ],
  practical: topic("write-automated-tests", "Practical: Write automated tests for the application", "Write tests that distinguish a correct implementation from a buggy one.", {
    objectives: ["Write assertions for expected behaviour", "Cover boundaries and error cases", "Verify that tests fail on broken code"],
    text: [
      "In this practical you write the tests rather than the implementation. You are given a `grade(score)` function that should return A, B, C or F, and you must write a `check(gradeFn)` function that returns true when an implementation is correct and false when it is buggy.",
      "The exercise tests run your checker against a correct implementation (it must return true) and against three broken implementations (it must return false). A checker that only tests one case will not catch all the bugs.",
    ],
    code: { code: `// The correct behaviour
grade(95) // "A"
grade(75) // "B"
grade(60) // "C"
grade(59) // "F"`, explanation: ["90 and above is A, 75 to 89 is B, 60 to 74 is C, below 60 is F.", "Boundaries matter: 90, 75 and 60 are the lowest values of their bands.", "59 is the highest F."] },
    steps: [
      { title: "List the cases", body: "Include each band and every boundary." },
      { title: "Compare", body: "Return false as soon as any case is wrong." },
      { title: "Be strict", body: "Compare with === so wrong types are caught." },
    ],
    checks: [mcq("What makes a test suite valuable?", ["It passes", "It fails when the code is wrong", "It is long", "It uses mocks"], 1, "A test that never fails proves nothing; it must detect broken behaviour.", "It must be able to fail.")],
    exercise: ex("m13-write-tests", "Write tests for the grade function", "build", "Implement `check(gradeFn)` so that it returns true only when the given implementation returns the correct grade for every score: A for 90 and above, B for 75 to 89, C for 60 to 74 and F for below 60. Your checker must test enough cases to catch boundary mistakes, so it must return false for each of these broken implementations: one that uses `>` instead of `>=` at 90, one that returns 'C' for scores below 60, and one that swaps B and C. Use strict equality when comparing.", `function check(gradeFn) {
  // Test enough cases to catch boundary and ordering bugs
  // Return true only when every case is correct
}

// The correct implementation, for reference
function correct(score) {
  if (score >= 90) return "A";
  if (score >= 75) return "B";
  if (score >= 60) return "C";
  return "F";
}

console.log(check(correct));`, `function check(gradeFn) {
  const cases = [
    [100, "A"], [95, "A"], [90, "A"], [89, "B"], [80, "B"], [75, "B"],
    [74, "C"], [65, "C"], [60, "C"], [59, "F"], [40, "F"], [0, "F"],
  ];
  for (const [score, expected] of cases) {
    let actual;
    try {
      actual = gradeFn(score);
    } catch {
      return false;
    }
    if (actual !== expected) return false;
  }
  return true;
}

// The correct implementation, for reference
function correct(score) {
  if (score >= 90) return "A";
  if (score >= 75) return "B";
  if (score >= 60) return "C";
  return "F";
}

console.log(check(correct));`, [
      test("accepts the correct implementation", "check((score) => (score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : 'F'))", true),
      test("rejects > instead of >= at 90", "check((score) => (score > 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : 'F'))", false),
      test("rejects a missing F", "check((score) => (score >= 90 ? 'A' : score >= 75 ? 'B' : 'C'))", false),
      test("rejects swapped B and C", "check((score) => (score >= 90 ? 'A' : score >= 75 ? 'C' : score >= 60 ? 'B' : 'F'))", false),
      test("rejects an implementation that throws", "check(() => { throw new Error('boom'); })", false),
      test("rejects an implementation returning numbers", "check((score) => (score >= 90 ? 1 : score >= 75 ? 2 : score >= 60 ? 3 : 4))", false),
      test("rejects a constant implementation", "check(() => 'A')", false),
      test("accepts a loop-based correct implementation", "check((score) => { const bands = [[90, 'A'], [75, 'B'], [60, 'C']]; for (const [min, letter] of bands) if (score >= min) return letter; return 'F'; })", true),
    ], [
      "Include 90, 89, 75, 74, 60 and 59 in your cases.",
      "Return false immediately when any case fails.",
      "Wrap the call in try/catch so a throwing implementation returns false.",
      "Use === so a number 1 is not accepted as the letter A.",
    ], "Writing tests that can fail is the real skill. A checker that accepts the correct implementation and rejects every kind of broken one is exactly what a good test suite does.", 70),
    minutes: 45,
    quest: { title: "The Unproven Machines", briefing: ["The arena's machines are claimed to be perfect, but nothing has ever been checked. Last week three of them failed in front of the whole school.", "Write the tests that prove a machine works and expose the broken ones. The referee will run your checks against every machine."], success: "The good machines pass and the broken ones are caught. The arena has a champion.", failHint: "Test the boundaries: 90, 89, 75, 74, 60 and 59." },
  }),
  assessment: {
    title: "Testing and Debugging Assessment",
    passScore: 70,
    questions: [
      mcq("What is the first step in debugging?", ["Rewrite the code", "Reproduce the problem reliably", "Add features", "Deploy"], 1, "Without a reliable reproduction you cannot verify a fix.", "Reproduce."),
      mcq("Which test level is fastest and most numerous?", ["End-to-end", "Unit", "Manual", "Load"], 1, "Unit tests are fast, focused and numerous.", "Unit."),
      mcq("What does an integration test verify?", ["One function", "That several parts work together", "Only the UI", "Deployment"], 1, "Integration tests exercise boundaries between components.", "Parts together."),
      mcq("Which command runs the Node.js test runner?", ["node test", "node --test", "npm run tests", "node --spec"], 1, "node --test discovers and runs test files.", "--test."),
      mcq("What should an anonymous request to a protected route return?", ["200", "401", "403", "404"], 1, "Missing authentication is 401.", "Not signed in."),
      mcq("Why use Supertest with the app object?", ["For speed only", "It tests HTTP without managing a port", "It mocks the database", "It generates migrations"], 1, "Supertest starts an ephemeral server per test.", "No port management."),
      mcq("What should an error test assert?", ["That something threw", "The error type, message or status", "The stack trace", "Nothing"], 1, "Specific assertions catch the wrong error being thrown.", "Type and message."),
      mcq("Which PostgreSQL code means a unique violation?", ["23503", "23505", "42P01", "22001"], 1, "23505 is unique_violation.", "23505."),
      mcq("Why avoid mocking everything?", ["Mocks are slow", "Tests then verify the mocks instead of real behaviour", "Coverage drops", "Mocks are deprecated"], 1, "Over-mocking hides integration bugs.", "Mocks hide reality."),
      tf("A test that never fails is a good test.", false, "A test must be able to fail when the code is wrong, otherwise it proves nothing.", "It must detect bugs."),
      order("Arrange the debugging loop.", ["Reproduce", "Read the error", "Isolate", "Hypothesise and test", "Fix and verify"], [0, 1, 2, 3, 4], "Reproduce, read, isolate, hypothesise and test, then fix and verify.", "Start by reproducing."),
      mcq("Which selectors are most stable in E2E tests?", ["CSS classes", "Roles and accessible labels", "XPath by position", "Inline styles"], 1, "Roles and labels change less often than classes.", "Accessible selectors."),
    ],
  },
};
