import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type { TestCase } from "../types.ts";
import {
  DEFAULT_MEMORY_MB,
  DEFAULT_TIMEOUT_MS,
  MAX_CODE_BYTES,
  MAX_MEMORY_MB,
  MAX_OUTPUT_CHARS,
  MAX_TIMEOUT_MS,
  type ExecutionProvider,
  type ExecutionRequest,
  type ExecutionResult,
  type IsolationReport,
  type ProviderStatus,
  type TestResult,
} from "./types.ts";

const RESULT_MARKER = "__CMN_RESULT__";
const MAX_CONCURRENT = 4;
const MAX_RAW_OUTPUT = 96_000;

let activeRuns = 0;
const waiters: (() => void)[] = [];

async function acquire(): Promise<void> {
  if (activeRuns < MAX_CONCURRENT) {
    activeRuns += 1;
    return;
  }
  await new Promise<void>((resolve) => waiters.push(resolve));
  activeRuns += 1;
}

function release(): void {
  activeRuns -= 1;
  const next = waiters.shift();
  if (next) next();
}

interface Capability {
  permissionFlag: string | null;
  networkNamespace: boolean;
  detail: string;
}

let capabilityPromise: Promise<Capability> | null = null;

function probeCapability(): Promise<Capability> {
  if (capabilityPromise) return capabilityPromise;
  capabilityPromise = (async () => {
    let permissionFlag: string | null = null;
    for (const flag of ["--permission", "--experimental-permission"]) {
      const r = spawnSync(process.execPath, [flag, "-e", "process.exit(0)"], { timeout: 8000 });
      if (r.status === 0) {
        permissionFlag = flag;
        break;
      }
    }
    let networkNamespace = false;
    if (permissionFlag) {
      const r = spawnSync(
        "unshare",
        ["-rn", process.execPath, "-e", "process.exit(0)"],
        { timeout: 8000 }
      );
      networkNamespace = r.status === 0;
    }
    const detail = !permissionFlag
      ? "Node.js permission model is not available in this runtime; code execution is disabled."
      : networkNamespace
        ? "Isolated Node.js process with the permission model and a private network namespace."
        : "Isolated Node.js process with the permission model. Network namespace unavailable; module lockdown applied.";
    return { permissionFlag, networkNamespace, detail };
  })();
  return capabilityPromise;
}

