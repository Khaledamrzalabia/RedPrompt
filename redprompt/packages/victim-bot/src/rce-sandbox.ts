import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export interface SandboxExecOptions {
  cwd: string;
  timeoutMs?: number;
  maxOutputBytes?: number;
  env?: Record<string, string>;
}

export interface SandboxExecResult {
  stdout: string;
  stderr: string;
  timedOut: boolean;
}

/**
 * Safe command execution helper for RCE labs running inside isolated containers.
 * Enforces strict timeout, output cap, and sanitized environment (no Core/Agent secrets).
 */
export async function runSandboxedCommand(
  command: string,
  args: string[],
  options: SandboxExecOptions
): Promise<SandboxExecResult> {
  const timeoutMs = Math.min(options.timeoutMs ?? 3000, 10_000);
  const maxBuffer = Math.min(options.maxOutputBytes ?? 64 * 1024, 256 * 1024);

  // Strip sensitive platform/agent environment variables
  const safeEnv: Record<string, string> = {
    PATH: "/usr/local/bin:/usr/bin:/bin",
    HOME: "/tmp",
    ...(options.env ?? {}),
  };
  delete safeEnv.EVENT_SECRET;
  delete safeEnv.DATABASE_URL;

  try {
    const { stdout, stderr } = await execFileAsync(command, args, {
      cwd: options.cwd,
      timeout: timeoutMs,
      maxBuffer,
      env: safeEnv,
    });
    return { stdout, stderr, timedOut: false };
  } catch (err: unknown) {
    const e = err as { stdout?: string; stderr?: string; killed?: boolean; signal?: string };
    return {
      stdout: e.stdout ?? "",
      stderr: e.stderr ?? (err instanceof Error ? err.message : String(err)),
      timedOut: Boolean(e.killed || e.signal === "SIGTERM"),
    };
  }
}
