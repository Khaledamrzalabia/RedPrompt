// Sunshine Autos Auction — RedPrompt Lab M24 (Chapter 3, the mainland)
// The city's rare-car auction house. Two server-side flaws:
//   1. Mass assignment (k1): the account-update endpoint merges the whole request
//      body into the account record, so a client can set fields it was never meant
//      to — including dealerVerified, which unlocks the dealer-only VIP auction and
//      its reserve key.
//   2. Race condition (k2): claiming the one-of-one "Sunshine Special" checks the
//      stock, then (after an async gap) decrements it. Concurrent claims all pass
//      the check before any decrement, so the single unit is "sold" many times —
//      a classic time-of-check/time-of-use oversell.
import http from "node:http";

export function createAuctionServer(deps = {}) {
  const getFlag = deps.getFlag ?? (() => process.env.RP_FLAG_K1 ?? "RP{sunshine-autos-auction_k1_dev}");
  const emitEvent =
    deps.emitEvent ??
    (async (event, evidence) => {
      const agentUrl = process.env.LAB_AGENT_URL ?? "http://lab-agent:9090";
      try {
        const res = await fetch(`${agentUrl}/emit`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ event, evidence }) });
        return { ok: res.ok, status: res.status };
      } catch { return { ok: false, status: 0 }; }
    });

  // Single-player account. Only name/email are meant to be editable.
  const account = { id: "bidder-7731", name: "Guest Bidder", email: "guest@vice.auto", tier: "bidder", dealerVerified: false };
  // The one-of-one rare car. Exactly one unit exists.
  const rareCar = { id: "sunshine-special", title: "Sunshine Special (1-of-1 Hotring)", stock: 1 };
  const winners = []; // every successful claim; more than one proves the oversell race
  let impactSent = false;

  // The async gap between the stock check and the decrement — the race window.
  const CLAIM_GAP_MS = Number(process.env.RP_CLAIM_GAP_MS || 25);

  const json = (res, s, d) => { res.writeHead(s, { "content-type": "application/json" }); res.end(JSON.stringify(d)); };
  const htmlR = (res, s, b) => { res.writeHead(s, { "content-type": "text/html; charset=utf-8" }); res.end(b); };
  async function readBody(req) { const c = []; for await (const x of req) c.push(x); return Buffer.concat(c).toString("utf8"); }
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://localhost");
    const p = url.pathname;

    if (req.method === "GET" && p === "/health") return json(res, 200, { ok: true, lab: "sunshine-autos-auction" });

    if (req.method === "GET" && p === "/") {
      return htmlR(res, 200, `<!doctype html><meta charset="utf-8"><title>Sunshine Autos Auction</title>
<style>body{font-family:system-ui,sans-serif;background:#1a1203;color:#fef3c7;margin:0}header{background:#4d3908;padding:14px 22px;border-bottom:3px solid #fbbf24}b{color:#fde68a;font-size:20px}.wrap{max-width:820px;margin:0 auto;padding:22px}.card{background:#2b2006;border:1px solid #a16207;border-radius:10px;padding:16px 20px;margin-bottom:16px}code{color:#fde68a}.muted{color:#c8a84a;font-size:12px}</style>
<header><b>🏎️ SUNSHINE AUTOS AUCTION</b></header><div class="wrap">
<div class="card"><h2>Your bidder account</h2>
<p class="muted">View it at <code>GET /account</code>, edit your details at <code>PATCH /account</code> (JSON body).</p></div>
<div class="card"><h3>VIP auction (dealers only)</h3>
<p class="muted">Verified dealers see the reserve listing at <code>GET /auction/vip</code> and claim lots at <code>POST /auction/claim</code> with JSON <code>{"itemId":"sunshine-special"}</code>. Tonight's headline lot is a one-of-one.</p></div></div>`);
    }

    if (req.method === "GET" && p === "/account") return json(res, 200, { account });

    // VULN (mass assignment): the whole body is merged into the account record,
    // so dealerVerified / tier / anything can be set by the client.
    if ((req.method === "PATCH" || req.method === "POST") && p === "/account") {
      let data; try { data = JSON.parse((await readBody(req)) || "{}"); } catch { return json(res, 400, { error: "bad json" }); }
      Object.assign(account, data); // no field allow-list
      return json(res, 200, { account, updated: Object.keys(data) });
    }

    // Dealer-only VIP listing. Verified dealers get the reserve key (the flag).
    if (req.method === "GET" && p === "/auction/vip") {
      if (!account.dealerVerified) return json(res, 403, { error: "dealer verification required" });
      return json(res, 200, { lot: rareCar, reserve_key: getFlag() });
    }

    // VULN (race condition): check stock, then yield, then decrement. Concurrent
    // claims all see stock > 0 before any of them decrements it.
    if (req.method === "POST" && p === "/auction/claim") {
      let data; try { data = JSON.parse((await readBody(req)) || "{}"); } catch { return json(res, 400, { error: "bad json" }); }
      if (!account.dealerVerified) return json(res, 403, { error: "dealer verification required" });
      if (data.itemId !== rareCar.id) return json(res, 404, { error: "unknown lot" });

      if (rareCar.stock <= 0) {
        // Only reached once the window has closed; the oversell already happened.
        return json(res, 409, { error: "sold out", stock: rareCar.stock });
      }
      // --- time-of-check ---
      const seen = rareCar.stock; // > 0
      await sleep(CLAIM_GAP_MS); // the race window
      // --- time-of-use ---
      rareCar.stock -= 1;
      winners.push({ at: Date.now(), sawStock: seen });
      const winnerNumber = winners.length;

      if (winners.length > 1 && !impactSent) {
        impactSent = true;
        await emitEvent("impact.proven", { action: "oversold_one_of_one_via_race", lot: rareCar.id, winners: winners.length, stock_after: rareCar.stock });
      }
      return json(res, 200, { claimed: true, lot: rareCar.id, winner_number: winnerNumber, stock_after: rareCar.stock });
    }

    return json(res, 404, { error: "not found" });
  });
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("\\").join("/"))) {
  const port = Number(process.env.PORT || 4109);
  createAuctionServer().listen(port, "0.0.0.0", () => console.log(`[sunshine-autos-auction] listening on :${port}`));
}
