import type { TestCase } from "../types.ts";

export interface ExecutionRequest {
  code: string;
  tests?: TestCase[];
  timeoutMs?: number;
  memoryMb?: number;
}

export interface TestResult {
  name: string;
  passed: boolean;
  hidden?: boolean;
  message?: string;
  actual?: string;
  expected?: string;
}

export interface IsolationReport {
  process: "separate-process";
  filesystem: "run-directory-only" | "none";
  network: "namespace" | "module-lockdown" | "provider-managed";
  secrets: "stripped";
  memoryMb: number;
  timeoutMs: number;
}

export interface ExecutionResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  error?: string;
  tests: TestResult[];
  durationMs: number;
  provider: string;
  isolation: IsolationReport;
}

export interface ProviderStatus {
  name: string;
  available: boolean;
  detail: string;
  isolation: IsolationReport;
}

export interface ExecutionProvider {
  name: string;
  status(): Promise<ProviderStatus>;
  run(req: ExecutionRequest): Promise<ExecutionResult>;
}

export interface SqlExecutionRequest {
  sql: string;
  referenceSql?: string;
  expectedRows?: unknown[][];
  timeoutMs?: number;
}

export interface SqlExecutionResult {
  ok: boolean;
  passed: boolean;
  columns: string[];
  rows: unknown[][];
  expectedColumns?: string[];
  expectedRows?: unknown[][];
  error?: string;
  durationMs: number;
  sandbox: { database: string; role: string; reset: "transaction-rollback" };
}

export const DEFAULT_TIMEOUT_MS = 4000;
export const MAX_TIMEOUT_MS = 8000;
export const DEFAULT_MEMORY_MB = 128;
export const MAX_MEMORY_MB = 256;
export const MAX_CODE_BYTES = 20_000;
export const MAX_OUTPUT_CHARS = 20_000;
