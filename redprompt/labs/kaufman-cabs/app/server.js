// Kaufman Cabs — RedPrompt Lab M15
// The Kaufman Cabs dispatch portal. Driver and dispatcher apps authenticate with
// JSON Web Tokens signed RS256 by the fleet identity service. The RSA public key
// is published at /jwks.json so services can verify tokens.
// Vulnerability: JWT algorithm confusion (RS256 -> HS256). The token verifier
// trusts the `alg` header. For HS256 it HMACs the signing input with the RSA
// PUBLIC key bytes as the shared secret — which the attacker also has. A forged
// HS256 token with an elevated role therefore verifies.
import http from "node:http";
import crypto from "node:crypto";

const b64u = (b) => Buffer.from(b).toString("base64url");
const b64uJson = (o) => b64u(JSON.stringify(o));
const dec = (s) => Buffer.from(String(s), "base64url").toString("utf8");

export function createCabsServer(deps = {}) {
  const getFlag = deps.getFlag ?? (() => process.env.RP_FLAG_K1 ?? "RP{kaufman-cabs_k1_dev}");
  const emitEvent =
    deps.emitEvent ??
    (async (event, evidence) => {
      const agentUrl = process.env.LAB_AGENT_URL ?? "http://lab-agent:9090";
      try {
        const res = await fetch(`${agentUrl}/emit`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ event, evidence }) });
        return { ok: res.ok, status: res.status };
      } catch { return { ok: false, status: 0 }; }
    });

  // Fleet identity keypair. Private key never leaves the server; public key is published.
  const { publicKey: PUB_PEM, privateKey: PRIV_PEM } = crypto.generateKeyPairSync("rsa", {
    modulusLength: 2048,
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  });

  const DRIVER = { id: "driver-77", name: "Deon", role: "driver" };

  const trips = [
    { id: "T-2201", fare: 42, note: "Ocean Beach -> Starfish, late pickup" },
    { id: "T-2202", fare: 18, note: "VCPD impound -> Downtown" },
  ];
  // Story artifact: Whistler's last recorded trips, visible to fleet admins only.
  const whistlerTrips = [
    { id: "T-1986W", fare: 0, note: "whistler_: VCPD HQ -> Starfish Bridge control, fare waived by OceanBay" },
    { id: "T-1986X", fare: 0, note: "whistler_: last trip, destination not logged — 'automated review'" },
  ];
  let dispatchImpactSent = false;

  const signRS256 = (payload) => {
    const head = b64uJson({ alg: "RS256", typ: "JWT" });
    const body = b64uJson(payload);
    const sig = crypto.sign("RSA-SHA256", Buffer.from(`${head}.${body}`), PRIV_PEM).toString("base64url");
    return `${head}.${body}.${sig}`;
  };

  // VULN: algorithm chosen from the token header; HS256 keyed with the PUBLIC pem.
  const verify = (token) => {
    const parts = String(token).split(".");
    if (parts.length !== 3) return null;
    const [h, p, s] = parts;
    let header;
    try { header = JSON.parse(dec(h)); } catch { return null; }
    const signingInput = `${h}.${p}`;
    if (header.alg === "RS256") {
      const ok = crypto.verify("RSA-SHA256", Buffer.from(signingInput), PUB_PEM, Buffer.from(s, "base64url"));
      if (!ok) return null;
    } else if (header.alg === "HS256") {
      // BUG: the verifier reuses the published RSA public key as an HMAC secret.
      const expected = crypto.createHmac("sha256", PUB_PEM).update(signingInput).digest("base64url");
      const a = Buffer.from(s), b = Buffer.from(expected);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    } else {
      return null;
    }
    try { return JSON.parse(dec(p)); } catch { return null; }
  };

  const esc = (x) => String(x).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const htmlR = (res, s, b, hd = {}) => { res.writeHead(s, { "content-type": "text/html; charset=utf-8", ...hd }); res.end(b); };
  const json = (res, s, d, hd = {}) => { res.writeHead(s, { "content-type": "application/json", ...hd }); res.end(JSON.stringify(d)); };
  async function readBody(req) { const c = []; for await (const x of req) c.push(x); return Buffer.concat(c).toString("utf8"); }
  const bearer = (req) => verify(String(req.headers.authorization || "").replace(/^Bearer /i, ""));

  const layout = (t, inner) => `<!doctype html><html><head><meta charset="utf-8"><title>${t} — Kaufman Cabs</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><style>
 body{margin:0;font-family:system-ui,sans-serif;background:#111827;color:#fde68a}header{background:#1f2937;border-bottom:3px solid #f59e0b;padding:14px 22px}header b{color:#fbbf24;font-size:20px;letter-spacing:2px}
 .wrap{max-width:780px;margin:0 auto;padding:22px}.card{background:#1b2431;border:1px solid #374151;border-radius:10px;padding:16px 20px;margin-bottom:16px}
 code{color:#fcd34d;word-break:break-all}.muted{color:#9ca3af;font-size:12px}footer{color:#6b7280;font-size:11px;text-align:center;padding:20px}
</style></head><body><header><b>🚕 KAUFMAN CABS</b></header><div class="wrap">${inner}</div><footer>Kaufman Cabs Dispatch · Vice Point</footer></body></html>`;

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://localhost");
    const p = url.pathname;

    if (req.method === "GET" && p === "/health") return json(res, 200, { ok: true, lab: "kaufman-cabs" });

    if (req.method === "GET" && p === "/") {
      return htmlR(res, 200, layout("Home", `<div class="card"><h2>Kaufman Cabs dispatch portal</h2>
        <p class="muted">Drivers and dispatchers sign in with fleet JWTs (RS256). Services verify tokens with the fleet public key published at <code>/jwks.json</code>.</p>
        <p class="muted">Driver sign-in: <code>POST /login</code> (demo driver: driver-77). Fleet admin console: <code>GET /api/fleet/admin</code>. Dispatch a cab: <code>POST /api/dispatch</code>.</p></div>`));
    }

    // Published public key (JWKS-style, PEM for simplicity).
    if (req.method === "GET" && p === "/jwks.json") {
      return json(res, 200, { kty: "RSA", alg: "RS256", use: "sig", pem: PUB_PEM });
    }

    // Driver login: hands out a real RS256 token with role=driver.
    if (req.method === "POST" && p === "/login") {
      const token = signRS256({ sub: DRIVER.id, name: DRIVER.name, role: DRIVER.role, iat: Math.floor(Date.now() / 1000) });
      return json(res, 200, { access_token: token, token_type: "Bearer", role: DRIVER.role });
    }

    // Fleet admin console — needs role dispatcher or admin.
    if (req.method === "GET" && p === "/api/fleet/admin") {
      const claims = bearer(req);
      if (!claims) return json(res, 401, { error: "valid fleet JWT required" });
      if (!["dispatcher", "admin"].includes(claims.role)) return json(res, 403, { error: "fleet admin role required", your_role: claims.role });
      return json(res, 200, { console: "fleet-admin", fleet_key: getFlag(), recent_trips: trips, whistler_trips: whistlerTrips });
    }

    // Dispatch a cab — the impact. Admin/dispatcher only.
    if (req.method === "POST" && p === "/api/dispatch") {
      const claims = bearer(req);
      if (!claims) return json(res, 401, { error: "valid fleet JWT required" });
      if (!["dispatcher", "admin"].includes(claims.role)) return json(res, 403, { error: "fleet admin role required", your_role: claims.role });
      if (!dispatchImpactSent) {
        dispatchImpactSent = true;
        await emitEvent("impact.proven", { action: "cab_dispatched", as: claims.sub, role: claims.role, alg_confusion: true });
      }
      return json(res, 200, { dispatched: true, vehicle: "fast cab", to: "player" });
    }

    return htmlR(res, 404, layout("Not found", "<p>404 — off duty.</p>"));
  });
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("\\").join("/"))) {
  const port = Number(process.env.PORT || 4101);
  createCabsServer().listen(port, "0.0.0.0", () => console.log(`[kaufman-cabs] listening on :${port}`));
}
