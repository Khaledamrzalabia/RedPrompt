import { describe, expect, it } from "vitest";
import type { LabManifest } from "@redprompt/contracts";
import { createCoreApp, MemoryCoreStore } from "../src/index.js";
import type { RuntimeClient, RuntimeProvisionInput } from "../src/modules/runtime-client.js";

const LAB: LabManifest = {
  id: "vc-bank",
  title: "Vice City Bank",
  zone: "downtown-bank",
  difficulty: "medium",
  runtime: {
    scope: "per-player",
    services: { app: { build: "./app", port: 8080, public: true, host: "bank" } },
    limits: { cpu: 0.5, memory: "256m", egress: "none" },
  },
  keys: [
    { id: "k1", kind: "flag", points_tier: "medium" },
    { id: "k2", kind: "event", event: "impact.proven", points_tier: "medium" },
  ],
};

class FakeRuntime implements RuntimeClient {
  provisioned: RuntimeProvisionInput[] = [];
  rotations: Array<{ instanceId: string; ticket: string }> = [];
  failNextProvision = false;
  known = new Set<string>();

  async provision(input: RuntimeProvisionInput): Promise<void> {
    if (this.failNextProvision) {
      this.failNextProvision = false;
      throw new Error("docker unavailable");
    }
    this.provisioned.push(input);
    this.known.add(input.instanceId);
  }

  async rotateTicket(instanceId: string, ticket: string): Promise<boolean> {
    this.rotations.push({ instanceId, ticket });
    return this.known.has(instanceId);
  }

  pausedIds: string[] = [];
  async pause(instanceId: string): Promise<void> {
    this.pausedIds.push(instanceId);
  }

  torndown: string[] = [];
  async teardown(instanceId: string): Promise<void> {
    this.torndown.push(instanceId);
    this.known.delete(instanceId);
  }
}

async function setup() {
  const store = new MemoryCoreStore();
  const runtime = new FakeRuntime();
  const ctx = await createCoreApp({
    store,
    cookieSecure: false,
    runtime,
    coreEventsUrl: "http://host.docker.internal:5050/internal/lab-events",
  });
  await ctx.catalog.registerManifest(LAB);
  await ctx.catalog.registerManifest({ ...LAB, id: "vc-docks", title: "Vice City Docks" });
  return { ctx, store, runtime };
}

describe("Core -> runtime wiring", () => {
  it("provisions containers with the flags, event secret and the same ticket it returns", async () => {
    const { ctx, store, runtime } = await setup();
    const started = await ctx.labs.startLab({ userId: "u1", labId: "vc-bank" });

    expect(runtime.provisioned).toHaveLength(1);
    const req = runtime.provisioned[0];
    expect(req.instanceId).toBe(started.instance.id);
    expect(req.accessTicket).toBe(started.accessTicket);
    expect(req.manifest.id).toBe("vc-bank");
    expect(req.coreEventsUrl).toBe("http://host.docker.internal:5050/internal/lab-events");
    expect(req.eventSecret).toMatch(/^[0-9a-f]{64}$/);
    // Only flag keys get values; event keys are proven through the lab-agent.
    expect(Object.keys(req.flags)).toEqual(["k1"]);
    expect(req.flags.k1).toBe(started.provisionedFlags.k1);
    expect(started.instance.status).toBe("ready");
    expect((await store.getLabInstance(started.instance.id))?.status).toBe("ready");
    await ctx.app.close();
  });

  it("rotates the ticket when the laptop reopens a running lab", async () => {
    const { ctx, runtime } = await setup();
    const first = await ctx.labs.startLab({ userId: "u1", labId: "vc-bank" });
    const second = await ctx.labs.startLab({ userId: "u1", labId: "vc-bank" });

    expect(second.instance.id).toBe(first.instance.id);
    expect(second.accessTicket).not.toBe(first.accessTicket);
    expect(runtime.provisioned).toHaveLength(1);
    expect(runtime.rotations).toEqual([{ instanceId: first.instance.id, ticket: second.accessTicket }]);
    await ctx.app.close();
  });

  it("re-provisions when the runtime no longer knows the instance", async () => {
    const { ctx, store, runtime } = await setup();
    const first = await ctx.labs.startLab({ userId: "u1", labId: "vc-bank" });
    runtime.known.clear(); // runtime restarted and lost its in-memory instances

    const second = await ctx.labs.startLab({ userId: "u1", labId: "vc-bank" });
    expect(second.instance.id).not.toBe(first.instance.id);
    expect(runtime.provisioned).toHaveLength(2);
    expect((await store.getLabInstance(first.instance.id))?.status).toBe("stopped");
    await ctx.app.close();
  });

  it("marks the instance stopped when provisioning fails, so the next start retries", async () => {
    const { ctx, store, runtime } = await setup();
    runtime.failNextProvision = true;
    await expect(ctx.labs.startLab({ userId: "u1", labId: "vc-bank" })).rejects.toThrow("docker unavailable");
    expect(await store.findActiveInstance("u1", "vc-bank")).toBeNull();

    const retry = await ctx.labs.startLab({ userId: "u1", labId: "vc-bank" });
    expect(retry.instance.status).toBe("ready");
    expect(runtime.provisioned).toHaveLength(1);
    await ctx.app.close();
  });

  it("pauses the player's other lab when a new one starts, and resumes it on return", async () => {
    const { ctx, runtime } = await setup();
    const bank = await ctx.labs.startLab({ userId: "u1", labId: "vc-bank" });
    const other = await ctx.labs.startLab({ userId: "u2", labId: "vc-bank" });
    const docks = await ctx.labs.startLab({ userId: "u1", labId: "vc-docks" });

    expect(runtime.pausedIds).toEqual([bank.instance.id]);
    expect(runtime.torndown).toEqual([]); // nothing deleted: the bank lab keeps its state
    expect(runtime.pausedIds).not.toContain(other.instance.id); // another player's lab is untouched

    // Back to the bank: same instance (resumed by rotation), and the docks lab is paused instead.
    const back = await ctx.labs.startLab({ userId: "u1", labId: "vc-bank" });
    expect(back.instance.id).toBe(bank.instance.id);
    expect(runtime.provisioned).toHaveLength(3);
    expect(runtime.pausedIds).toEqual([bank.instance.id, docks.instance.id]);
    await ctx.app.close();
  });

  it("tears a lab down after the grace period once it is completed", async () => {
    process.env.LAB_TEARDOWN_GRACE_MS = "10";
    try {
      const { ctx, store, runtime } = await setup();
      const bank = await ctx.labs.startLab({ userId: "u1", labId: "vc-bank" });
      await ctx.bus.emit("lab.completed", { userId: "u1", labId: "vc-bank" });
      await new Promise((r) => setTimeout(r, 50));

      expect(runtime.torndown).toEqual([bank.instance.id]);
      expect((await store.getLabInstance(bank.instance.id))?.status).toBe("stopped");
      await ctx.app.close();
    } finally {
      delete process.env.LAB_TEARDOWN_GRACE_MS;
    }
  });
});
