import type {
  ExecutionProvider,
  ExecutionRequest,
  ExecutionResult,
  ProviderStatus,
} from "./types.ts";
import { DEFAULT_MEMORY_MB, DEFAULT_TIMEOUT_MS, MAX_TIMEOUT_MS } from "./types.ts";

/**
 * Remote execution provider. Forwards learner code to an external runner that
 * is responsible for container isolation (for example a pool of disposable
 * Node.js containers). Configure with:
 *   EXECUTION_PROVIDER=remote
 *   EXECUTION_API_URL=https://runner.example.internal/execute
 *   EXECUTION_API_TOKEN=<shared secret>
 */
export function createRemoteProvider(url: string, token: string): ExecutionProvider {
  return {
    name: "remote-container-runner",
    async status(): Promise<ProviderStatus> {
      try {
        const res = await fetch(url.replace(/\/$/, "") + "/health", {
          headers: { authorization: `Bearer ${token}` },
          signal: AbortSignal.timeout(4000),
        });
        return {
          name: "remote-container-runner",
          available: res.ok,
          detail: res.ok
            ? "Remote isolated runner is reachable."
            : `Remote runner responded with HTTP ${res.status}.`,
          isolation: {
            process: "separate-process",
            filesystem: "none",
            network: "provider-managed",
            secrets: "stripped",
            memoryMb: DEFAULT_MEMORY_MB,
            timeoutMs: DEFAULT_TIMEOUT_MS,
          },
        };
      } catch (error) {
        return {
          name: "remote-container-runner",
          available: false,
          detail: `Remote runner is not reachable: ${(error as Error).message}`,
          isolation: {
            process: "separate-process",
            filesystem: "none",
            network: "provider-managed",
            secrets: "stripped",
            memoryMb: DEFAULT_MEMORY_MB,
            timeoutMs: DEFAULT_TIMEOUT_MS,
          },
        };
      }
    },
    async run(req: ExecutionRequest): Promise<ExecutionResult> {
      const timeoutMs = Math.min(MAX_TIMEOUT_MS, req.timeoutMs ?? DEFAULT_TIMEOUT_MS);
      const started = Date.now();
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
          body: JSON.stringify({ code: req.code, tests: req.tests ?? [], timeoutMs }),
          signal: AbortSignal.timeout(timeoutMs + 4000),
        });
        if (!res.ok) {
          return {
            ok: false,
            stdout: "",
            stderr: "",
            error: `The execution runner returned HTTP ${res.status}.`,
            tests: [],
            durationMs: Date.now() - started,
            provider: "remote-container-runner",
            isolation: {
              process: "separate-process",
              filesystem: "none",
              network: "provider-managed",
              secrets: "stripped",
              memoryMb: DEFAULT_MEMORY_MB,
              timeoutMs,
            },
          };
        }
        const body = (await res.json()) as Partial<ExecutionResult>;
        return {
          ok: Boolean(body.ok),
          stdout: body.stdout ?? "",
          stderr: body.stderr ?? "",
          error: body.error,
          tests: body.tests ?? [],
          durationMs: body.durationMs ?? Date.now() - started,
          provider: "remote-container-runner",
          isolation: body.isolation ?? {
            process: "separate-process",
            filesystem: "none",
            network: "provider-managed",
            secrets: "stripped",
            memoryMb: DEFAULT_MEMORY_MB,
            timeoutMs,
          },
        };
      } catch (error) {
        return {
          ok: false,
          stdout: "",
          stderr: "",
          error: `The execution runner could not be reached: ${(error as Error).message}`,
          tests: [],
          durationMs: Date.now() - started,
          provider: "remote-container-runner",
          isolation: {
            process: "separate-process",
            filesystem: "none",
            network: "provider-managed",
            secrets: "stripped",
            memoryMb: DEFAULT_MEMORY_MB,
            timeoutMs,
          },
        };
      }
    },
  };
}
