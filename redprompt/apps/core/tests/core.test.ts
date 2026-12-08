import crypto from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import WebSocket from "ws";
import type { LabManifest } from "@redprompt/contracts";
import { createCoreApp, MemoryCoreStore, type CoreAppContext } from "../src/index.js";

const TEST_LAB: LabManifest = {
  id: "vc-bank",
  title: "Vice City Bank",
  zone: "downtown-bank",
  difficulty: "medium",
  runtime: {
    scope: "per-player",
    services: {
      app: { build: "./app", port: 8080, public: true, host: "bank" },
    },
    limits: { cpu: 0.5, memory: "256m", egress: "none" },
  },
  keys: [
    { id: "k1", kind: "flag", points_tier: "medium" },
    { id: "k2", kind: "event", event: "impact.proven", points_tier: "medium" },
  ],
  effects: {
    on_complete: [{ type: "add_money", amount: 1000 }],
  },
};

function waitForMessage(ws: WebSocket, predicate: (msg: Record<string, unknown>) => boolean): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Timed out waiting for WS message")), 4000);
    const handler = (raw: WebSocket.RawData) => {
      const msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      if (predicate(msg)) {
        clearTimeout(timer);
        ws.off("message", handler);
        resolve(msg);
      }
    };
    ws.on("message", handler);
  });
}

describe("P1 Gate — Core Engine (Auth, State, Effects over WS, Audit)", () => {
  let ctx: CoreAppContext | null = null;

  afterEach(async () => {
    if (ctx) {
      await ctx.app.close();
      ctx = null;
    }
  });

  it("completes login -> WS state -> flag & event -> effect over WS -> effect.ack", async () => {
    const store = new MemoryCoreStore();
    ctx = await createCoreApp({ store, cookieSecure: false });
    await ctx.catalog.registerManifest(TEST_LAB);
    ctx.world.setZones([
      {
        id: "downtown-bank",
        name: "Vice City Bank",
        island: "mainland",
        center: { x: 100, y: 200, z: 10 },
        radius: 50,
      },
    ]);

    const address = await ctx.app.listen({ port: 0, host: "127.0.0.1" });
    const wsUrl = address.replace("http://", "ws://") + "/ws";

    // 1. Register user
    const regRes = await fetch(`${address}/api/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        username: "tommy",
        email: "tommy@vc.local",
        password: "SuperSecretPassword123!",
      }),
    });
    expect(regRes.status).toBe(201);

    // 2. Login & capture HttpOnly session cookie
    const loginRes = await fetch(`${address}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        username: "tommy",
        password: "SuperSecretPassword123!",
      }),
    });
    expect(loginRes.status).toBe(200);
    const setCookie = loginRes.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain("rp_session=");
    expect(setCookie.toLowerCase()).toContain("httponly");
    const cookieHeader = setCookie.split(";")[0];

    // 3. Unauthorized WS must be rejected
    await expect(
      new Promise((resolve, reject) => {
        const badWs = new WebSocket(wsUrl);
        badWs.on("close", (code) => resolve(code));
        badWs.on("error", reject);
      })
    ).resolves.toBe(4401);

    // 4. Authenticated WS receives initial state
    const ws = new WebSocket(wsUrl, { headers: { cookie: cookieHeader } });
    const initialStatePromise = waitForMessage(ws, (m) => m.type === "state");
    await new Promise<void>((resolve) => ws.on("open", () => resolve()));
    const initialState = await initialStatePromise;
    expect((initialState.payload as { xp: number; money: number }).xp).toBe(0);
    expect((initialState.payload as { xp: number; money: number }).money).toBe(0);

    // 5. Bridge cannot send arbitrary commands (only telemetry.position & effect.ack)
    const rejectPromise = waitForMessage(ws, (m) => m.type === "notify" && m.level === "error");
    ws.send(JSON.stringify({ type: "set_money", amount: 999999 }));
    await rejectPromise;

    // 6. Bridge sends telemetry.position -> updates player_state
    ws.send(
      JSON.stringify({
        type: "telemetry.position",
        x: 105,
        y: 205,
        z: 10,
        timestamp: Date.now(),
      })
    );

    // 7. Start lab & submit provisioned flag + signed lab event
    const startRes = await fetch(`${address}/api/levels/vc-bank/start`, {
      method: "POST",
      headers: { cookie: cookieHeader },
    });
    expect(startRes.status).toBe(200);
    const started = (await startRes.json()) as { instance_id: string };

    // Provision a known flag hash & event secret for testing
    const secret = "test-instance-secret-hex";
    ctx.keys.registerInstanceSecret(started.instance_id, secret);

    const eventPayload = {
      instance_id: started.instance_id,
      lab_id: "vc-bank",
      event: "impact.proven",
      timestamp: Date.now(),
      nonce: "nonce-12345678",
      evidence: { vault: "opened" },
    };
    const canonical = JSON.stringify(eventPayload);
    const signature = crypto.createHmac("sha256", secret).update(canonical).digest("hex");

    const effectPromise = waitForMessage(ws, (m) => m.type === "effect");
    const updatedStatePromise = waitForMessage(
      ws,
      (m) => m.type === "state" && (m.payload as { money: number }).money === 1000
    );

    const evtRes = await fetch(`${address}/internal/lab-events`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-redprompt-signature": signature,
      },
      body: JSON.stringify(eventPayload),
    });
    expect(evtRes.status).toBe(200);

    // 8. Core pushes effect and updated state over WS
    const effectMsg = await effectPromise;
    expect((effectMsg.payload as { type: string; amount: number }).type).toBe("add_money");
    expect((effectMsg.payload as { type: string; amount: number }).amount).toBe(1000);

    const updatedState = await updatedStatePromise;
    expect((updatedState.payload as { xp: number; money: number }).xp).toBe(100);
    expect((updatedState.payload as { xp: number; money: number }).money).toBe(1000);

    // 9. Bridge acknowledges effect
    ws.send(
      JSON.stringify({
        type: "effect.ack",
        effect_id: effectMsg.effect_id,
        status: "applied",
        timestamp: Date.now(),
      })
    );

    // 10. Nonce replay must be rejected
    const replayRes = await fetch(`${address}/internal/lab-events`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-redprompt-signature": signature,
      },
      body: JSON.stringify(eventPayload),
    });
    expect(replayRes.status).toBe(401);

    // 11. Audit log contains recorded events
    const logs = await store.listAudit(20);
    expect(logs.some((l) => l.action === "key.accepted")).toBe(true);
    expect(logs.some((l) => l.action === "lab.completed")).toBe(true);
    expect(logs.some((l) => l.action === "effect.queued")).toBe(true);

    ws.close();
  });
});
