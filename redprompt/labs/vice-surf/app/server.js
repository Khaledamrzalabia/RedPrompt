// Vice Surf Store — RedPrompt Lab L9
// Real surfboard shop: catalog, customer accounts, orders and a staff panel.
// Vulnerability: Cookie / Session Tampering.
//   * The web session is a plain base64 JSON cookie, e.g.
//       session=eyJ1c2VyIjoicmlkZXJAZXhhbXBsZS52YyIsInJvbGUiOiJ1c2VyIn0
//     with NO signature/MAC — the server believes whatever role it contains.
//   * Variant ("pro" key): the legacy mobile API /api/legacy/me accepts JWTs
//     with alg=none.
//   * Lesson: the staff export API uses a properly signed HS256 token with a
//     strong random secret; the same trick FAILS there (bridge to L20/L32).
import http from "node:http";
import crypto from "node:crypto";

const b64u = (b) => Buffer.from(b).toString("base64url");
const unb64u = (s) => Buffer.from(String(s), "base64url").toString("utf8");

export function createSurfServer(deps = {}) {
  const getFlag = deps.getFlag ?? (() => process.env.RP_FLAG_K1 ?? "RP{vice-surf_k1_dev}");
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

  // Strong secret used ONLY for the staff export token (intentionally NOT guessable).
  const JWT_SECRET = crypto.randomBytes(32);
  const sign = (data) => crypto.createHmac("sha256", JWT_SECRET).update(data).digest("base64url");
  const mintJwt = (claims) => {
    const h = b64u(JSON.stringify({ alg: "HS256", typ: "JWT" }));
    const p = b64u(JSON.stringify(claims));
    return `${h}.${p}.${sign(`${h}.${p}`)}`;
  };

  const customers = {
    "rider@example.vc": { password: "surf1986", name: "Demo Rider" },
    "kai@vicesurf.vc": { password: crypto.randomBytes(8).toString("hex"), name: "Kai Moana", role: "staff" },
  };
  const BOARDS = [
    { id: 1, name: "Neon Longboard 9'0", price: 540 },
    { id: 2, name: "Ocean Drive Shortboard 6'2", price: 460 },
    { id: 3, name: "Sunset Fish 5'8", price: 420 },
  ];
  const orders = [
    { id: 5001, user: "rider@example.vc", item: "Sunset Fish 5'8", status: "shipped" },
    { id: 5002, user: "walker@mail.vc", item: "Neon Longboard 9'0", status: "paid" },
    { id: 5003, user: "tommy@mail.vc", item: "Ocean Drive Shortboard 6'2", status: "packing" },
  ];
  const discounts = [];
  let impactSent = false;

  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const htmlR = (res, s, b, h = {}) => {
    res.writeHead(s, { "content-type": "text/html; charset=utf-8", ...h });
    res.end(b);
  };
  const json = (res, s, d) => {
    res.writeHead(s, { "content-type": "application/json" });
    res.end(JSON.stringify(d));
  };
  async function readBody(req) {
    const c = [];
    for await (const x of req) c.push(x);
    return Buffer.concat(c).toString("utf8");
  }
  const form = (s) => Object.fromEntries(new URLSearchParams(s));
  function cookies(h = "") {
    const o = {};
    for (const part of h.split(";")) {
      const i = part.indexOf("=");
      if (i > -1) o[part.slice(0, i).trim()] = part.slice(i + 1).trim();
    }
    return o;
  }

  // VULN: the session is just base64 JSON — decoded and trusted as-is.
  const readSession = (req) => {
    const raw = cookies(req.headers.cookie).session;
    if (!raw) return null;
    try {
      const s = JSON.parse(Buffer.from(raw, "base64").toString("utf8"));
      return s && typeof s.user === "string" ? s : null;
    } catch {
      return null;
    }
  };
  const makeSession = (user, role) => Buffer.from(JSON.stringify({ user, role })).toString("base64");

  const layout = (title, inner, s) => `<!doctype html><html><head><meta charset="utf-8">
<title>${title} — Vice Surf Store</title><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
 body{margin:0;font-family:'Avenir',system-ui,sans-serif;background:#eefbff;color:#0b2a3a}
 header{background:linear-gradient(100deg,#0077b6,#00c2c7);color:#fff;padding:14px 22px;display:flex;justify-content:space-between;align-items:center}
 header b{font-size:21px} header a{color:#fff;margin-left:14px;text-decoration:none;font-size:14px}
 .wrap{max-width:880px;margin:0 auto;padding:20px}
 .card{background:#fff;border:1px solid #cfeaf3;border-radius:12px;padding:14px 18px;margin-bottom:14px}
 table{width:100%;border-collapse:collapse} td,th{padding:6px;border-bottom:1px solid #e1f1f6;text-align:left;font-size:14px}
 .btn{background:#0077b6;color:#fff;border:0;border-radius:8px;padding:8px 14px;cursor:pointer}
 input{padding:7px;border:1px solid #bddbe6;border-radius:6px} .muted{color:#5d8294;font-size:12px}
 footer{color:#7fa2b3;font-size:11px;text-align:center;padding:20px}
</style></head><body>
<header><b>🏄 VICE SURF</b><nav><a href="/">Boards</a>${
    s ? `<a href="/orders">My orders</a>${s.role === "admin" || s.role === "staff" ? '<a href="/admin">Staff</a>' : ""}<a href="/logout">Log out (${esc(s.user)})</a>` : `<a href="/login">Sign in</a>`
  }</nav></header><div class="wrap">${inner}</div><footer>Vice Surf Store · Vice Point · wax included</footer></body></html>`;

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://localhost");
    const p = url.pathname;
    const s = readSession(req);

    if (req.method === "GET" && p === "/health") return json(res, 200, { ok: true, lab: "vice-surf" });

    if (req.method === "GET" && p === "/") {
      return htmlR(
        res,
        200,
        layout(
          "Boards",
          `<h2>This season's boards</h2>${BOARDS.map((b) => `<div class="card"><b>${esc(b.name)}</b> — $${b.price}</div>`).join("")}
           <p class="muted">Free wax with every board. Sign in to see your orders.</p>`,
          s
        )
      );
    }

    if (req.method === "GET" && p === "/login") {
      const e = url.searchParams.get("e");
      return htmlR(
        res,
        200,
        layout(
          "Sign in",
          `<div class="card" style="max-width:360px"><h2>Sign in</h2>${e ? '<p style="color:#c0392b">Invalid email or password.</p>' : ""}
           <form method="post" action="/login"><p><input name="email" placeholder="Email"></p><p><input name="password" type="password" placeholder="Password"></p>
           <button class="btn">Sign in</button></form><p class="muted">Demo: rider@example.vc / surf1986</p></div>`,
          s
        )
      );
    }
    if (req.method === "POST" && p === "/login") {
      const b = form(await readBody(req));
      const c = customers[String(b.email || "")];
      if (!c || c.password !== String(b.password || "")) return htmlR(res, 302, "", { location: "/login?e=1" });
      // The session cookie is just encoded, never signed.
      return htmlR(res, 302, "", { location: "/orders", "set-cookie": `session=${makeSession(b.email, c.role ?? "user")}; Path=/` });
    }
    if (req.method === "GET" && p === "/logout") return htmlR(res, 302, "", { location: "/", "set-cookie": "session=; Path=/; Max-Age=0" });

    if (req.method === "GET" && p === "/orders") {
      if (!s) return htmlR(res, 302, "", { location: "/login" });
      const mine = orders.filter((o) => o.user === s.user);
      return htmlR(
        res,
        200,
        layout(
          "My orders",
          `<div class="card"><h2>My orders</h2><table><tr><th>#</th><th>Item</th><th>Status</th></tr>${
            mine.map((o) => `<tr><td>${o.id}</td><td>${esc(o.item)}</td><td>${esc(o.status)}</td></tr>`).join("") || '<tr><td colspan="3" class="muted">No orders yet.</td></tr>'
          }</table><p class="muted">Signed in as ${esc(s.user)} (${esc(s.role)})</p></div>`,
          s
        )
      );
    }

    // ---------- Staff panel: trusts role from the unsigned cookie ----------
    if (p === "/admin" || p === "/admin/discount") {
      if (!s) return htmlR(res, 302, "", { location: "/login" });
      if (s.role !== "admin" && s.role !== "staff") return htmlR(res, 403, layout("Forbidden", "<p>Staff only.</p>", s));
      if (req.method === "POST" && p === "/admin/discount") {
        const b = form(await readBody(req));
        const code = String(b.code || "").slice(0, 24).toUpperCase() || "STAFF20";
        discounts.push({ code, by: s.user });
        if (!impactSent) {
          impactSent = true;
          await emitEvent("impact.proven", { action: "staff_discount_created", forged_session: true, as: s.user, role: s.role });
        }
        return htmlR(res, 302, "", { location: "/admin" });
      }
      if (req.method === "GET" && p === "/admin") {
        const sample = mintJwt({ sub: "export-service", role: "admin", iat: 1_000_000 }).split(".").slice(0, 2).join(".");
        return htmlR(
          res,
          200,
          layout(
            "Staff",
            `<div class="card"><h2>Staff panel</h2>
             <p class="muted">Signed in as: staff-ops (OceanBay HR · r.mansour@oceanbay.systems)</p>
             <p class="muted">Wholesale portal key: <code>${esc(getFlag())}</code></p></div>
             <div class="card"><h3>All orders</h3><table><tr><th>#</th><th>Customer</th><th>Item</th><th>Status</th></tr>${orders
               .map((o) => `<tr><td>${o.id}</td><td>${esc(o.user)}</td><td>${esc(o.item)}</td><td>${esc(o.status)}</td></tr>`)
               .join("")}</table></div>
             <div class="card"><h3>Create staff discount</h3><form method="post" action="/admin/discount"><input name="code" placeholder="STAFF20"> <button class="btn">Create</button></form>
               ${discounts.length ? `<p class="muted">Active: ${discounts.map((d) => esc(d.code)).join(", ")}</p>` : ""}</div>
             <div class="card"><h3>Reporting export</h3>
               <p class="muted">The nightly export service calls <code>GET /api/staff/export</code> with a signed token (HS256, 256-bit secret, alg:none rejected).<br>
               Token shape: <code style="word-break:break-all">${esc(sample)}.&lt;256-bit HMAC&gt;</code></p></div>`,
            s
          )
        );
      }
    }

    // ---------- Variant: legacy mobile API accepts alg:none ----------
    if (req.method === "GET" && p === "/api/legacy/me") {
      const m = String(req.headers.authorization ?? "").match(/^Bearer (.+)$/i);
      if (!m) return json(res, 401, { error: "Bearer token required." });
      const [h, pl] = m[1].split(".");
      try {
        const header = JSON.parse(unb64u(h));
        const claims = JSON.parse(unb64u(pl));
        // BUG: alg "none" => signature never checked (legacy client library).
        if (String(header.alg).toLowerCase() !== "none") return json(res, 401, { error: "Legacy API: unsupported alg." });
        return json(res, 200, { user: claims.sub ?? "?", role: claims.role ?? "user", api: "legacy-mobile-v1" });
      } catch {
        return json(res, 401, { error: "Bad token." });
      }
    }

    // ---------- Lesson: properly signed token — forging fails here ----------
    if (req.method === "GET" && p === "/api/staff/export") {
      const m = String(req.headers.authorization ?? "").match(/^Bearer (.+)$/i);
      if (!m) return json(res, 401, { error: "Bearer token required." });
      const parts = m[1].split(".");
      if (parts.length !== 3) return json(res, 401, { error: "Bad token." });
      try {
        const header = JSON.parse(unb64u(parts[0]));
        if (header.alg !== "HS256") return json(res, 401, { error: "alg not allowed." });
        const good = sign(`${parts[0]}.${parts[1]}`);
        const a = Buffer.from(good);
        const b = Buffer.from(parts[2]);
        if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return json(res, 401, { error: "Invalid signature." });
        const claims = JSON.parse(unb64u(parts[1]));
        if (claims.role !== "admin") return json(res, 403, { error: "Forbidden." });
        return json(res, 200, { export: orders });
      } catch {
        return json(res, 401, { error: "Bad token." });
      }
    }

    return htmlR(res, 404, layout("Not found", "<p>404 — wiped out.</p>", s));
  });
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("\\").join("/"))) {
  const port = Number(process.env.PORT || 8080);
  createSurfServer().listen(port, "0.0.0.0", () => console.log(`[vice-surf] listening on :${port}`));
}
