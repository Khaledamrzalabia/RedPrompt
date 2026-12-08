// Self-check: verifies default creds, username enumeration, missing security
// headers, debug console leak (flag), and the admin alert -> impact wiring.
import assert from "node:assert/strict";
import { createLifeguardServer } from "../app/server.js";

const FLAG = "RP{lifeguard-hq_k1_selftest}";
const events = [];
const srv = createLifeguardServer({
  getFlag: () => FLAG,
  emitEvent: async (event, evidence) => {
    events.push({ event, evidence });
    return { ok: true, status: 200 };
  },
});
await new Promise((r) => srv.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${srv.address().port}`;
const req = (p, opts = {}) => fetch(base + p, { redirect: "manual", ...opts });
const post = (p, f, cookie) =>
  req(p, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", ...(cookie ? { cookie } : {}) },
    body: new URLSearchParams(f).toString(),
  });

try {
  assert.equal((await req("/health")).status, 200);

  // enumeration
  const a = await post("/login", { username: "nobody", password: "x" });
  assert.match(decodeURIComponent(a.headers.get("location")), /Unknown username/);
  const b = await post("/login", { username: "admin", password: "x" });
  assert.match(decodeURIComponent(b.headers.get("location")), /Incorrect password for admin/);

  // missing security headers + banners
  const home = await req("/");
  assert.equal(home.headers.get("x-frame-options"), null);
  assert.equal(home.headers.get("content-security-policy"), null);
  assert.match(home.headers.get("server"), /Werkzeug/);

  // /debug unauthenticated -> verbose traceback, no flag
  const dbg0 = await req("/debug");
  const dbg0t = await dbg0.text();
  assert.equal(dbg0.status, 500);
  assert.match(dbg0t, /Traceback/);
  assert.ok(!dbg0t.includes(FLAG));

  // non-admin staff cannot publish alerts
  const s = await post("/login", { username: "jcole", password: "Lifeguard#22" });
  const staffCookie = s.headers.get("set-cookie").split(";")[0];
  assert.equal((await post("/alerts", { level: "red", message: "x" }, staffCookie)).status, 403);
  assert.equal(events.length, 0);

  // default creds
  const ok = await post("/login", { username: "admin", password: "admin" });
  assert.equal(ok.status, 302);
  const setCookie = ok.headers.get("set-cookie");
  assert.ok(!/httponly/i.test(setCookie), "cookie should lack HttpOnly (misconfig)");
  const cookie = setCookie.split(";")[0];

  // Key 1: debug console leaks flag
  const dbg = await (await req("/debug", { headers: { cookie } })).text();
  assert.ok(dbg.includes(FLAG), "debug console must leak the flag for admins");

  // Key 2: impact
  const al = await post("/alerts", { level: "red", message: "Shark sighting — beach closed" }, cookie);
  assert.equal(al.status, 302);
  assert.equal(events.filter((e) => e.event === "impact.proven").length, 1);
  assert.match(await (await req("/")).text(), /Shark sighting/);

  console.log("OK: lifeguard-hq self-check passed");
} finally {
  srv.close();
}
