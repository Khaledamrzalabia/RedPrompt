import crypto from "node:crypto";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import WebSocket from "ws";
import { GameBridge, loadAddressBook, MockMemoryAdapter } from "../../../packages/bridge/src/index.js";
import { createLabAgentApp } from "../../../packages/lab-agent/src/index.js";
import { createCoreApp, MemoryCoreStore, type CoreAppContext } from "../src/index.js";
import { createVcpdServer } from "../../../labs/vcpd-records/app/server.js";

describe("P7 Gate — End-to-End Chain (VCPD SQLi -> lab-agent -> Core -> Bridge -> Starfish Unlock)", () => {
  let ctx: CoreAppContext | null = null;
  let agentApp: ReturnType<typeof createLabAgentApp> | null = null;
  let vcpdServer: ReturnType<typeof createVcpdServer> | null = null;

  afterEach(async () => {
    if (vcpdServer) {
      await new Promise<void>((resolve) => vcpdServer!.close(() => resolve()));
      vcpdServer = null;
    }
    if (agentApp) {
      await agentApp.close();
      agentApp = null;
    }
    if (ctx) {
      await ctx.app.close();
      ctx = null;
    }
  });

  it("executes full chain: VCPD SQLi -> clear warrant -> GameBridge RAM+cheat -> unlock & open bridge", async () => {
    const store = new MemoryCoreStore();
    ctx = await createCoreApp({ store, cookieSecure: false });

    const repoRoot = path.resolve(import.meta.dirname, "../../..");
    ctx.world.loadZonesFile(path.join(repoRoot, "world", "zones.yaml"));
    const { loaded, errors } = await ctx.catalog.loadFromDirectory(path.join(repoRoot, "labs"));
    expect(errors).toEqual([]);
    expect(loaded).toContain("vcpd-records");
    expect(loaded).toContain("starfish-gate");

    const coreAddr = await ctx.app.listen({ port: 0, host: "127.0.0.1" });
    const wsUrl = coreAddr.replace("http://", "ws://") + "/ws";

    // Register & login player
    await fetch(`${coreAddr}/api/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: "tommy", email: "tommy@vc.local", password: "StrongPassword123!" }),
    });
    const loginRes = await fetch(`${coreAddr}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: "tommy", password: "StrongPassword123!" }),
    });
    const cookieHeader = (loginRes.headers.get("set-cookie") ?? "").split(";")[0];

    // Connect GameBridge over WebSocket
    const addresses = loadAddressBook();
    const memory = new MockMemoryAdapter(8 * 1024 * 1024);
    const cheatsTyped: string[] = [];
    const loadedTemplates: string[] = [];
    const unlockedZones: string[] = [];

    const ws = new WebSocket(wsUrl, { headers: { cookie: cookieHeader } });
    await new Promise<void>((resolve) => ws.on("open", () => resolve()));

    const bridge = new GameBridge({
      memory,
      cheats: { typeCheat: async (c) => void cheatsTyped.push(c) },
      addresses,
      transport: { send: (m) => ws.send(JSON.stringify(m)) },
      hooks: {
        onUnlockZone: (z) => unlockedZones.push(z),
        onLoadWorldTemplate: (t) => void loadedTemplates.push(t),
      },
    });
    ws.on("message", (raw) => void bridge.handleServerMessage(JSON.parse(raw.toString())));

    // Chain order (map order, D38): ...beach-blog(M10) -> ai-gatekeeper(M11) ->
    // starfish-gate(M12) -> vcpd-records(M13) -> ... Seed the labs before starfish-gate
    // as completed so this test exercises the two Core effect paths (starfish event ->
    // world template, vcpd SQLi -> money + cheat) without replaying the whole campaign.
    const meRes = await fetch(`${coreAddr}/api/me`, { headers: { cookie: cookieHeader } });
    const me = (await meRes.json()) as { user: { id: string } };
    for (const labId of ["beach-blog", "ai-gatekeeper"]) {
      await store.upsertProgress({ user_id: me.user.id, lab_id: labId, status: "completed", keys_found: 2, completed_at: new Date() });
    }

    // 1. vcpd-records must be locked until its prerequisite starfish-gate is completed.
    const lockedStart = await fetch(`${coreAddr}/api/levels/vcpd-records/start`, {
      method: "POST",
      headers: { cookie: cookieHeader },
    });
    expect(lockedStart.status).toBe(400);

    // 2. starfish-gate is unlocked now -> complete it via its impact event (notify only, D39).
    const gateStartRes = await fetch(`${coreAddr}/api/levels/starfish-gate/start`, {
      method: "POST",
      headers: { cookie: cookieHeader },
    });
    expect(gateStartRes.status).toBe(200);
    const gateStarted = (await gateStartRes.json()) as { instance_id: string };
    const gateSecret = "p7-gate-secret";
    ctx.keys.registerInstanceSecret(gateStarted.instance_id, gateSecret);
    const gateAgent = createLabAgentApp({
      instanceId: gateStarted.instance_id,
      labId: "starfish-gate",
      eventSecret: gateSecret,
      coreEventsUrl: `${coreAddr}/internal/lab-events`,
    });
    const gateAgentAddr = await gateAgent.listen({ port: 0, host: "127.0.0.1" });
    const gateEmitRes = await fetch(`${gateAgentAddr}/emit`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ event: "impact.proven", evidence: { bridge: "open" } }),
    });
    expect(gateEmitRes.status).toBe(200);
    await new Promise((r) => setTimeout(r, 100));
    await gateAgent.close();

    // 3. Now vcpd-records is unlocked -> start it.
    const vcpdStartRes = await fetch(`${coreAddr}/api/levels/vcpd-records/start`, {
      method: "POST",
      headers: { cookie: cookieHeader },
    });
    expect(vcpdStartRes.status).toBe(200);
    const vcpdStarted = (await vcpdStartRes.json()) as { instance_id: string };

    // Provision matching flag & secret for the live vcpd-records + lab-agent pair
    const flagK1 = "RP{vcpd_sqli_live_test}";
    const flagHash = crypto.createHash("sha256").update(flagK1).digest("hex");
    await store.setInstanceFlag(vcpdStarted.instance_id, "k1", flagHash);
    // k2 is the sealed record read through the blind SQLi (D36); its own self-test covers the extraction.
    const flagK2 = "RP{vcpd_blind_live_test}";
    await store.setInstanceFlag(vcpdStarted.instance_id, "k2", crypto.createHash("sha256").update(flagK2).digest("hex"));
    const secret = "p7-vcpd-secret";
    ctx.keys.registerInstanceSecret(vcpdStarted.instance_id, secret);

    agentApp = createLabAgentApp({
      instanceId: vcpdStarted.instance_id,
      labId: "vcpd-records",
      eventSecret: secret,
      coreEventsUrl: `${coreAddr}/internal/lab-events`,
    });
    const agentAddr = await agentApp.listen({ port: 0, host: "127.0.0.1" });

    vcpdServer = createVcpdServer({
      getFlag: () => flagK1,
      getSealedFlag: () => flagK2,
      emitEvent: async (event, evidence) => {
        const r = await fetch(`${agentAddr}/emit`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ event, evidence }),
        });
        return { ok: r.ok, status: r.status };
      },
    });
    const vcpdPort = await new Promise<number>((resolve) => {
      vcpdServer!.listen(0, "127.0.0.1", () => {
        const addr = vcpdServer!.address() as { port: number };
        resolve(addr.port);
      });
    });
    const vcpdUrl = `http://127.0.0.1:${vcpdPort}`;

    // 4. Exploit SQLi on VCPD Portal
    const sqliRes = await fetch(`${vcpdUrl}/api/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ badgeId: "' OR '1'='1' --", pin: "anything" }),
    });
    expect(sqliRes.status).toBe(200);
    const sqliBody = (await sqliRes.json()) as { access_key: string };
    const vcpdCookie = (sqliRes.headers.get("set-cookie") ?? "").split(";")[0];

    const keyRes = await fetch(`${coreAddr}/api/keys/submit`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie: cookieHeader },
      body: JSON.stringify({ lab_id: "vcpd-records", key_id: "k1", flag: sqliBody.access_key }),
    });
    expect(keyRes.status).toBe(200);

    const k2Res = await fetch(`${coreAddr}/api/keys/submit`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie: cookieHeader },
      body: JSON.stringify({ lab_id: "vcpd-records", key_id: "k2", flag: flagK2 }),
    });
    expect(k2Res.status).toBe(200);

    // 5. Clear warrant VCPD-1986 -> lab-agent -> Core -> Bridge effects
    const clearRes = await fetch(`${vcpdUrl}/api/warrants/clear`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie: vcpdCookie },
      body: JSON.stringify({ warrantId: "VCPD-1986" }),
    });
    expect(clearRes.status).toBe(200);
    expect(((await clearRes.json()) as { emitted: boolean }).emitted).toBe(true);

    await new Promise((r) => setTimeout(r, 100));
    expect(memory.readI32(addresses.moneyAddr)).toBe(1500);
    expect(cheatsTyped).toContain("LEAVEMEALONE");

    // 6. Midpoint (D39): the mainland now opens at cherry-popper-freight (M20), not at
    // starfish-gate. Seed the labs between vcpd-records and M20 as completed, drive M20's
    // two keys, and assert the world_unlocked + downtown-bank effects reach the bridge.
    for (const labId of ["malibu-sso", "kaufman-cabs", "vcpr-radio", "interglobal-pipeline", "vcpd-dispatch", "ai-bank-assistant"]) {
      await store.upsertProgress({ user_id: me.user.id, lab_id: labId, status: "completed", keys_found: 2, completed_at: new Date() });
    }
    const m20StartRes = await fetch(`${coreAddr}/api/levels/cherry-popper-freight/start`, {
      method: "POST",
      headers: { cookie: cookieHeader },
    });
    expect(m20StartRes.status).toBe(200);
    const m20Started = (await m20StartRes.json()) as { instance_id: string };
    const m20FlagK1 = "RP{freight_smuggle_live_test}";
    await store.setInstanceFlag(m20Started.instance_id, "k1", crypto.createHash("sha256").update(m20FlagK1).digest("hex"));
    const m20Secret = "p7-freight-secret";
    ctx.keys.registerInstanceSecret(m20Started.instance_id, m20Secret);
    const k1Res = await fetch(`${coreAddr}/api/keys/submit`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie: cookieHeader },
      body: JSON.stringify({ lab_id: "cherry-popper-freight", key_id: "k1", flag: m20FlagK1 }),
    });
    expect(k1Res.status).toBe(200);
    const m20Agent = createLabAgentApp({
      instanceId: m20Started.instance_id,
      labId: "cherry-popper-freight",
      eventSecret: m20Secret,
      coreEventsUrl: `${coreAddr}/internal/lab-events`,
    });
    const m20AgentAddr = await m20Agent.listen({ port: 0, host: "127.0.0.1" });
    const m20EmitRes = await fetch(`${m20AgentAddr}/emit`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ event: "impact.proven", evidence: { account: "whistler_" } }),
    });
    expect(m20EmitRes.status).toBe(200);
    await new Promise((r) => setTimeout(r, 100));
    expect(loadedTemplates).toContain("world_unlocked");
    expect(unlockedZones).toContain("downtown-bank");
    await m20Agent.close();

    ws.close();
  });
});
