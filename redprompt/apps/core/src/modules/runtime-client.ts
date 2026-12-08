import type { LabManifest } from "@redprompt/contracts";

/** What Core sends the runtime to start one player's lab instance. Carries secrets: never log it. */
export interface RuntimeProvisionInput {
  instanceId: string;
  userId: string;
  host: string;
  manifest: LabManifest;
  eventSecret: string;
  flags: Record<string, string>;
  accessTicket: string;
  coreEventsUrl?: string;
}

/**
 * Core's view of the lab runtime (apps/runtime). Core decides who may start a lab;
 * the runtime runs the containers and the hidden access gateway.
 */
export interface RuntimeClient {
  provision(input: RuntimeProvisionInput): Promise<void>;
  /** Registers a fresh access ticket for a running instance. Returns false when the runtime no longer knows it. */
  rotateTicket(instanceId: string, accessTicket: string): Promise<boolean>;
  /** Stops and removes an instance's containers. An instance the runtime no longer knows counts as done. */
  teardown(instanceId: string): Promise<void>;
  /** Freezes an instance and keeps its state; the next rotateTicket resumes it. Unknown counts as done. */
  pause(instanceId: string): Promise<void>;
}

export class HttpRuntimeClient implements RuntimeClient {
  constructor(
    private readonly baseUrl: string,
    private readonly fetchFn: typeof fetch = globalThis.fetch.bind(globalThis)
  ) {}

  async provision(input: RuntimeProvisionInput): Promise<void> {
    const res = await this.fetchFn(`${this.baseUrl}/runtime/provision`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!res.ok) {
      // The body may echo request details; report the status only.
      throw new Error(`Runtime provision failed (HTTP ${res.status})`);
    }
  }

  async rotateTicket(instanceId: string, accessTicket: string): Promise<boolean> {
    const res = await this.fetchFn(
      `${this.baseUrl}/runtime/instances/${encodeURIComponent(instanceId)}/ticket`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ accessTicket }),
      }
    );
    if (res.status === 404) return false;
    if (!res.ok) throw new Error(`Runtime ticket rotation failed (HTTP ${res.status})`);
    return true;
  }

  async pause(instanceId: string): Promise<void> {
    const res = await this.fetchFn(`${this.baseUrl}/runtime/instances/${encodeURIComponent(instanceId)}/pause`, {
      method: "POST",
    });
    if (!res.ok && res.status !== 404) throw new Error(`Runtime pause failed (HTTP ${res.status})`);
  }

  async teardown(instanceId: string): Promise<void> {
    const res = await this.fetchFn(`${this.baseUrl}/runtime/instances/${encodeURIComponent(instanceId)}`, {
      method: "DELETE",
    });
    if (!res.ok && res.status !== 404) throw new Error(`Runtime teardown failed (HTTP ${res.status})`);
  }
}
