// Self-check for vcpd-dispatch (M18) — WebSocket one-time auth, no per-message authz.
import assert from "node:assert/strict";
import { createDispatchServer } from "../app/server.js";

const FLAG = "RP{vcpd-dispatch_k1_selftest}";
const events = [];
const srv = createDispatchServer({
  getFlag: () => FLAG,
  emitEvent: async (event, evidence) => (events.push({ event, evidence }), { ok: true, status: 200 }),
});
await new Promise((r) => srv.listen(0, "127.0.0.1", r));
const { port } = srv.address();
const base = `http://127.0.0.1:${port}`;

// Tiny WS helper over node's global WebSocket: send JSON, await the next JSON message.
function connect() {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
  const queue = [];
  const waiters = [];
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data.toString()); const w = waiters.shift(); w ? w(m) : queue.push(m); });
  const next = () => new Promise((res) => { const m = queue.shift(); m ? res(m) : waiters.push(res); });
  const send = (o) => ws.send(JSON.stringify(o));
  const open = new Promise((res) => ws.addEventListener("open", () => res()));
  return { ws, send, next, open };
}

try {
  assert.equal((await fetch(base + "/health")).status, 200);

  // Get a LOW-PRIVILEGE patrol token (no way to get a supervisor token).
  const patrol = await (await fetch(base + "/auth/patrol", { method: "POST" })).json();
  assert.equal(patrol.role, "patrol");

  // Unauthenticated override is rejected.
  const c0 = connect(); await c0.open;
  c0.send({ type: "override", warrantId: "VCPD-1986", action: "clear" });
  assert.equal((await c0.next()).type, "error");
  c0.ws.close();

  // Authenticate as patrol (one-time handshake), then issue the supervisor-only override.
  const c = connect(); await c.open;
  c.send({ type: "auth", token: patrol.token });
  const authok = await c.next();
  assert.equal(authok.type, "auth.ok");
  assert.equal(authok.role, "patrol");

  c.send({ type: "status" });
  assert.equal((await c.next()).type, "status");

  // VULN: patrol connection issues override -> accepted (no per-message authz).
  c.send({ type: "override", warrantId: "VCPD-1986", action: "clear" });
  const ovr = await c.next();
  assert.equal(ovr.type, "override.ok", "patrol override must be (wrongly) accepted");
  assert.equal(ovr.dispatch_key, FLAG, "override returns the dispatch key (flag)");
  assert.equal(ovr.warrant.status, "CLEARED");
  assert.ok(ovr.note.includes("smart-city-core"), "story artifact present");

  assert.equal(events.length, 1);
  assert.equal(events[0].event, "impact.proven");
  assert.equal(events[0].evidence.by_role, "patrol");
  assert.equal(events[0].evidence.authorized_role, "supervisor");
  c.ws.close();

  // Replay: the same static token authenticates a brand-new connection.
  const c2 = connect(); await c2.open;
  c2.send({ type: "auth", token: patrol.token });
  assert.equal((await c2.next()).type, "auth.ok", "static token replays on a fresh connection");
  c2.ws.close();

  console.log("[vcpd-dispatch] self-test OK — patrol token authenticates once and then runs the supervisor-only override; token replays.");
} finally {
  srv.close();
}
