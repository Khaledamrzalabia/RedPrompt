// Self-check for sunshine-autos-auction (M24) — mass assignment (become a verified
// dealer, read the reserve key) -> race condition (oversell the one-of-one lot).
import assert from "node:assert/strict";
import { createAuctionServer } from "../app/server.js";

const FLAG = "RP{sunshine-autos-auction_k1_selftest}";
const events = [];
const srv = createAuctionServer({
  getFlag: () => FLAG,
  emitEvent: async (event, evidence) => (events.push({ event, evidence }), { ok: true, status: 200 }),
});
await new Promise((r) => srv.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${srv.address().port}`;
const req = (p, o = {}) => fetch(base + p, o);
const jbody = (p, method, obj) => req(p, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(obj) });

try {
  assert.equal((await req("/health")).status, 200);

  // The VIP listing and claims are gated on dealer verification.
  assert.equal((await req("/auction/vip")).status, 403);
  assert.equal((await jbody("/auction/claim", "POST", { itemId: "sunshine-special" })).status, 403);

  // --- k1: mass assignment — set a field the form never offered (dealerVerified). ---
  const upd = await (await jbody("/account", "PATCH", { name: "Tommy", dealerVerified: true, tier: "dealer" })).json();
  assert.equal(upd.account.dealerVerified, true, "mass assignment set dealerVerified");
  const vip = await (await req("/auction/vip")).json();
  assert.equal(vip.reserve_key, FLAG, "dealer sees the reserve key (k1 flag)");
  assert.equal(events.length, 0);

  // --- k2: race condition — fire concurrent claims on the one-of-one lot. ---
  const N = 20;
  const results = await Promise.all(
    Array.from({ length: N }, () => jbody("/auction/claim", "POST", { itemId: "sunshine-special" }).then((r) => r.json())),
  );
  const wins = results.filter((r) => r.claimed === true);
  assert.ok(wins.length > 1, `the oversell race produced multiple winners (got ${wins.length})`);
  assert.equal(events.length, 1, "impact emitted once");
  assert.equal(events[0].event, "impact.proven");
  assert.equal(events[0].evidence.action, "oversold_one_of_one_via_race");
  assert.ok(events[0].evidence.winners > 1);
  assert.ok(events[0].evidence.stock_after < 0, "stock went negative — one unit sold many times");

  console.log(`[sunshine-autos-auction] self-test OK — mass assignment -> dealer + reserve key; race oversold the 1-of-1 to ${wins.length} winners (stock ${events[0].evidence.stock_after}).`);
} finally {
  srv.close();
}