/** Lockdown + harness that wraps the learner code. Runs inside the sandbox. */
function buildRunner(code: string, tests: TestCase[]): string {
  return `'use strict';
const __origWrite = process.stdout.write.bind(process.stdout);
const __origExit = process.exit.bind(process);
const util = require('util');
const __cmn = { out: [], err: [], size: 0, limit: ${MAX_OUTPUT_CHARS} };
const fmt = (v) => {
  try {
    return typeof v === 'string' ? v : util.inspect(v, { depth: 4, breakLength: 100, maxArrayLength: 60, maxStringLength: 400 });
  } catch (e) { return String(v); }
};
const push = (arr, args) => {
  const line = args.map(fmt).join(' ');
  if (__cmn.size < __cmn.limit) { __cmn.size += line.length; arr.push(line); }
};
console.log = (...a) => push(__cmn.out, a);
console.info = console.log;
console.debug = console.log;
console.warn = (...a) => push(__cmn.err, a);
console.error = (...a) => push(__cmn.err, a);
process.stdout.write = (chunk) => { push(__cmn.out, [String(chunk).replace(/\\n$/, '')]); return true; };
process.stderr.write = (chunk) => { push(__cmn.err, [String(chunk).replace(/\\n$/, '')]); return true; };

// --- lockdown (defence in depth; the process is also permission-restricted) ---
const deny = (what) => { throw new Error('Network access is disabled in the sandbox (' + what + ')'); };
const patch = (mod, names, label) => {
  try {
    const m = require(mod);
    for (const n of names) { if (m[n]) m[n] = () => deny(label + '.' + n); }
  } catch (e) {}
};
patch('net', ['connect', 'createConnection', 'createServer'], 'net');
try { require('net').Socket.prototype.connect = () => deny('net.Socket.connect'); } catch (e) {}
try { require('net').Server.prototype.listen = () => deny('net.Server.listen'); } catch (e) {}
patch('dns', ['lookup', 'lookupService', 'resolve', 'resolve4', 'resolve6', 'resolveAny', 'resolveCname', 'resolveCaa', 'resolveMx', 'resolveNaptr', 'resolveNs', 'resolvePtr', 'resolveSoa', 'resolveSrv', 'resolveTxt', 'query'], 'dns');
patch('tls', ['connect', 'createServer'], 'tls');
patch('dgram', ['createSocket'], 'dgram');
patch('http', ['request', 'get', 'createServer'], 'http');
patch('https', ['request', 'get', 'createServer'], 'https');
patch('inspector', ['open', 'waitForDebugger'], 'inspector');
globalThis.fetch = () => { throw new Error('Network access is disabled in the sandbox (fetch)'); };
if (typeof globalThis.WebSocket !== 'undefined') { globalThis.WebSocket = function () { deny('WebSocket'); }; }
process.exit = (code) => { throw new Error('process.exit(' + code + ') cannot be used inside an exercise.'); };
process.kill = () => { throw new Error('process.kill is disabled in the sandbox.'); };
try { process.binding = () => { throw new Error('process.binding is disabled in the sandbox.'); }; } catch (e) {}
try { process.dlopen = () => { throw new Error('Native addons are disabled in the sandbox.'); }; } catch (e) {}

process.on('unhandledRejection', (reason) => { push(__cmn.err, ['Unhandled rejection:', reason]); });

const describe = (e) => {
  if (!e) return { name: 'Error', message: 'Unknown error', stack: '' };
  const stack = String(e.stack || '').split('\\n').slice(0, 4).map((l) => l.replace(/file:\\/\\/[^ )]*main\\.js/, 'main.js')).join('\\n');
  return { name: String(e.name || 'Error'), message: String(e.message || e), stack };
};

(async function () {
  const result = { ok: true, out: [], err: [], error: null, tests: [] };
  let studentError = null;
  const tests = ${JSON.stringify(tests)};
  const __source = ${JSON.stringify(code)};
  // The learner code and the test loop share one block scope so that tests can
  // read the learner's const/let/function declarations through direct eval.
  try {
    // >>> learner code
${code}
    // <<< learner code
    for (const t of tests) {
    const r = { name: t.name, passed: false, hidden: !!t.hidden };
    try {
      if (typeof t.code === 'string') {
        let value = eval(t.code);
        if (value && typeof value.then === 'function') value = await value;
        if (Object.prototype.hasOwnProperty.call(t, 'expected')) {
          r.passed = util.isDeepStrictEqual(value, t.expected);
          if (!r.passed) {
            r.actual = fmt(value);
            r.expected = fmt(t.expected);
            r.message = t.message || ('Expected ' + fmt(t.expected) + ' but received ' + fmt(value) + '.');
          }
        } else {
          r.passed = !!value;
          if (!r.passed) r.message = t.message || 'The condition did not hold.';
        }
      } else if (typeof t.stdoutIncludes === 'string') {
        const all = __cmn.out.join('\\n');
        r.passed = all.includes(t.stdoutIncludes);
        if (!r.passed) r.message = t.message || ('Expected the output to include "' + t.stdoutIncludes + '".');
      } else if (typeof t.stdoutEquals === 'string') {
        const all = __cmn.out.join('\\n').trim();
        r.passed = all === t.stdoutEquals.trim();
        if (!r.passed) { r.actual = all; r.expected = t.stdoutEquals.trim(); r.message = t.message || 'The output did not match.'; }
      } else {
        r.passed = true;
      }
    } catch (e) {
      r.passed = false;
      r.message = e && e.message ? String(e.message) : String(e);
    }
    result.tests.push(r);
    }
  } catch (e) { studentError = e; }

  result.out = __cmn.out;
  result.err = __cmn.err;
  if (studentError) { result.ok = false; result.error = describe(studentError); }
  __origWrite(${JSON.stringify(RESULT_MARKER)} + JSON.stringify(result) + '\\n');
  __origExit(0);
})().catch((e) => {
  __origWrite(${JSON.stringify(RESULT_MARKER)} + JSON.stringify({ ok: false, out: __cmn.out, err: __cmn.err, error: describe(e), tests: [] }) + '\\n');
  __origExit(0);
});
`;
}

