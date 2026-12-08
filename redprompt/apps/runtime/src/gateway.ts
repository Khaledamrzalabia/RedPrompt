import crypto from "node:crypto";

export interface RouteBinding {
  host: string;
  instanceId: string;
  userId: string;
  labId: string;
  unlocked: boolean;
  ticketHash: string;
  expiresAt: number;
}

export function hashTicket(ticket: string): string {
  return crypto.createHash("sha256").update(ticket).digest("hex");
}

/**
 * Hidden Access Gateway (Section 13 & 17):
 * - No lab has an exposed port; all traffic enters via Traefik ForwardAuth.
 * - Verifies ownership (instance belongs to user) + entitlement (unlocked + valid ticket).
 * - Returns 404 (hidden mode) when unauthorized or unowned.
 */
export class AccessGateway {
  private routes = new Map<string, RouteBinding>();

  registerRoute(input: {
    host: string;
    instanceId: string;
    userId: string;
    labId: string;
    unlocked: boolean;
    ticket: string;
    ttlMs?: number;
  }): void {
    this.routes.set(input.host.toLowerCase(), {
      host: input.host.toLowerCase(),
      instanceId: input.instanceId,
      userId: input.userId,
      labId: input.labId,
      unlocked: input.unlocked,
      ticketHash: hashTicket(input.ticket),
      expiresAt: Date.now() + (input.ttlMs ?? 60 * 60 * 1000),
    });
  }

  /** Replaces the access ticket of every route bound to this instance. Returns false if none is bound. */
  rotateTicket(instanceId: string, ticket: string, ttlMs = 60 * 60 * 1000): boolean {
    let found = false;
    for (const binding of this.routes.values()) {
      if (binding.instanceId !== instanceId) continue;
      binding.ticketHash = hashTicket(ticket);
      binding.expiresAt = Date.now() + ttlMs;
      found = true;
    }
    return found;
  }

  revokeHost(host: string): void {
    this.routes.delete(host.toLowerCase());
  }

  /**
   * The ticket alone proves ownership: Core minted it for one user and the binding records who.
   * A browser iframe cannot send X-RedPrompt-User, so the header is optional; when present it must match.
   */
  verify(input: {
    host?: string;
    userId?: string;
    ticket?: string;
  }): { allowed: boolean; statusCode: 200 | 404; headers?: Record<string, string> } {
    if (!input.host || !input.ticket) {
      return { allowed: false, statusCode: 404 };
    }

    const hostKey = input.host.split(":")[0].toLowerCase();
    const binding = this.routes.get(hostKey);
    if (!binding) {
      return { allowed: false, statusCode: 404 };
    }

    if (!binding.unlocked || (input.userId !== undefined && binding.userId !== input.userId)) {
      return { allowed: false, statusCode: 404 };
    }

    if (Date.now() > binding.expiresAt) {
      return { allowed: false, statusCode: 404 };
    }

    const submitted = hashTicket(input.ticket);
    const a = Buffer.from(submitted, "hex");
    const b = Buffer.from(binding.ticketHash, "hex");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return { allowed: false, statusCode: 404 };
    }

    return {
      allowed: true,
      statusCode: 200,
      headers: {
        "x-redprompt-user": binding.userId,
        "x-redprompt-instance": binding.instanceId,
      },
    };
  }
}
