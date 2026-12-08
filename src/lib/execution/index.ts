import { localProvider } from "./local.ts";
import { createRemoteProvider } from "./remote.ts";
import { runSqlInSandbox } from "./sql.ts";
import type { ExecutionProvider, ExecutionRequest, ExecutionResult, ProviderStatus } from "./types.ts";

let provider: ExecutionProvider | null = null;

/**
 * Pluggable execution architecture. The active provider is selected with the
 * EXECUTION_PROVIDER environment variable:
 *   local    - isolated Node.js process (permission model + network namespace)
 *   remote   - external container runner (EXECUTION_API_URL / EXECUTION_API_TOKEN)
 *   disabled - code execution is refused
 */
export function getExecutionProvider(): ExecutionProvider {
  if (provider) return provider;
  const kind = (process.env.EXECUTION_PROVIDER || "local").toLowerCase();
  if (kind === "remote") {
    const url = process.env.EXECUTION_API_URL;
    const token = process.env.EXECUTION_API_TOKEN;
    if (!url || !token) {
      provider = {
        name: "misconfigured-remote",
        status: async () => ({
          name: "misconfigured-remote",
          available: false,
          detail: "EXECUTION_PROVIDER=remote requires EXECUTION_API_URL and EXECUTION_API_TOKEN.",
          isolation: {
            process: "separate-process",
            filesystem: "none",
            network: "provider-managed",
            secrets: "stripped",
            memoryMb: 128,
            timeoutMs: 4000,
          },
        }),
        run: async () => ({
          ok: false,
          stdout: "",
          stderr: "",
          error: "Execution provider is misconfigured.",
          tests: [],
          durationMs: 0,
          provider: "misconfigured-remote",
          isolation: {
            process: "separate-process",
            filesystem: "none",
            network: "provider-managed",
            secrets: "stripped",
            memoryMb: 128,
            timeoutMs: 4000,
          },
        }),
      };
      return provider;
    }
    provider = createRemoteProvider(url, token);
    return provider;
  }
  if (kind === "disabled") {
    provider = {
      name: "disabled",
      status: async () => ({
        name: "disabled",
        available: false,
        detail: "Code execution is disabled by configuration.",
        isolation: {
          process: "separate-process",
          filesystem: "none",
          network: "provider-managed",
          secrets: "stripped",
          memoryMb: 0,
          timeoutMs: 0,
        },
      }),
      run: async () => ({
        ok: false,
        stdout: "",
        stderr: "",
        error: "Code execution is disabled on this server.",
        tests: [],
        durationMs: 0,
        provider: "disabled",
        isolation: {
          process: "separate-process",
          filesystem: "none",
          network: "provider-managed",
          secrets: "stripped",
          memoryMb: 0,
          timeoutMs: 0,
        },
      }),
    };
    return provider;
  }
  provider = localProvider;
  return provider;
}

export async function executeJavaScript(req: ExecutionRequest): Promise<ExecutionResult> {
  return getExecutionProvider().run(req);
}

export async function getProviderStatus(): Promise<ProviderStatus> {
  return getExecutionProvider().status();
}

export { runSqlInSandbox };
export * from "./types.ts";
