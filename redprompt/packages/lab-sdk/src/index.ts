const AGENT_URL = process.env.LAB_AGENT_URL ?? "http://lab-agent:9090";

/**
 * Retrieve the unique per-instance flag value injected at provision time.
 */
export function flag(keyId: string): string {
  const envName = `RP_FLAG_${keyId.toUpperCase().replace(/[^A-Z0-9_]/g, "_")}`;
  const val = process.env[envName];
  if (!val) {
    throw new Error(`Flag for key '${keyId}' (${envName}) is not provisioned`);
  }
  return val;
}

/**
 * Emit an objective/impact event to the isolated lab-agent sidecar,
 * which signs it with HMAC-SHA256 and forwards it to Core.
 */
export async function emit(
  event: string,
  evidence: Record<string, unknown> = {}
): Promise<{ ok: boolean; status: number }> {
  const res = await fetch(`${AGENT_URL}/emit`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ event, evidence }),
  });
  return { ok: res.ok, status: res.status };
}
