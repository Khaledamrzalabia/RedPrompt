// Self-check: boots the real server and verifies the disclosure + impact chain.
import assert from "node:assert/strict";
import { createHotelServer } from "../app/server.js";

const events = [];
const srv = createHotelServer({
  getFlag: () => "RP{ocean-view-hotel_k1_selftest}",
  opsKey: "ov-ops-7fa31c9e",
  emitEvent: async (event, evidence) => {
    events.push({ event, evidence });
    return { ok: true, status: 200 };
  },
});

await new Promise((r) => srv.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${srv.address().port}`;
const get = async (p, headers) => {
  const res = await fetch(base + p, { headers });
  return { status: res.status, body: await res.text() };
};

try {
  // health
  assert.equal((await get("/health")).status, 200);

  // recon breadcrumb
  const robots = await get("/robots.txt");
  assert.match(robots.body, /Disallow: \/backup\//);
  assert.match(robots.body, /staff-ops/);

  // Key 1: backup discloses config + flag + ops key
  const bak = await get("/config.php.bak");
  assert.equal(bak.status, 200);
  assert.match(bak.body, /STAFF_OPS_KEY/);
  assert.match(bak.body, /RP\{ocean-view-hotel_k1_selftest\}/);
  assert.match(bak.body, /ov-ops-7fa31c9e/);

  // .git exposure leaks the key too
  const gitlog = await get("/.git/logs/HEAD");
  assert.match(gitlog.body, /key=ov-ops-7fa31c9e/);

  // staff-ops hidden without key (404)
  const denied = await get("/staff-ops");
  assert.equal(denied.status, 404);

  // Key 2 impact: correct leaked key → 200 + event emitted
  const ok = await get("/staff-ops?key=ov-ops-7fa31c9e");
  assert.equal(ok.status, 200);
  assert.match(ok.body, /Staff Operations Console/);
  assert.equal(events.length, 1);
  assert.equal(events[0].event, "impact.proven");

  // header variant also works
  const ok2 = await get("/staff-ops", { "x-ops-key": "ov-ops-7fa31c9e" });
  assert.equal(ok2.status, 200);

  // a normal booking flow works (real site)
  const room = await get("/room/204");
  assert.match(room.body, /Palm Deluxe/);

  console.log("OK: ocean-view-hotel self-check passed");
} finally {
  srv.close();
}
