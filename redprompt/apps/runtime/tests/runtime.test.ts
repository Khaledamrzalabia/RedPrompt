import { afterEach, describe, expect, it } from "vitest";
import type { LabManifest } from "@redprompt/contracts";
import { createRuntimeApp, MockDockerDriver, type RuntimeAppContext } from "../src/index.js";

const SAMPLE_LAB: LabManifest = {
  id: "vc-bank",
  title: "Vice City Bank",
  zone: "downtown-bank",
  difficulty: "medium",
  runtime: {
    scope: "per-player",
    services: {
      app: {
        build: "./app",
        port: 8080,
        public: true,
        host: "bank",
        sandbox: "gvisor",
      },
    },
    limits: { cpu: 0.5, memory: "256m", egress: "none" },
  },
  keys: [{ id: "k1", kind: "flag", points_tier: "medium" }],
};

describe("P3 Gate — Runtime Isolation & Hidden Access Gateway", () => {
  let ctx: RuntimeAppContext | null = null;

  afterEach(async () => {
    if (ctx) {
      await ctx.app.close();
      ctx = null;
    }
  });

  it("provisions isolated per-player containers, enforces hidden gateway, and resets cleanly", async () => {
    const driver = new MockDockerDriver();
    ctx = await createRuntimeApp(driver);
    const address = await ctx.app.listen({ port: 0, host: "127.0.0.1" });

    // 1. Provision isolated instance
    const provRes = await fetch(`${address}/runtime/provision`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        instanceId: "inst-abc",
        userId: "user-1",
        host: "vc-bank-99a1.lvh.me",
        manifest: SAMPLE_LAB,
        eventSecret: "super-secret-hmac",
        flags: { k1: "RP{vc-bank_k1_1234}" },
        accessTicket: "ticket-user1-xyz",
      }),
    });
    expect(provRes.status).toBe(201);

    // Verify isolated internal network (egress: none)
    const net = driver.networks.get("lab-inst-abc");
    expect(net?.internal).toBe(true);

    // Verify lab-agent holds EVENT_SECRET, while app container does NOT
    const agent = driver.containers.get("rp-inst-abc-agent");
    const app = driver.containers.get("rp-inst-abc-app");
    expect(agent?.env.EVENT_SECRET).toBe("super-secret-hmac");
    expect(app?.env.EVENT_SECRET).toBeUndefined();
    expect(app?.env.RP_FLAG_K1).toBe("RP{vc-bank_k1_1234}");
    expect(app?.readOnly).toBe(true);
    expect(app?.noNewPrivileges).toBe(true);
    expect(app?.capDropAll).toBe(true);
    expect(app?.runtime).toBe("runsc");
    expect(app?.networks).toEqual(["lab-inst-abc", "edge"]);

    // 2. Gateway allows owner with valid ticket
    const okRes = await fetch(`${address}/gateway/verify`, {
      headers: {
        "x-forwarded-host": "vc-bank-99a1.lvh.me",
        "x-redprompt-user": "user-1",
        "x-redprompt-ticket": "ticket-user1-xyz",
      },
    });
    expect(okRes.status).toBe(200);

    // 3. Gateway returns 404 (hidden) for different user or wrong ticket
    const wrongUserRes = await fetch(`${address}/gateway/verify`, {
      headers: {
        "x-forwarded-host": "vc-bank-99a1.lvh.me",
        "x-redprompt-user": "user-2",
        "x-redprompt-ticket": "ticket-user1-xyz",
      },
    });
    expect(wrongUserRes.status).toBe(404);

    const wrongTicketRes = await fetch(`${address}/gateway/verify`, {
      headers: {
        "x-forwarded-host": "vc-bank-99a1.lvh.me",
        "x-redprompt-user": "user-1",
        "x-redprompt-ticket": "bad-ticket",
      },
    });
    expect(wrongTicketRes.status).toBe(404);

    // 3b. Browser iframe path: no user header. A query ticket becomes a cookie via a 302 without the param.
    const iframeRes = await fetch(`${address}/gateway/verify`, {
      redirect: "manual",
      headers: {
        "x-forwarded-host": "vc-bank-99a1.lvh.me",
        "x-forwarded-uri": "/login?next=%2F&rp_ticket=ticket-user1-xyz",
      },
    });
    expect(iframeRes.status).toBe(302);
    expect(iframeRes.headers.get("location")).toBe("http://vc-bank-99a1.lvh.me/login?next=%2F");
    expect(iframeRes.headers.get("set-cookie")).toContain("rp_ticket=ticket-user1-xyz");
    expect(iframeRes.headers.get("set-cookie")).toContain("HttpOnly");

    // Lax for same-site HTTP hosts; Secure + Partitioned only where Secure works over HTTP (*.localhost / https).
    expect(iframeRes.headers.get("set-cookie")).toContain("SameSite=Lax");
    const httpsRes = await fetch(`${address}/gateway/verify`, {
      redirect: "manual",
      headers: {
        "x-forwarded-host": "vc-bank-99a1.lvh.me",
        "x-forwarded-proto": "https",
        "x-forwarded-uri": "/?rp_ticket=ticket-user1-xyz",
      },
    });
    expect(httpsRes.headers.get("set-cookie")).toContain("SameSite=None; Secure; Partitioned");
    expect(httpsRes.headers.get("location")).toBe("https://vc-bank-99a1.lvh.me/");

    const cookieRes = await fetch(`${address}/gateway/verify`, {
      headers: { "x-forwarded-host": "vc-bank-99a1.lvh.me", cookie: "rp_ticket=ticket-user1-xyz" },
    });
    expect(cookieRes.status).toBe(200);

    const badQueryRes = await fetch(`${address}/gateway/verify`, {
      redirect: "manual",
      headers: { "x-forwarded-host": "vc-bank-99a1.lvh.me", "x-forwarded-uri": "/?rp_ticket=bad" },
    });
    expect(badQueryRes.status).toBe(404);

    // 3c. Ticket rotation: the new ticket works, the old one stops working, unknown instance is 404.
    const rotRes = await fetch(`${address}/runtime/instances/inst-abc/ticket`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ accessTicket: "ticket-rotated" }),
    });
    expect(rotRes.status).toBe(200);
    const oldTicketRes = await fetch(`${address}/gateway/verify`, {
      headers: { "x-forwarded-host": "vc-bank-99a1.lvh.me", cookie: "rp_ticket=ticket-user1-xyz" },
    });
    expect(oldTicketRes.status).toBe(404);
    const newTicketRes = await fetch(`${address}/gateway/verify`, {
      headers: { "x-forwarded-host": "vc-bank-99a1.lvh.me", cookie: "rp_ticket=ticket-rotated" },
    });
    expect(newTicketRes.status).toBe(200);
    const unknownRotRes = await fetch(`${address}/runtime/instances/inst-nope/ticket`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ accessTicket: "x" }),
    });
    expect(unknownRotRes.status).toBe(404);
    // Put the original ticket back for the steps below.
    await fetch(`${address}/runtime/instances/inst-abc/ticket`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ accessTicket: "ticket-user1-xyz" }),
    });

    // 4. Reset re-provisions containers cleanly
    const resetRes = await fetch(`${address}/runtime/reset/inst-abc`, { method: "POST" });
    expect(resetRes.status).toBe(200);
    expect(driver.containers.has("rp-inst-abc-app")).toBe(true);

    // 5. Teardown removes containers, network, and revokes gateway access
    const delRes = await fetch(`${address}/runtime/instances/inst-abc`, { method: "DELETE" });
    expect(delRes.status).toBe(200);
    expect(driver.containers.size).toBe(0);
    expect(driver.networks.size).toBe(0);

    const afterTeardownRes = await fetch(`${address}/gateway/verify`, {
      headers: {
        "x-forwarded-host": "vc-bank-99a1.lvh.me",
        "x-redprompt-user": "user-1",
        "x-redprompt-ticket": "ticket-user1-xyz",
      },
    });
    expect(afterTeardownRes.status).toBe(404);
  });

  describe("resource lifecycle", () => {
    const req = (instanceId: string) => ({
      instanceId,
      userId: "user-1",
      host: `${instanceId}.lvh.me`,
      manifest: SAMPLE_LAB,
      eventSecret: "s",
      flags: { k1: "RP{x}" },
      accessTicket: `t-${instanceId}`,
    });

    it("pauses idle labs, then removes them after a long pause", async () => {
      const driver = new MockDockerDriver();
      ctx = await createRuntimeApp(driver);
      await ctx.orchestrator.provision(req("inst-old"));
      await ctx.orchestrator.provision(req("inst-new"));
      const now = Date.now();
      const MIN = 60_000;
      expect(await ctx.orchestrator.reapIdle(30 * MIN, 6 * 60 * MIN, now)).toEqual({ paused: [], removed: [] });

      ctx.orchestrator.touch("inst-old", now - 31 * MIN);
      expect(await ctx.orchestrator.reapIdle(30 * MIN, 6 * 60 * MIN, now)).toEqual({ paused: ["inst-old"], removed: [] });
      expect([...driver.paused].sort()).toEqual(["rp-inst-old-agent", "rp-inst-old-app"]);
      expect(driver.containers.has("rp-inst-old-app")).toBe(true); // paused, not removed

      // Six hours later the paused one is removed; the running one is paused.
      const later = now + 6 * 60 * MIN + MIN;
      expect(await ctx.orchestrator.reapIdle(30 * MIN, 6 * 60 * MIN, later)).toEqual({ paused: ["inst-new"], removed: ["inst-old"] });
      expect([...driver.containers.keys()].sort()).toEqual(["rp-inst-new-agent", "rp-inst-new-app"]);
    });

    it("pausing keeps the lab, and reopening (ticket rotation) resumes it", async () => {
      const driver = new MockDockerDriver();
      ctx = await createRuntimeApp(driver);
      const address = await ctx.app.listen({ port: 0, host: "127.0.0.1" });
      await ctx.orchestrator.provision(req("inst-a"));

      const pause = await fetch(`${address}/runtime/instances/inst-a/pause`, { method: "POST" });
      expect(pause.status).toBe(200);
      expect(driver.paused.size).toBe(2);
      expect((await fetch(`${address}/runtime/instances/nope/pause`, { method: "POST" })).status).toBe(404);

      const rot = await fetch(`${address}/runtime/instances/inst-a/ticket`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ accessTicket: "fresh-ticket" }),
      });
      expect(rot.status).toBe(200);
      expect(driver.paused.size).toBe(0);
      expect(driver.containers.size).toBe(2); // same containers: state survived
      expect(ctx.gateway.verify({ host: "inst-a.lvh.me", ticket: "fresh-ticket" }).allowed).toBe(true);
    });

    it("removes orphan containers and networks it does not know", async () => {
      const driver = new MockDockerDriver();
      ctx = await createRuntimeApp(driver);
      await ctx.orchestrator.provision(req("inst-live"));
      // Leftovers from an earlier runtime process.
      await driver.runContainer({ name: "rp-inst-gone-agent" } as never);
      await driver.runContainer({ name: "rp-inst-gone-bot-support" } as never);
      await driver.createNetwork({ name: "lab-inst-gone", internal: true });
      await driver.runContainer({ name: "dev-traefik-1" } as never);

      expect(await ctx.orchestrator.cleanupOrphans()).toBe(2);
      expect([...driver.containers.keys()].sort()).toEqual(["dev-traefik-1", "rp-inst-live-agent", "rp-inst-live-app"]);
      expect([...driver.networks.keys()]).toEqual(["lab-inst-live"]);
    });

    it("removes the half-built instance when provisioning fails", async () => {
      const driver = new MockDockerDriver();
      const run = driver.runContainer.bind(driver);
      driver.runContainer = async (spec) => {
        if (spec.name.endsWith("-app")) throw new Error("image missing");
        return run(spec);
      };
      ctx = await createRuntimeApp(driver);
      await expect(ctx.orchestrator.provision(req("inst-bad"))).rejects.toThrow("image missing");
      expect(driver.containers.size).toBe(0);
      expect(driver.networks.size).toBe(0);
    });
  });
});
