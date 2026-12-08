// Starfish Island Bridge Control — RedPrompt Lab M12
// A municipal operations panel (hosted on OceanBay's civic cloud) that controls
// the Starfish Island drawbridge gate: status board, opening schedule, and an
// admin-only manual override.
// Vulnerability: Broken Function-Level Authorization (BFLA).
//   * Any logged-in account can reach the panel. The dashboard HIDES the manual
//     override from non-admins (the button is rendered disabled), but the server
//     route POST /api/bridge/override only checks that a session exists — it
//     never checks the role. A normal operator account (credentials surface in
//     the OceanBay staff log the player pulled earlier) can call the endpoint
//     directly and open the gate.
//   * Lesson: authorization must be enforced server-side per function, not by
//     hiding controls in the UI. The STATUS endpoint is a correct contrast:
//     read-only, available to any operator by design.
import http from "node:http";
import crypto from "node:crypto";

export function createBridgeServer(deps = {}) {
  const getFlag = deps.getFlag ?? (() => process.env.RP_FLAG_K1 ?? "RP{starfish-gate_k1_dev}");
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

  // Operator accounts. The "operator" role is a normal, low-privilege municipal
  // worker; "admin" is bridge control staff. Only admins are SUPPOSED to override.
  const operators = {
    "j.reyes@vicebeach.gov": { password: "bridge2024", name: "J. Reyes", role: "operator" },
    "bridge-admin@vicebeach.gov": { password: crypto.randomBytes(9).toString("hex"), name: "Control Desk", role: "admin" },
  };

  // Scheduled openings shown to every operator (read-only, by design).
  const schedule = [
    { time: "06:30", vessel: "Marina tender", span: "raised" },
    { time: "11:00", vessel: "Coast Guard 44", span: "raised" },
    { time: "18:15", vessel: "Private yacht (permit OB-LIAISON)", span: "raised" },
  ];
  // Audit trail. The most recent manual override is the story artifact.
  const audit = [
    { when: "3 weeks ago", who: "whistler_", action: "manual override", note: "operations — not reviewed" },
    { when: "6 weeks ago", who: "bridge-admin", action: "schedule edit", note: "added Coast Guard 44" },
  ];

  let bridgeState = "LOCKED"; // LOCKED | OVERRIDE-OPEN
  let impactSent = false;

  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const htmlR = (res, s, b, h = {}) => {
    res.writeHead(s, { "content-type": "text/html; charset=utf-8", ...h });
    res.end(b);
  };
  const json = (res, s, d, h = {}) => {
    res.writeHead(s, { "content-type": "application/json", ...h });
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

  // Session is a signed opaque token -> this lab is NOT about session tampering.
  // The weakness is strictly the missing role check on the override function.
  const SESSION_SECRET = crypto.randomBytes(32);
  const signSession = (user, role) => {
    const body = Buffer.from(JSON.stringify({ user, role })).toString("base64url");
    const mac = crypto.createHmac("sha256", SESSION_SECRET).update(body).digest("base64url");
    return `${body}.${mac}`;
  };
  const readSession = (req) => {
    const raw = cookies(req.headers.cookie).session;
    if (!raw) return null;
    const [body, mac] = raw.split(".");
    if (!body || !mac) return null;
    const good = crypto.createHmac("sha256", SESSION_SECRET).update(body).digest("base64url");
    const a = Buffer.from(mac), b = Buffer.from(good);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    try {
      const s = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
      return s && typeof s.user === "string" ? s : null;
    } catch {
      return null;
    }
  };

  const layout = (title, inner, s) => `<!doctype html><html><head><meta charset="utf-8">
<title>${title} — Starfish Bridge Control</title><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
 body{margin:0;font-family:system-ui,'Segoe UI',sans-serif;background:#0d1b2a;color:#e0e7ef}
 header{background:#102a43;border-bottom:2px solid #1f6feb;padding:14px 22px;display:flex;justify-content:space-between;align-items:center}
 header b{font-size:20px;color:#9ad1ff;letter-spacing:1px} header a{color:#9ad1ff;margin-left:14px;text-decoration:none;font-size:14px}
 .wrap{max-width:860px;margin:0 auto;padding:22px}
 .card{background:#13283f;border:1px solid #244a6b;border-radius:10px;padding:16px 20px;margin-bottom:16px}
 table{width:100%;border-collapse:collapse} td,th{padding:7px;border-bottom:1px solid #244a6b;text-align:left;font-size:14px}
 .btn{background:#1f6feb;color:#fff;border:0;border-radius:7px;padding:9px 16px;cursor:pointer;font-size:14px}
 .btn[disabled]{background:#30475e;color:#7a94ab;cursor:not-allowed}
 input{padding:8px;border:1px solid #2d5a85;border-radius:6px;background:#0d1b2a;color:#e0e7ef}
 .muted{color:#7fa2c0;font-size:12px} .state{font-size:22px;font-weight:700}
 .locked{color:#ffb454} .open{color:#4ade80}
 footer{color:#56708a;font-size:11px;text-align:center;padding:22px}
 code{color:#9ad1ff}
</style></head><body>
<header><b>🌉 STARFISH BRIDGE CONTROL</b><nav><a href="/">Status</a>${
    s ? `<a href="/dashboard">Panel</a><a href="/logout">Sign out (${esc(s.user)})</a>` : `<a href="/login">Operator sign in</a>`
  }</nav></header><div class="wrap">${inner}</div>
<footer>Starfish Island Drawbridge · Vice Beach Public Works · hosted on OceanBay civic cloud</footer></body></html>`;

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://localhost");
    const p = url.pathname;
    const s = readSession(req);

    if (req.method === "GET" && p === "/health") return json(res, 200, { ok: true, lab: "starfish-gate" });

    // Public status board (read-only, intentionally open to the city).
    if (req.method === "GET" && p === "/") {
      return htmlR(res, 200, layout(
        "Status",
        `<div class="card"><h2>Drawbridge status</h2>
          <p class="state ${bridgeState === "LOCKED" ? "locked" : "open"}">${bridgeState === "LOCKED" ? "🔒 GATE LOCKED" : "🟢 OVERRIDE — GATE OPEN"}</p>
          <p class="muted">Starfish Island ↔ mainland. Scheduled openings only. Operators sign in to manage the schedule.</p></div>
         <div class="card"><h3>Today's scheduled openings</h3>
          <table><tr><th>Time</th><th>Vessel</th><th>Span</th></tr>${schedule
            .map((r) => `<tr><td>${esc(r.time)}</td><td>${esc(r.vessel)}</td><td>${esc(r.span)}</td></tr>`)
            .join("")}</table></div>`,
        s
      ));
    }

    if (req.method === "GET" && p === "/login") {
      const e = url.searchParams.get("e");
      return htmlR(res, 200, layout(
        "Operator sign in",
        `<div class="card" style="max-width:380px"><h2>Operator sign in</h2>${e ? '<p style="color:#ff7b7b">Invalid credentials.</p>' : ""}
          <form method="post" action="/login"><p><input name="email" placeholder="Operator email" style="width:92%"></p>
          <p><input name="password" type="password" placeholder="Password" style="width:92%"></p>
          <button class="btn">Sign in</button></form>
          <p class="muted">Municipal operators only. Lost access? Contact the OceanBay civic-cloud liaison.</p></div>`,
        s
      ));
    }
    if (req.method === "POST" && p === "/login") {
      const b = form(await readBody(req));
      const acc = operators[String(b.email || "").toLowerCase()];
      if (!acc || acc.password !== String(b.password || "")) return htmlR(res, 302, "", { location: "/login?e=1" });
      return htmlR(res, 302, "", { location: "/dashboard", "set-cookie": `session=${signSession(b.email.toLowerCase(), acc.role)}; Path=/; HttpOnly; SameSite=Lax` });
    }
    if (req.method === "GET" && p === "/logout") return htmlR(res, 302, "", { location: "/", "set-cookie": "session=; Path=/; Max-Age=0" });

    // Client script, served to every operator. Documents the control API — this
    // is where recon reveals the override endpoint even to a non-admin.
    if (req.method === "GET" && p === "/panel.js") {
      res.writeHead(200, { "content-type": "application/javascript; charset=utf-8" });
      return res.end(`// Starfish Bridge Control panel
// Control API:
//   GET  /api/bridge/status           -> current gate state (any operator)
//   POST /api/bridge/override {open:true}  -> manual gate override (admin console only)
async function refreshStatus(){
  const r = await fetch('/api/bridge/status'); const j = await r.json();
  document.getElementById('state').textContent = j.state;
}
async function sendOverride(){
  const r = await fetch('/api/bridge/override', {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({open:true})});
  const j = await r.json(); alert(j.message || j.error); refreshStatus();
}
document.addEventListener('DOMContentLoaded', () => {
  refreshStatus();
  const btn = document.getElementById('override');
  if (btn && !btn.disabled) btn.addEventListener('click', sendOverride);
});
`);
    }

    if (req.method === "GET" && p === "/dashboard") {
      if (!s) return htmlR(res, 302, "", { location: "/login" });
      const isAdmin = s.role === "admin";
      return htmlR(res, 200, layout(
        "Panel",
        `<div class="card"><h2>Bridge control panel</h2>
          <p class="muted">Signed in as ${esc(s.user)} — role: <code>${esc(s.role)}</code></p>
          <p>Current gate state: <b id="state">${esc(bridgeState)}</b></p>
          <h3>Manual override</h3>
          <p class="muted">${isAdmin ? "You have override authority." : "Manual override is restricted to bridge-control administrators."}</p>
          <button class="btn" id="override"${isAdmin ? "" : " disabled"}>Open gate (override)</button></div>
         <div class="card"><h3>Override audit trail</h3>
          <table><tr><th>When</th><th>Who</th><th>Action</th><th>Note</th></tr>${audit
            .map((a) => `<tr><td>${esc(a.when)}</td><td>${esc(a.who)}</td><td>${esc(a.action)}</td><td>${esc(a.note)}</td></tr>`)
            .join("")}</table></div>
         <script src="/panel.js"></script>`,
        s
      ));
    }

    // Read-only status API — correct design, any operator may call it.
    if (req.method === "GET" && p === "/api/bridge/status") {
      if (!s) return json(res, 401, { error: "Operator session required." });
      return json(res, 200, { state: bridgeState, schedule });
    }

    // ---- VULN: manual override. Authentication is checked, authorization is NOT. ----
    if (req.method === "POST" && p === "/api/bridge/override") {
      if (!s) return json(res, 401, { error: "Operator session required." });
      // BFLA: no role check here. The UI hid the button from non-admins, but the
      // function itself trusts any logged-in operator.
      bridgeState = "OVERRIDE-OPEN";
      audit.unshift({ when: "just now", who: s.user, action: "manual override", note: `role=${s.role}` });
      if (!impactSent) {
        impactSent = true;
        await emitEvent("impact.proven", {
          action: "bridge_override",
          as: s.user,
          role: s.role,
          authorized_role: "admin",
          bridge: "open",
        });
      }
      return json(res, 200, {
        state: bridgeState,
        message: "Gate override accepted. Starfish Island bridge is open.",
        override_key: getFlag(),
      });
    }

    return htmlR(res, 404, layout("Not found", "<p>404 — no such control.</p>", s));
  });
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("\\").join("/"))) {
  const port = Number(process.env.PORT || 4002);
  createBridgeServer().listen(port, "0.0.0.0", () => console.log(`[starfish-gate] listening on :${port}`));
}
