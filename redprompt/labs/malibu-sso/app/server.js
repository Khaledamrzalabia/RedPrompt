// Malibu SSO — RedPrompt Lab M14
// OceanBay's single-sign-on service for the Malibu Club casino portal and staff
// apps. Issues OAuth 2.0 authorization codes and access tokens.
// Vulnerabilities:
//   1. redirect_uri validation uses startsWith() on the registered prefix, so a
//      look-alike host (casino.malibu-club.vc.<attacker>) passes. The SSO will
//      deliver an authorization code to an unregistered redirect target.
//   2. The authorization server grants whatever `scope` the client asks for,
//      without checking the signed-in user's entitlement. A plain employee can
//      mint a token with the privileged `casino:vault` scope and read the vault.
import http from "node:http";
import crypto from "node:crypto";

export function createMalibuServer(deps = {}) {
  const getFlag = deps.getFlag ?? (() => process.env.RP_FLAG_K1 ?? "RP{malibu-sso_k1_dev}");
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

  const CLIENT = { id: "casino-portal", secret: "cp_" + crypto.randomBytes(8).toString("hex"), redirect: "https://casino.malibu-club.vc/cb" };
  // Published so the portal (and the player, via recon) can complete the flow.
  const users = {
    "d.ward@oceanbay.systems": { password: "malibu77", name: "D. Ward", role: "employee" },
  };
  const codes = new Map(); // code -> { user, scope, redirect_uri, client_id }
  const tokens = new Map(); // token -> { user, scope }
  const linkedManagers = new Set();
  let redirectImpactSent = false;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const htmlR = (res, s, b, h = {}) => { res.writeHead(s, { "content-type": "text/html; charset=utf-8", ...h }); res.end(b); };
  const json = (res, s, d, h = {}) => { res.writeHead(s, { "content-type": "application/json", ...h }); res.end(JSON.stringify(d)); };
  async function readBody(req) { const c = []; for await (const x of req) c.push(x); return Buffer.concat(c).toString("utf8"); }
  const form = (s) => Object.fromEntries(new URLSearchParams(s));
  function cookies(h = "") { const o = {}; for (const part of String(h).split(";")) { const i = part.indexOf("="); if (i > -1) o[part.slice(0, i).trim()] = part.slice(i + 1).trim(); } return o; }

  const SESSION_SECRET = crypto.randomBytes(32);
  const signSession = (user) => { const b = Buffer.from(JSON.stringify({ user })).toString("base64url"); return `${b}.${crypto.createHmac("sha256", SESSION_SECRET).update(b).digest("base64url")}`; };
  const readSession = (req) => {
    const raw = cookies(req.headers.cookie).sso; if (!raw) return null;
    const [b, m] = raw.split("."); if (!b || !m) return null;
    const good = crypto.createHmac("sha256", SESSION_SECRET).update(b).digest("base64url");
    const a = Buffer.from(m), g = Buffer.from(good);
    if (a.length !== g.length || !crypto.timingSafeEqual(a, g)) return null;
    try { const s = JSON.parse(Buffer.from(b, "base64url").toString("utf8")); return users[s.user] ? s.user : null; } catch { return null; }
  };

  // VULN 1: prefix check instead of exact match / host allow-list.
  const redirectAllowed = (uri) => String(uri).startsWith("https://casino.malibu-club.vc");
  // Lab scoring only: the TRUE registered redirect host.
  const registeredHost = "casino.malibu-club.vc";
  const hostOf = (uri) => { try { return new URL(uri).host; } catch { return ""; } };

  const layout = (title, inner) => `<!doctype html><html><head><meta charset="utf-8"><title>${title} — Malibu SSO</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><style>
 body{margin:0;font-family:system-ui,sans-serif;background:#1a0b2e;color:#f3e8ff}
 header{background:#2d1155;border-bottom:2px solid #c026d3;padding:14px 22px}header b{color:#f0abfc;font-size:20px;letter-spacing:1px}
 .wrap{max-width:760px;margin:0 auto;padding:22px}.card{background:#241042;border:1px solid #6b21a8;border-radius:10px;padding:16px 20px;margin-bottom:16px}
 .btn{background:#c026d3;color:#fff;border:0;border-radius:7px;padding:9px 16px;cursor:pointer}input{padding:8px;border:1px solid #6b21a8;border-radius:6px;background:#1a0b2e;color:#f3e8ff}
 .muted{color:#c4a3e8;font-size:12px}code{color:#f0abfc;word-break:break-all}footer{color:#7c5fa0;font-size:11px;text-align:center;padding:20px}
</style></head><body><header><b>🎰 MALIBU SSO</b></header><div class="wrap">${inner}</div>
<footer>OceanBay Identity · Malibu Club · Vice City</footer></body></html>`;

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://localhost");
    const p = url.pathname;
    const user = readSession(req);

    if (req.method === "GET" && p === "/health") return json(res, 200, { ok: true, lab: "malibu-sso" });

    if (req.method === "GET" && p === "/") {
      return htmlR(res, 200, layout("Home", `<div class="card"><h2>Malibu Club single sign-on</h2>
        <p class="muted">Staff identity for the casino portal and OceanBay apps. The casino portal starts the OAuth flow at <code>/oauth/authorize</code>.</p>
        <p>${user ? `Signed in as <code>${esc(user)}</code>. <a href="/logout" style="color:#f0abfc">Sign out</a>` : `<a href="/login" style="color:#f0abfc">Staff sign in</a>`}</p></div>
        <div class="card"><h3>Developer notes</h3><p class="muted">Client <code>${esc(CLIENT.id)}</code> · registered redirect <code>${esc(CLIENT.redirect)}</code><br>
        Flow: <code>GET /oauth/authorize?response_type=code&client_id=${esc(CLIENT.id)}&redirect_uri=&scope=&state=</code> then <code>POST /oauth/token</code>.</p></div>`));
    }

    if (req.method === "GET" && p === "/login") {
      const e = url.searchParams.get("e");
      return htmlR(res, 200, layout("Sign in", `<div class="card" style="max-width:380px"><h2>Staff sign in</h2>${e ? '<p style="color:#fca5a5">Invalid credentials.</p>' : ""}
        <form method="post" action="/login"><p><input name="email" placeholder="OceanBay email" style="width:92%"></p>
        <p><input name="password" type="password" placeholder="Password" style="width:92%"></p><button class="btn">Sign in</button></form>
        <p class="muted">Demo staff account: d.ward@oceanbay.systems / malibu77</p></div>`));
    }
    if (req.method === "POST" && p === "/login") {
      const b = form(await readBody(req)); const acc = users[String(b.email || "").toLowerCase()];
      if (!acc || acc.password !== String(b.password || "")) return htmlR(res, 302, "", { location: "/login?e=1" });
      return htmlR(res, 302, "", { location: "/", "set-cookie": `sso=${signSession(b.email.toLowerCase())}; Path=/; HttpOnly; SameSite=Lax` });
    }
    if (req.method === "GET" && p === "/logout") return htmlR(res, 302, "", { location: "/", "set-cookie": "sso=; Path=/; Max-Age=0" });

    // ---- OAuth authorize: issues a code. Flawed redirect check; grants any scope. ----
    if (req.method === "GET" && p === "/oauth/authorize") {
      if (!user) return htmlR(res, 302, "", { location: "/login" });
      const client_id = url.searchParams.get("client_id");
      const redirect_uri = url.searchParams.get("redirect_uri") || CLIENT.redirect;
      const scope = url.searchParams.get("scope") || "profile";
      const state = url.searchParams.get("state") || "";
      if (client_id !== CLIENT.id) return json(res, 400, { error: "unknown client_id" });
      if (!redirectAllowed(redirect_uri)) return json(res, 400, { error: "redirect_uri not allowed" });
      const code = "ac_" + crypto.randomBytes(16).toString("hex");
      // VULN 2: scope is taken from the request, never checked against the user.
      codes.set(code, { user, scope, redirect_uri, client_id });
      // Lab scoring: a code delivered to a host other than the registered one is the redirect_uri bypass.
      if (hostOf(redirect_uri) !== registeredHost && !redirectImpactSent) {
        redirectImpactSent = true;
        await emitEvent("impact.proven", { action: "oauth_redirect_uri_bypass", redirect_uri, host: hostOf(redirect_uri), registered: registeredHost });
      }
      const sep = redirect_uri.includes("?") ? "&" : "?";
      return htmlR(res, 302, "", { location: `${redirect_uri}${sep}code=${code}&state=${encodeURIComponent(state)}` });
    }

    // ---- OAuth token exchange ----
    if (req.method === "POST" && p === "/oauth/token") {
      const b = form(await readBody(req));
      const rec = codes.get(String(b.code || ""));
      if (!rec) return json(res, 400, { error: "invalid_grant" });
      if (b.client_id !== CLIENT.id || b.client_secret !== CLIENT.secret) return json(res, 401, { error: "invalid_client" });
      codes.delete(b.code);
      const token = "at_" + crypto.randomBytes(20).toString("hex");
      tokens.set(token, { user: rec.user, scope: rec.scope });
      return json(res, 200, { access_token: token, token_type: "Bearer", scope: rec.scope });
    }

    const bearer = () => { const t = tokens.get(String(req.headers.authorization || "").replace(/^Bearer /i, "")); return t || null; };

    // Any employee may discover the client secret from the portal's server-side config echo.
    if (req.method === "GET" && p === "/oauth/debug/client") {
      if (!user) return json(res, 401, { error: "sign in" });
      return json(res, 200, { client_id: CLIENT.id, client_secret: CLIENT.secret, registered_redirect: CLIENT.redirect, scopes_available: ["profile", "casino:vault", "manager"] });
    }

    // ---- Protected casino vault: needs a token carrying casino:vault scope ----
    if (req.method === "GET" && p === "/api/casino/vault") {
      const t = bearer();
      if (!t) return json(res, 401, { error: "Bearer token required" });
      if (!String(t.scope).split(/[ ,]+/).includes("casino:vault")) return json(res, 403, { error: "insufficient scope" });
      return json(res, 200, {
        vault: "Malibu Club nightly float",
        floor_key: getFlag(),
        note: "last audited by: whistler_ (OceanBay operations) — not reviewed since",
      });
    }

    // ---- Impact: link the signed-in account into the manager group with a manager-scoped token ----
    if (req.method === "POST" && p === "/api/account/link") {
      const t = bearer();
      if (!t) return json(res, 401, { error: "Bearer token required" });
      if (!String(t.scope).split(/[ ,]+/).includes("manager")) return json(res, 403, { error: "manager scope required" });
      linkedManagers.add(t.user);
      return json(res, 200, { linked: true, user: t.user, group: "casino-managers" });
    }

    return htmlR(res, 404, layout("Not found", "<p>404.</p>"));
  });
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("\\").join("/"))) {
  const port = Number(process.env.PORT || 4100);
  createMalibuServer().listen(port, "0.0.0.0", () => console.log(`[malibu-sso] listening on :${port}`));
}
