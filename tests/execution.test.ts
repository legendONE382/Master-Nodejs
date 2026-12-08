import assert from "node:assert/strict";
import test from "node:test";
import { localProvider } from "../src/lib/execution/local.ts";
import { runSqlInSandbox } from "../src/lib/execution/sql.ts";

test("provider reports its isolation capabilities", async () => {
  const status = await localProvider.status();
  assert.equal(status.available, true, status.detail);
  assert.equal(status.isolation.secrets, "stripped");
  assert.equal(status.isolation.filesystem, "run-directory-only");
});

test("captures console output and evaluates tests", async () => {
  const result = await localProvider.run({
    code: `function add(a, b) { return a + b; }\nconsole.log('sum', add(2, 3));`,
    tests: [
      { name: "adds numbers", code: "add(2, 3)", expected: 5 },
      { name: "returns array", code: "[1,2].map(n => add(n, 1))", expected: [2, 3] },
      { name: "prints", stdoutIncludes: "sum 5" },
      { name: "fails on purpose", code: "add(1, 1) === 3", message: "add(1,1) should be 2" },
    ],
  });
  assert.equal(result.ok, true, result.error);
  assert.equal(result.stdout, "sum 5");
  assert.equal(result.tests[0].passed, true);
  assert.equal(result.tests[1].passed, true);
  assert.equal(result.tests[2].passed, true);
  assert.equal(result.tests[3].passed, false);
  assert.equal(result.tests[3].message, "add(1,1) should be 2");
});

test("supports async code and awaited tests", async () => {
  const result = await localProvider.run({
    code: `const wait = (ms) => new Promise(r => setTimeout(r, ms));\nasync function load() { await wait(10); return { ok: true }; }`,
    tests: [{ name: "resolves", code: "load()", expected: { ok: true } }],
  });
  assert.equal(result.ok, true, result.error);
  assert.equal(result.tests[0].passed, true);
});

test("reports syntax errors clearly", async () => {
  const result = await localProvider.run({ code: "const x = ;" });
  assert.equal(result.ok, false);
  assert.match(result.error ?? "", /SyntaxError/);
});

test("reports runtime errors with a stack", async () => {
  const result = await localProvider.run({ code: "function boom() { throw new TypeError('bad input'); }\nboom();" });
  assert.equal(result.ok, false);
  assert.match(result.error ?? "", /TypeError: bad input/);
});

test("stops infinite loops at the time limit", async () => {
  const started = Date.now();
  const result = await localProvider.run({ code: "while (true) {}", timeoutMs: 1000 });
  assert.equal(result.ok, false);
  assert.match(result.error ?? "", /time limit/i);
  assert.ok(Date.now() - started < 6000, "the process must be killed promptly");
});

test("enforces the memory limit", async () => {
  const result = await localProvider.run({
    code: "const blocks = []; while (true) { blocks.push(new Array(200000).fill('x')); }",
    memoryMb: 64,
    timeoutMs: 6000,
  });
  assert.equal(result.ok, false);
  assert.match(result.error ?? "", /memory limit|time limit/i);
});

test("blocks filesystem access outside the run directory", async () => {
  const result = await localProvider.run({
    code: `const fs = require('fs');
let outside = 'allowed';
try { fs.readFileSync('/etc/passwd', 'utf8'); } catch (e) { outside = e.code; }
let secrets = 'allowed';
try { fs.readFileSync(process.env.CMN_APP_FILE || '/proc/self/environ', 'utf8'); } catch (e) { secrets = e.code; }
console.log(outside, secrets);`,
  });
  assert.equal(result.ok, true, result.error);
  assert.match(result.stdout, /ERR_ACCESS_DENIED ERR_ACCESS_DENIED/);
});

test("allows file writes inside the run directory", async () => {
  const result = await localProvider.run({
    code: `const fs = require('fs');
fs.writeFileSync('notes.json', JSON.stringify({ a: 1 }));
console.log(fs.readFileSync('notes.json', 'utf8'));`,
  });
  assert.equal(result.ok, true, result.error);
  assert.equal(result.stdout, '{"a":1}');
});

test("blocks network access", async () => {
  const result = await localProvider.run({
    code: `const attempts = [];
try { require('net').connect(80, '127.0.0.1'); attempts.push('net-allowed'); } catch (e) { attempts.push('net-blocked'); }
try { fetch('http://127.0.0.1'); attempts.push('fetch-allowed'); } catch (e) { attempts.push('fetch-blocked'); }
try { require('dns').lookup('example.com', () => {}); attempts.push('dns-allowed'); } catch (e) { attempts.push('dns-blocked'); }
console.log(attempts.join(','));`,
  });
  assert.equal(result.ok, true, result.error);
  assert.equal(result.stdout, "net-blocked,fetch-blocked,dns-blocked");
});

