// VCPR Radio — RedPrompt Lab M16
// Vice City Public Radio's listener API. A small GraphQL-style endpoint powers
// the station app. Access to a sealed call recording is protected by a 4-digit
// caller PIN, and the station rate-limits PIN checks to stop brute force.
// Vulnerability: the rate limit counts HTTP requests, not resolver calls. One
// request may carry many operations (query batching) or many aliased fields
// (aliasing); either way, thousands of checkPin() calls ride inside a single
// request and the limit never fires. The 4-digit PIN falls in one request.
import http from "node:http";
import crypto from "node:crypto";

export function createRadioServer(deps = {}) {
  const getFlag = deps.getFlag ?? (() => process.env.RP_FLAG_K1 ?? "RP{vcpr-radio_k1_dev}");
  const emitEvent =
    deps.emitEvent ??
    (async (event, evidence) => {
      const agentUrl = process.env.LAB_AGENT_URL ?? "http://lab-agent:9090";
      try {
        const res = await fetch(`${agentUrl}/emit`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ event, evidence }) });
        return { ok: res.ok, status: res.status };
      } catch { return { ok: false, status: 0 }; }
    });

  // The sealed PIN (4 digits). Random per instance; nothing leaks it.
  const PIN = String(crypto.randomInt(0, 10000)).padStart(4, "0");
  // Whistler's last call — the sealed record behind the PIN.
  const SEALED = {
    callId: "VCPR-1986-W",
    transcript: "whistler_: 'if anyone hears this, the city's decisions aren't ours anymore — it's the Core.' [line dropped]",
  };
  let impactSent = false;

  // Per-client rate limit: at most 5 HTTP requests per 60s to /graphql.
  const RATE_MAX = 5, RATE_WINDOW = 60_000;
  const hits = []; // timestamps

  const json = (res, s, d, hd = {}) => { res.writeHead(s, { "content-type": "application/json", ...hd }); res.end(JSON.stringify(d)); };
  const htmlR = (res, s, b) => { res.writeHead(s, { "content-type": "text/html; charset=utf-8" }); res.end(b); };
  async function readBody(req) { const c = []; for await (const x of req) c.push(x); return Buffer.concat(c).toString("utf8"); }

  // Minimal resolver for this schema only. Supports:
  //   station { name frequency }
  //   <alias>: checkPin(pin: "NNNN") { ok transcript }
  // A query string may contain many checkPin fields (aliasing); the POST body
  // may be a single op or an array of ops (batching). Both are honoured.
  function runQuery(query) {
    const data = {};
    if (/station\s*\{/.test(query)) data.station = { name: "VCPR", frequency: "107.7 FM" };
    // Grab every checkPin(pin:"NNNN") occurrence with its (optional) alias.
    const re = /(?:([A-Za-z_][A-Za-z0-9_]*)\s*:\s*)?checkPin\s*\(\s*pin\s*:\s*"(\d{1,4})"\s*\)/g;
    let m, i = 0;
    while ((m = re.exec(query))) {
      const alias = m[1] || `checkPin${i === 0 ? "" : i}`;
      const guess = m[2];
      const ok = guess === PIN;
      data[alias] = ok
        ? { ok: true, callId: SEALED.callId, transcript: SEALED.transcript, station_key: getFlag() }
        : { ok: false, callId: null, transcript: null };
      i++;
    }
    return data;
  }

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://localhost");
    const p = url.pathname;

    if (req.method === "GET" && p === "/health") return json(res, 200, { ok: true, lab: "vcpr-radio" });

    if (req.method === "GET" && (p === "/" || p === "/graphql")) {
      return htmlR(res, 200, `<!doctype html><meta charset="utf-8"><title>VCPR Radio</title>
<style>body{font-family:system-ui,sans-serif;background:#0b132b;color:#e0fbfc;margin:0}header{background:#1c2541;padding:14px 22px;border-bottom:3px solid #5bc0be}b{color:#6fffe9;font-size:20px}.wrap{max-width:760px;margin:0 auto;padding:22px}.card{background:#172447;border:1px solid #3a506b;border-radius:10px;padding:16px 20px;margin-bottom:16px}code{color:#6fffe9}.muted{color:#8aa0c0;font-size:12px}</style>
<header><b>📻 VCPR 107.7</b></header><div class="wrap">
<div class="card"><h2>Vice City Public Radio — listener API</h2>
<p class="muted">The station app talks to a GraphQL endpoint at <code>POST /graphql</code> (JSON <code>{"query":"..."}</code>, or an array of such objects).</p>
<p class="muted">Public: <code>{ station { name frequency } }</code>.<br>
Sealed caller line: <code>{ checkPin(pin:"0000"){ ok transcript } }</code> — PIN-gated, and PIN checks are rate-limited.</p></div></div>`);
    }

    if (req.method === "POST" && p === "/graphql") {
      // Rate limit: one count per HTTP request (the flaw: not per resolver call).
      const now = Date.now();
      while (hits.length && now - hits[0] > RATE_WINDOW) hits.shift();
      if (hits.length >= RATE_MAX) return json(res, 429, { errors: [{ message: "rate limit exceeded: 5 requests/min" }] });
      hits.push(now);

      let body;
      try { body = JSON.parse(await readBody(req) || "{}"); } catch { return json(res, 400, { errors: [{ message: "invalid JSON" }] }); }
      const ops = Array.isArray(body) ? body : [body];
      const results = ops.map((op) => ({ data: runQuery(String(op.query || "")) }));

      // Did any resolver return the sealed record? If so, that is the disclosure.
      const leaked = results.some((r) => Object.values(r.data).some((v) => v && v.ok === true));
      if (leaked && !impactSent) {
        impactSent = true;
        await emitEvent("impact.proven", { action: "sealed_call_disclosed", callId: SEALED.callId, technique: ops.length > 1 ? "batching" : "aliasing" });
      }
      return json(res, 200, Array.isArray(body) ? results : results[0]);
    }

    return json(res, 404, { errors: [{ message: "not found" }] });
  });
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("\\").join("/"))) {
  const port = Number(process.env.PORT || 4102);
  createRadioServer().listen(port, "0.0.0.0", () => console.log(`[vcpr-radio] listening on :${port}`));
}
