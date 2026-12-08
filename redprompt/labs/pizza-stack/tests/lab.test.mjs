// Self-check: every business-logic flaw is real and deterministic; impact only
// fires for a paid order with total <= 0 that still contains food.
import assert from "node:assert/strict";
import { createPizzaServer } from "../app/server.js";

const FLAG = "RP{pizza-stack_k1_selftest}";
const events = [];
const srv = createPizzaServer({
  getFlag: () => FLAG,
  emitEvent: async (event, evidence) => (events.push({ event, evidence }), { ok: true, status: 200 }),
});
await new Promise((r) => srv.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${srv.address().port}`;
const postJson = async (p, body) => {
  const res = await fetch(base + p, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  return { status: res.status, json: await res.json() };
};
const impacts = () => events.filter((e) => e.event === "impact.proven").length;

try {
  assert.equal((await fetch(base + "/health")).status, 200);

  // honest order: server price, no impact
  const honest = await postJson("/api/checkout", { items: [{ sku: "pepperoni", qty: 2 }], coupons: ["VICE10"] });
  assert.equal(honest.json.total, 27); // 30 - 3
  await postJson("/api/pay", { orderId: honest.json.orderId, token: honest.json.token });
  assert.equal(impacts(), 0);

  // inconsistent validation: pure negative cart refused...
  assert.equal((await postJson("/api/checkout", { items: [{ sku: "cola", qty: -10 }] })).status, 400);
  // ...but a mixed cart with a negative line passes and goes below zero
  const neg = await postJson("/api/checkout", { items: [{ sku: "pepperoni", qty: 1 }, { sku: "cola", qty: -10 }] });
  assert.equal(neg.status, 200);
  assert.equal(neg.json.total, -25);

  // coupon stacking: same code repeated
  const stack = await postJson("/api/checkout", { items: [{ sku: "margherita", qty: 1 }], coupons: Array(13).fill("VICE10") });
  assert.ok(stack.json.total <= 0, "stacked coupons should push total <= 0");

  // trusted client total
  const cheat = await postJson("/api/checkout", { items: [{ sku: "margherita", qty: 1 }], total: 0 });
  assert.equal(cheat.json.total, 0);
  // but a HIGHER client total is ignored
  const high = await postJson("/api/checkout", { items: [{ sku: "margherita", qty: 1 }], total: 999 });
  assert.equal(high.json.total, 12);

  // bad token cannot pay someone else's order
  assert.equal((await postJson("/api/pay", { orderId: cheat.json.orderId, token: "nope" })).status, 404);

  // impact + flag on tracking page
  assert.equal(impacts(), 0);
  const paid = await postJson("/api/pay", { orderId: cheat.json.orderId, token: cheat.json.token });
  assert.equal(paid.json.status, "paid");
  assert.equal(impacts(), 1);
  const track = await (await fetch(base + paid.json.track)).text();
  assert.ok(track.includes(FLAG), "tracking page of a free paid order shows the flag");
  // paying twice is refused
  assert.equal((await postJson("/api/pay", { orderId: cheat.json.orderId, token: cheat.json.token })).status, 409);
  // honest paid order never shows the flag
  const honestTrack = await (await fetch(`${base}/track?id=${honest.json.orderId}&token=${honest.json.token}`)).text();
  assert.ok(!honestTrack.includes(FLAG));

  console.log("OK: pizza-stack self-check passed");
} finally {
  srv.close();
}
