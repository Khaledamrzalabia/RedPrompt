// Pizza Stack Online — RedPrompt Lab L8
// Real pizza-ordering site: menu, cart, coupons, checkout, payment, tracking.
// Vulnerability: Business Logic flaws in the order pipeline.
//   * Quantity validation is incomplete: a cart made ONLY of negative lines is
//     rejected, but a mixed cart (to "support swaps/returns") accepts negative
//     quantities, which subtract from the total.
//   * Coupons are applied per array entry with no single-use / idempotency
//     check, so the same code stacks.
//   * The client-sent `total` is trusted when it is lower than the server's
//     figure ("price-match guarantee" — never finished).
// Impact: an order with a total <= 0 that still contains real pizza gets paid
// and "delivered"; the server emits impact.proven.
import http from "node:http";
import crypto from "node:crypto";

export function createPizzaServer(deps = {}) {
  const getFlag = deps.getFlag ?? (() => process.env.RP_FLAG_K1 ?? "RP{pizza-stack_k1_dev}");
  const emitEvent =
    deps.emitEvent ??
    (async (event, evidence) => {
      const agentUrl = process.env.LAB_AGENT_URL ?? "http://lab-agent:9090";
      try {
        const res = await fetch(`${agentUrl}/emit`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ event, evidence }),
        });
        return { ok: res.ok, status: res.status };
      } catch {
        return { ok: false, status: 0 };
      }
    });

  const MENU = [
    { sku: "margherita", name: "Margherita", price: 12, blurb: "Tomato, mozzarella, basil" },
    { sku: "pepperoni", name: "Vice Pepperoni", price: 15, blurb: "Double pepperoni, chili honey" },
    { sku: "hawaiian", name: "Ocean Drive Hawaiian", price: 16, blurb: "Ham, pineapple" },
    { sku: "garlic-knots", name: "Garlic Knots (6)", price: 6, blurb: "Butter, parsley" },
    { sku: "cola", name: "Cola 1L", price: 4, blurb: "Ice cold" },
  ];
  const bySku = new Map(MENU.map((m) => [m.sku, m]));
  const COUPONS = {
    VICE10: { kind: "percent", value: 10, label: "10% off your order" },
    WELCOME5: { kind: "flat", value: 5, label: "$5 off" },
  };
  const orders = new Map(); // id -> order
  let seq = 1000;
  let impactSent = false;

  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const htmlR = (res, s, b) => {
    res.writeHead(s, { "content-type": "text/html; charset=utf-8" });
    res.end(b);
  };
  const json = (res, s, d) => {
    res.writeHead(s, { "content-type": "application/json" });
    res.end(JSON.stringify(d));
  };
  async function readJson(req) {
    const c = [];
    for await (const x of req) c.push(x);
    try {
      return JSON.parse(Buffer.concat(c).toString("utf8") || "{}");
    } catch {
      return null;
    }
  }

  const layout = (title, inner) => `<!doctype html><html><head><meta charset="utf-8">
<title>${title} — Pizza Stack</title><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
 body{margin:0;font-family:'Segoe UI',system-ui,sans-serif;background:#fffaf2;color:#33200f}
 header{background:#c8102e;color:#fff;padding:14px 22px;display:flex;justify-content:space-between;align-items:center}
 header b{font-size:21px;letter-spacing:1px} header a{color:#fff;margin-left:14px;text-decoration:none;font-size:14px}
 .wrap{max-width:900px;margin:0 auto;padding:20px}
 .promo{background:#ffe9a8;border:1px dashed #c8102e;border-radius:10px;padding:10px 14px;margin-bottom:16px}
 .grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
 .card{background:#fff;border:1px solid #f0dcc0;border-radius:12px;padding:14px 16px}
 .btn{background:#c8102e;color:#fff;border:0;border-radius:8px;padding:8px 14px;cursor:pointer}
 input{padding:7px;border:1px solid #e3cfae;border-radius:6px} .muted{color:#8b6f55;font-size:13px}
 table{width:100%;border-collapse:collapse} td,th{padding:6px;border-bottom:1px solid #f1e4cf;text-align:left;font-size:14px}
 footer{color:#9c8670;font-size:12px;text-align:center;padding:20px}
</style></head><body>
<header><b>🍕 PIZZA STACK</b><nav><a href="/">Menu</a><a href="/track">Track order</a></nav></header>
<div class="wrap">${inner}</div><footer>Pizza Stack · Ocean Drive · open till 3am</footer></body></html>`;

  // ---- pricing (the vulnerable part) ----
  function priceOrder(body) {
    const items = Array.isArray(body.items) ? body.items : null;
    if (!items || items.length === 0 || items.length > 20) return { error: "Cart is empty or too large." };
    const lines = [];
    for (const it of items) {
      const m = bySku.get(String(it?.sku));
      if (!m) return { error: `Unknown item: ${esc(it?.sku)}` };
      const qty = Number(it?.qty);
      // Incomplete validation: integers only, zero not allowed — sign is checked later.
      if (!Number.isInteger(qty) || qty === 0 || Math.abs(qty) > 50) return { error: "Invalid quantity." };
      lines.push({ sku: m.sku, name: m.name, qty, unit: m.price, line: m.price * qty });
    }
    const hasPositive = lines.some((l) => l.qty > 0);
    // "Sometimes validates": carts made only of negatives are rejected, mixed carts are allowed (swaps/returns).
    if (!hasPositive) return { error: "Quantity must be positive." };

    let subtotal = lines.reduce((s, l) => s + l.line, 0);
    let total = subtotal;
    const applied = [];
    const codes = Array.isArray(body.coupons) ? body.coupons : body.coupon ? [body.coupon] : [];
    for (const raw of codes.slice(0, 30)) {
      const c = COUPONS[String(raw).toUpperCase()];
      if (!c) return { error: `Coupon ${esc(raw)} is not valid.` };
      // BUG: no check that this coupon was already applied to this cart/order.
      const off = c.kind === "percent" ? Math.round((subtotal * c.value) / 100) : c.value;
      total -= off;
      applied.push({ code: String(raw).toUpperCase(), off });
    }
    // BUG: client-supplied total is trusted if it is lower ("price-match guarantee").
    const clientTotal = body.total === undefined ? null : Number(body.total);
    let source = "server";
    if (clientTotal !== null && Number.isFinite(clientTotal) && clientTotal < total) {
      total = clientTotal;
      source = "client";
    }
    return { lines, subtotal, total, applied, source };
  }

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://localhost");
    const p = url.pathname;

    if (req.method === "GET" && p === "/health") return json(res, 200, { ok: true, lab: "pizza-stack" });

    if (req.method === "GET" && p === "/api/menu") return json(res, 200, { items: MENU, coupons: Object.keys(COUPONS).slice(0, 1) });

    if (req.method === "POST" && p === "/api/checkout") {
      const body = await readJson(req);
      if (!body) return json(res, 400, { error: "Bad JSON." });
      const priced = priceOrder(body);
      if (priced.error) return json(res, 400, { error: priced.error });
      const id = String(++seq);
      const order = {
        id,
        token: crypto.randomBytes(6).toString("hex"),
        lines: priced.lines,
        subtotal: priced.subtotal,
        coupons: priced.applied,
        total: priced.total,
        totalSource: priced.source,
        status: "pending",
        created: new Date().toISOString(),
      };
      orders.set(id, order);
      return json(res, 200, { orderId: id, token: order.token, total: order.total, status: order.status });
    }

    if (req.method === "POST" && p === "/api/pay") {
      const body = await readJson(req);
      const o = body && orders.get(String(body.orderId));
      if (!o || o.token !== String(body.token)) return json(res, 404, { error: "Order not found." });
      if (o.status !== "pending") return json(res, 409, { error: "Order already processed." });
      // Payment gateway is a stub: positive totals "charge" the demo card, zero/negative skip it entirely.
      o.status = "paid";
      o.paidAt = new Date().toISOString();
      const realFood = o.lines.some((l) => l.qty > 0);
      if (o.total <= 0 && realFood && !impactSent) {
        impactSent = true;
        await emitEvent("impact.proven", { orderId: o.id, total: o.total, subtotal: o.subtotal, source: o.totalSource });
      }
      return json(res, 200, { ok: true, status: o.status, track: `/track?id=${o.id}&token=${o.token}` });
    }

    if (req.method === "GET" && p === "/") {
      const items = MENU.map(
        (m) => `<div class="card"><b>${esc(m.name)}</b><div class="muted">${esc(m.blurb)}</div>
          <p><b>$${m.price}</b> · <input type="number" id="q-${m.sku}" value="1" min="1" style="width:56px"> <button class="btn" onclick="add('${m.sku}')">Add</button></p></div>`
      ).join("");
      return htmlR(
        res,
        200,
        layout(
          "Menu",
          `<div class="promo">🎉 Launch week: use code <b>VICE10</b> for 10% off. One per customer!</div>
           <div class="grid">${items}</div>
           <div class="card" style="margin-top:14px"><h3>Your cart</h3><table id="cart"><tr><td class="muted">Empty</td></tr></table>
           <p>Coupon: <input id="coupon" placeholder="CODE" style="width:110px"> <button class="btn" onclick="checkout()">Checkout</button></p>
           <p class="muted" id="msg"></p></div>
<script>
var cart = [];
var PRICES = ${JSON.stringify(Object.fromEntries(MENU.map((m) => [m.sku, m.price])))};
function render(){var t=document.getElementById('cart');if(!cart.length){t.innerHTML='<tr><td class="muted">Empty</td></tr>';return}
 var sum=0;t.innerHTML=cart.map(function(l){sum+=PRICES[l.sku]*l.qty;return '<tr><td>'+l.sku+'</td><td>x'+l.qty+'</td><td>$'+PRICES[l.sku]*l.qty+'</td></tr>'}).join('')+'<tr><th colspan=2>Total</th><th>$'+sum+'</th></tr>'}
function add(sku){var q=parseInt(document.getElementById('q-'+sku).value,10)||1;cart.push({sku:sku,qty:q});render()}
function total(){return cart.reduce(function(s,l){return s+PRICES[l.sku]*l.qty},0)}
function checkout(){var c=document.getElementById('coupon').value.trim();
 var body={items:cart,total:total()};if(c)body.coupons=[c];
 fetch('/api/checkout',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}).then(function(r){return r.json()}).then(function(d){
  if(d.error){document.getElementById('msg').textContent=d.error;return}
  document.getElementById('msg').textContent='Order #'+d.orderId+' total $'+d.total+' — paying…';
  return fetch('/api/pay',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({orderId:d.orderId,token:d.token})}).then(function(r){return r.json()}).then(function(p){location=p.track})})}
</script>`
        )
      );
    }

    if (req.method === "GET" && p === "/track") {
      const o = orders.get(url.searchParams.get("id") ?? "");
      if (!o || o.token !== (url.searchParams.get("token") ?? ""))
        return htmlR(
          res,
          200,
          layout(
            "Track order",
            `<div class="card"><h2>Track your order</h2><form method="get"><input name="id" placeholder="Order #"> <input name="token" placeholder="Token"> <button class="btn">Track</button></form></div>`
          )
        );
      const rows = o.lines.map((l) => `<tr><td>${esc(l.name)}</td><td>x${l.qty}</td><td>$${l.line}</td></tr>`).join("");
      const free = o.status === "paid" && o.total <= 0 && o.lines.some((l) => l.qty > 0);
      return htmlR(
        res,
        200,
        layout(
          "Order",
          `<div class="card"><h2>Order #${esc(o.id)} — ${esc(o.status.toUpperCase())}</h2>
           <table>${rows}<tr><th colspan=2>Total charged</th><th>$${o.total}</th></tr></table>
           ${o.coupons.length ? `<p class="muted">Coupons: ${o.coupons.map((c) => esc(c.code)).join(", ")}</p>` : ""}
           ${free ? `<p><b>🛵 Out for delivery!</b></p><p class="muted">Finance note: zero-value order auto-approved — audit ref <code>${esc(getFlag())}</code></p>` : o.status === "paid" ? "<p><b>🛵 Out for delivery!</b></p>" : ""}</div>`
        )
      );
    }

    return htmlR(res, 404, layout("Not found", "<p>404 — this slice doesn't exist.</p>"));
  });
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("\\").join("/"))) {
  const port = Number(process.env.PORT || 8080);
  createPizzaServer().listen(port, "0.0.0.0", () => console.log(`[pizza-stack] listening on :${port}`));
}