test("blocks child processes, workers, process.exit and process.kill", async () => {
  const result = await localProvider.run({
    code: `const out = [];
try { require('child_process').execSync('id'); out.push('child-allowed'); } catch (e) { out.push('child-blocked'); }
try { new (require('worker_threads').Worker)('1', { eval: true }); out.push('worker-allowed'); } catch (e) { out.push('worker-blocked'); }
try { process.kill(1); out.push('kill-allowed'); } catch (e) { out.push('kill-blocked'); }
try { process.exit(0); out.push('exit-allowed'); } catch (e) { out.push('exit-blocked'); }
console.log(out.join(','));`,
  });
  assert.equal(result.ok, true, result.error);
  assert.equal(result.stdout, "child-blocked,worker-blocked,kill-blocked,exit-blocked");
});

test("strips application secrets from the environment", async () => {
  process.env.CMN_TEST_SECRET = "super-secret-value";
  const result = await localProvider.run({
    code: `console.log(JSON.stringify({ db: process.env.DATABASE_URL ?? null, secret: process.env.CMN_TEST_SECRET ?? null, keys: Object.keys(process.env).sort().join(',') }));`,
  });
  delete process.env.CMN_TEST_SECRET;
  assert.equal(result.ok, true, result.error);
  const parsed = JSON.parse(result.stdout) as { db: null; secret: null; keys: string };
  assert.equal(parsed.db, null);
  assert.equal(parsed.secret, null);
  const keys = new Set(parsed.keys.split(","));
  for (const key of ["CMN_SANDBOX", "HOME", "LANG", "NODE_ENV", "PATH"]) {
    assert.ok(keys.has(key), `expected ${key} in the sandbox environment`);
  }
  assert.equal(keys.has("CMN_TEST_SECRET"), false);
  assert.equal(keys.has("DATABASE_URL"), false);
});

test("hidden tests do not leak expected values", async () => {
  const result = await localProvider.run({
    code: "const answer = 41;",
    tests: [{ name: "hidden check", code: "answer === 42", hidden: true }],
  });
  assert.equal(result.tests[0].passed, false);
  assert.equal(result.tests[0].hidden, true);
  assert.equal(result.tests[0].message, undefined);
});

test(
  "SQL sandbox reports missing isolated database configuration",
  { skip: Boolean(process.env.SQL_SANDBOX_DATABASE_URL) },
  async () => {
    const result = await runSqlInSandbox({ sql: "SELECT 1" });
    assert.equal(result.ok, false);
    assert.match(result.error ?? "", /SQL_SANDBOX_DATABASE_URL/);
  }
);

test(
  "SQL sandbox runs queries against isolated fixture data",
  { skip: !process.env.SQL_SANDBOX_DATABASE_URL },
  async () => {
    const ok = await runSqlInSandbox({
      sql: "SELECT name, city FROM students WHERE city = 'Lagos' ORDER BY name;",
      referenceSql: "SELECT name, city FROM students WHERE city = 'Lagos' ORDER BY name;",
    });
    assert.equal(ok.ok, true, ok.error);
    assert.equal(ok.passed, true);
    assert.deepEqual(ok.columns, ["name", "city"]);
    assert.deepEqual(ok.rows, [["Amara Okafor", "Lagos"]]);
  }
);

test(
  "SQL sandbox detects wrong results and reports errors",
  { skip: !process.env.SQL_SANDBOX_DATABASE_URL },
  async () => {
    const wrong = await runSqlInSandbox({
      sql: "SELECT count(*) FROM students;",
      referenceSql: "SELECT count(*) FROM courses;",
    });
    assert.equal(wrong.ok, true);
    assert.equal(wrong.passed, false);

    const wrongColumns = await runSqlInSandbox({
      sql: "SELECT name AS student_name FROM students WHERE city = 'Lagos';",
      referenceSql: "SELECT name FROM students WHERE city = 'Lagos';",
    });
    assert.equal(wrongColumns.ok, true);
    assert.equal(wrongColumns.passed, false);

    const broken = await runSqlInSandbox({ sql: "SELEC * FROM students" });
    assert.equal(broken.ok, false);
    assert.match(broken.error ?? "", /syntax error/i);
  }
);

test(
  "SQL sandbox rolls back changes and cannot reach the application database",
  { skip: !process.env.SQL_SANDBOX_DATABASE_URL },
  async () => {
    const insert = await runSqlInSandbox({
      sql: "INSERT INTO students (id, name, email, city, enrolled_on) VALUES (99, 'Temp', 'temp@example.edu', 'Nowhere', '2025-05-01'); SELECT count(*) FROM students;",
      referenceSql: "SELECT count(*) FROM students;",
    });
    assert.equal(insert.ok, true, insert.error);
    assert.equal(insert.passed, true);

    const after = await runSqlInSandbox({ sql: "SELECT count(*) FROM students;" });
    assert.deepEqual(after.rows, [[8]]);

    const escape = await runSqlInSandbox({
      sql: "SELECT count(*) FROM pg_catalog.pg_tables;",
    });
    assert.equal(escape.ok, true, escape.error);

    const denied = await runSqlInSandbox({
      sql: "CREATE DATABASE hacked;",
    });
    assert.equal(denied.ok, false);
  }
);