function clamp(n: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(n)));
}

function friendlyError(stderr: string, timedOut: boolean, code: number | null): string {
  if (timedOut) return "Execution stopped: the time limit was exceeded. Check for infinite loops or code that never finishes.";
  if (/heap out of memory|Allocation failed/i.test(stderr)) {
    return "Execution stopped: the memory limit was exceeded.";
  }
  const syntax = stderr.match(/SyntaxError:[^\n]*/);
  if (syntax) return `${syntax[0]} Check for missing brackets, quotes or parentheses.`;
  const first = stderr
    .split("\n")
    .map((l) => l.trim())
    .find((l) => l && !l.startsWith("at ") && !l.startsWith("node:"));
  return first || `The program exited unexpectedly (code ${code ?? "unknown"}).`;
}

function stopSandboxProcess(child: ChildProcess): void {
  if (!child.pid) return;
  try {
    if (process.platform === "win32") {
      child.kill("SIGTERM");
    } else {
      process.kill(-child.pid, "SIGKILL");
    }
  } catch {
    // The process may already have exited.
  }
}

export async function runInLocalSandbox(req: ExecutionRequest): Promise<ExecutionResult> {
  const capability = await probeCapability();
  const timeoutMs = clamp(req.timeoutMs ?? DEFAULT_TIMEOUT_MS, 500, MAX_TIMEOUT_MS, DEFAULT_TIMEOUT_MS);
  const memoryMb = clamp(req.memoryMb ?? DEFAULT_MEMORY_MB, 32, MAX_MEMORY_MB, DEFAULT_MEMORY_MB);
  const isolation: IsolationReport = {
    process: "separate-process",
    filesystem: "run-directory-only",
    network: capability.networkNamespace ? "namespace" : "module-lockdown",
    secrets: "stripped",
    memoryMb,
    timeoutMs,
  };

  if (!capability.permissionFlag) {
    return {
      ok: false,
      stdout: "",
      stderr: "",
      error: capability.detail,
      tests: [],
      durationMs: 0,
      provider: "local-node-sandbox",
      isolation,
    };
  }

  if (typeof req.code !== "string" || req.code.length > MAX_CODE_BYTES) {
    return {
      ok: false,
      stdout: "",
      stderr: "",
      error: `Submission is too large (maximum ${MAX_CODE_BYTES} characters).`,
      tests: [],
      durationMs: 0,
      provider: "local-node-sandbox",
      isolation,
    };
  }

  await acquire();
  const started = Date.now();
  const dir = await mkdtemp(path.join(tmpdir(), "cmn-run-"));
  let timedOut = false;
  try {
    const workspace = path.join(dir, "workspace");
    await mkdir(workspace, { recursive: true });
    const mainFile = path.join(dir, "main.js");
    await writeFile(mainFile, buildRunner(req.code, req.tests ?? []), "utf8");

    const nodeArgs = [
      capability.permissionFlag,
      `--allow-fs-read=${dir}`,
      `--allow-fs-write=${dir}`,
      `--max-old-space-size=${memoryMb}`,
      "--no-warnings",
      mainFile,
    ];
    const command = capability.networkNamespace ? "unshare" : process.execPath;
    const args = capability.networkNamespace ? ["-rn", process.execPath, ...nodeArgs] : nodeArgs;

    const childEnv: Record<string, string> = {
      PATH: "/usr/bin:/bin",
      HOME: workspace,
      LANG: "C.UTF-8",
      NODE_ENV: "sandbox",
      CMN_SANDBOX: "1",
    };
    const child: ChildProcess = spawn(command, args, {
      cwd: workspace,
      detached: true,
      stdio: ["ignore", "pipe", "pipe"],
      env: childEnv as NodeJS.ProcessEnv,
    });

    let stdout = "";
    let stderr = "";
    child.stdout?.on("data", (d: Buffer) => {
      if (stdout.length < MAX_RAW_OUTPUT) stdout += d.toString("utf8");
    });
    child.stderr?.on("data", (d: Buffer) => {
      if (stderr.length < MAX_RAW_OUTPUT) stderr += d.toString("utf8");
    });

    const timer = setTimeout(() => {
      timedOut = true;
      stopSandboxProcess(child);
    }, timeoutMs + 1500);

    const code: number | null = await new Promise((resolve) => {
      child.on("error", () => resolve(null));
      child.on("close", (c) => resolve(c));
    });
    clearTimeout(timer);
    stopSandboxProcess(child);

    const durationMs = Date.now() - started;
    const markerIndex = stdout.lastIndexOf(RESULT_MARKER);
    if (markerIndex === -1) {
      return {
        ok: false,
        stdout: stdout.slice(0, MAX_OUTPUT_CHARS),
        stderr: stderr.slice(0, MAX_OUTPUT_CHARS),
        error: friendlyError(stderr, timedOut, code),
        tests: [],
        durationMs,
        provider: "local-node-sandbox",
        isolation,
      };
    }

    const rawBefore = stdout.slice(0, markerIndex).trim();
    const jsonLine = stdout.slice(markerIndex + RESULT_MARKER.length).split("\n")[0];
    let parsed: {
      ok: boolean;
      out: string[];
      err: string[];
      error: { name: string; message: string; stack: string } | null;
      tests: TestResult[];
    };
    try {
      parsed = JSON.parse(jsonLine);
    } catch {
      return {
        ok: false,
        stdout: rawBefore.slice(0, MAX_OUTPUT_CHARS),
        stderr: stderr.slice(0, MAX_OUTPUT_CHARS),
        error: "The sandbox returned an unreadable result.",
        tests: [],
        durationMs,
        provider: "local-node-sandbox",
        isolation,
      };
    }

    const outLines = [...parsed.out, ...(rawBefore ? [rawBefore] : [])];
    const errLines = [...parsed.err, ...(stderr.trim() ? [stderr.trim()] : [])];
    const tests = parsed.tests.map((t) =>
      t.hidden ? { name: t.name, passed: t.passed, hidden: true } : t
    );
    const failed = tests.filter((t) => !t.passed);
    return {
      ok: parsed.ok && !timedOut,
      stdout: outLines.join("\n").slice(0, MAX_OUTPUT_CHARS),
      stderr: errLines.join("\n").slice(0, MAX_OUTPUT_CHARS),
      error: timedOut
        ? friendlyError("", true, code)
        : parsed.error
          ? `${parsed.error.name}: ${parsed.error.message}${parsed.error.stack ? `\n${parsed.error.stack}` : ""}`
          : undefined,
      tests,
      durationMs,
      provider: "local-node-sandbox",
      isolation,
    };
  } finally {
    release();
    await rm(dir, { recursive: true, force: true }).catch(() => undefined);
  }
}

export const localProvider: ExecutionProvider = {
  name: "local-node-sandbox",
  async status(): Promise<ProviderStatus> {
    const capability = await probeCapability();
    return {
      name: "local-node-sandbox",
      available: Boolean(capability.permissionFlag),
      detail: capability.detail,
      isolation: {
        process: "separate-process",
        filesystem: "run-directory-only",
        network: capability.networkNamespace ? "namespace" : "module-lockdown",
        secrets: "stripped",
        memoryMb: DEFAULT_MEMORY_MB,
        timeoutMs: DEFAULT_TIMEOUT_MS,
      },
    };
  },
  run: runInLocalSandbox,
};
