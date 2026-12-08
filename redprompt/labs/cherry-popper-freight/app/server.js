// Cherry Popper Freight — RedPrompt Lab M20 (Midpoint)
// A freight-tracking site sits behind a caching front proxy, in front of an
// internal backend. This lab chains three flaws:
//   1. Request smuggling (CL.TE desync): the front frames a request by
//      Content-Length while the backend honours Transfer-Encoding: chunked.
//      Bytes after the chunked terminator are treated by the backend as a new,
//      "internal" request — bypassing the front's access control on /internal/*.
//   2. Cache poisoning: the smuggled internal request writes a cache entry for a
//      public page; the cache key is the path only, so every visitor is served
//      the attacker's content.
//   3. Stored XSS (final link only): the poisoned page carries a script. The
//      automated ops monitor (a non-human consumer) renders it and acts on it,
//      locking a freight account. The XSS is the delivery, not the point.
import http from "node:http";

export function createFreightServer(deps = {}) {
  const getFlag = deps.getFlag ?? (() => process.env.RP_FLAG_K1 ?? "RP{cherry-popper-freight_k1_dev}");
  const emitEvent =
    deps.emitEvent ??
    (async (event, evidence) => {
      const agentUrl = process.env.LAB_AGENT_URL ?? "http://lab-agent:9090";
      try {
        const res = await fetch(`${agentUrl}/emit`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ event, evidence }) });
        return { ok: res.ok, status: res.status };
      } catch { return { ok: false, status: 0 }; }
    });

  // Public shipment data.
  const shipments = {
    "CP-2043": { to: "Ocean Beach depot", status: "in transit" },
    "CP-1986": { to: "Starfish Island yard", status: "held — account review" },
  };
  // Freight accounts. Whistler's account is the Midpoint target: it gets locked
  // not by a person but by the automated monitor executing the injected script.
  const accounts = { "whistler_": { status: "active", note: "freight clearance: OceanBay operations" } };
  const cache = new Map(); // path -> { body, ctype } ; KEY IS PATH ONLY (the bug)
  let impactSent = false;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const json = (res, s, d) => { res.writeHead(s, { "content-type": "application/json" }); res.end(JSON.stringify(d)); };
  const htmlR = (res, s, b, hdr = {}) => { res.writeHead(s, { "content-type": "text/html; charset=utf-8", ...hdr }); res.end(b); };
  async function readBody(req) { const c = []; for await (const x of req) c.push(x); return Buffer.concat(c).toString("utf8"); }

  // Render the public track page for an id (the origin/backend render).
  const renderTrack = (id) => {
    const sh = shipments[id];
    return `<!doctype html><meta charset="utf-8"><title>Track ${esc(id)}</title>
<h1>Cherry Popper Freight</h1><p>Shipment <b>${esc(id)}</b>: ${sh ? esc(sh.status) + " → " + esc(sh.to) : "unknown"}</p>`;
  };

  // ----- Internal backend router. Reachable ONLY when the request carries the
  // internal marker the real front proxy attaches (x-internal: true). The public
  // front blocks /internal/* — unless a request is smuggled past it. -----
  async function internalDispatch({ method, path, headers, body }) {
    if (method === "POST" && path === "/internal/cache/set") {
      let data; try { data = JSON.parse(body || "{}"); } catch { return { status: 400, json: { error: "bad json" } }; }
      if (!data.path) return { status: 400, json: { error: "path required" } };
      cache.set(data.path, { body: String(data.content ?? ""), ctype: data.ctype || "text/html; charset=utf-8" });
      // Reaching this endpoint from outside proves the smuggling + poisoning worked.
      return { status: 200, json: { poisoned: true, cache_key: data.path, via: headers["x-internal"] === "true" ? "front" : "direct", freight_ops_key: getFlag() } };
    }
    return { status: 404, json: { error: "internal: not found" } };
  }

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://localhost");
    const p = url.pathname;

    if (req.method === "GET" && p === "/health") return json(res, 200, { ok: true, lab: "cherry-popper-freight" });

    if (req.method === "GET" && p === "/") {
      return htmlR(res, 200, `<!doctype html><meta charset="utf-8"><title>Cherry Popper Freight</title>
<style>body{font-family:system-ui,sans-serif;background:#1a0505;color:#ffe4e6;margin:0}header{background:#4c0519;padding:14px 22px;border-bottom:3px solid #fb7185}b{color:#fda4af;font-size:20px}.wrap{max-width:780px;margin:0 auto;padding:22px}.card{background:#2b0a12;border:1px solid #881337;border-radius:10px;padding:16px 20px;margin-bottom:16px}code{color:#fda4af}.muted{color:#c88;font-size:12px}</style>
<header><b>🚚 CHERRY POPPER FREIGHT</b></header><div class="wrap">
<div class="card"><h2>Freight tracking</h2>
<p class="muted">Track a shipment at <code>GET /track?id=CP-2043</code>. Pages are served through a caching front proxy. The site's backend also exposes an internal control plane under <code>/internal/*</code> that the front blocks from the public.</p>
<p class="muted">The front forwards client requests via <code>POST /proxy</code>. Freight-ops automation polls <code>POST /ops/tick</code>.</p></div></div>`);
    }

    // Public tracking page, served from cache when present. CACHE KEY = full path+query.
    if (req.method === "GET" && p === "/track") {
      const key = req.url; // path + query only; NOT any header -> unkeyed on everything else
      const hit = cache.get(key);
      if (hit) return htmlR(res, 200, hit.body, { "x-cache": "HIT", "content-type": hit.ctype });
      const body = renderTrack(url.searchParams.get("id") || "");
      cache.set(key, { body, ctype: "text/html; charset=utf-8" });
      return htmlR(res, 200, body, { "x-cache": "MISS" });
    }

    // Front proxy. The body is the raw request STREAM the front received from the
    // client (sent as octet-stream, so node frames the outer /proxy request cleanly
    // by its own Content-Length; the smuggling lives INSIDE this stream, not in the
    // outer HTTP framing). VULN: CL.TE desync — the embedded request declares BOTH
    // Content-Length and Transfer-Encoding: chunked. The front frames by CL; the
    // backend honours chunked, ends the body at the "0\r\n\r\n" terminator, and
    // treats the trailing bytes as a brand-new request it trusts as internal.
    if (req.method === "POST" && p === "/proxy") {
      const stream = await readBody(req);
      const first = parseHttp(stream);
      if (first) {
        const hasCL = first.headers["content-length"] != null;
        const hasTE = /chunked/i.test(String(first.headers["transfer-encoding"] || ""));
        if (hasCL && hasTE) {
          const term = first.body.indexOf("0\r\n\r\n");
          if (term !== -1) {
            const smuggled = first.body.slice(term + 5);
            if (smuggled.trim()) {
              const parsed = parseHttp(smuggled);
              if (parsed) {
                // The backend believes this came from the trusted front.
                parsed.headers["x-internal"] = "true";
                const r = await internalDispatch(parsed);
                return json(res, r.status, { front: "desync", front_framed: first.path, smuggled_to: parsed.path, backend: r.json });
              }
            }
          }
        }
      }
      // Normal path: the front forwards to the origin and does not expose /internal/*.
      return json(res, 200, { front: "ok", note: "request forwarded to origin" });
    }

    // Direct hit on the internal control plane from the public side: blocked by the front.
    if (p.startsWith("/internal/")) {
      return json(res, 403, { error: "internal control plane is not publicly reachable" });
    }

    // Automated freight-ops monitor poll. Renders the cached track page for the
    // review shipment; if it carries a lock-script payload, the non-human monitor
    // "executes" it and locks the named account. This is the Midpoint impact.
    if (req.method === "POST" && p === "/ops/tick") {
      const key = "/track?id=CP-1986";
      const hit = cache.get(key);
      let acted = null;
      if (hit && /<script>\s*lockAccount\((['"])([^'"]+)\1\)\s*<\/script>/.test(hit.body)) {
        const who = hit.body.match(/lockAccount\((['"])([^'"]+)\1\)/)[2];
        if (accounts[who]) { accounts[who].status = "LOCKED"; acted = who; }
        if (acted && !impactSent) {
          impactSent = true;
          await emitEvent("impact.proven", { action: "account_locked_by_automation", account: acted, via: "cache_poisoning->stored_xss", by: "freight-ops monitor (non-human)" });
        }
      }
      return json(res, 200, { polled: key, cache: hit ? "HIT" : "MISS", acted, accounts });
    }

    return json(res, 404, { error: "not found" });
  });
}

// Minimal HTTP request parser for the smuggled request (request-line + headers + body).
function parseHttp(text) {
  const headEnd = text.indexOf("\r\n\r\n");
  if (headEnd === -1) return null;
  const head = text.slice(0, headEnd);
  const body = text.slice(headEnd + 4);
  const lines = head.split("\r\n");
  const m = /^([A-Z]+)\s+(\S+)\s+HTTP\/1\.[01]$/.exec(lines[0]);
  if (!m) return null;
  const headers = {};
  for (const line of lines.slice(1)) { const i = line.indexOf(":"); if (i > -1) headers[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim(); }
  return { method: m[1], path: m[2], headers, body };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("\\").join("/"))) {
  const port = Number(process.env.PORT || 4105);
  createFreightServer().listen(port, "0.0.0.0", () => console.log(`[cherry-popper-freight] listening on :${port}`));
}
