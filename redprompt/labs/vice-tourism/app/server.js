// Vice City Tourism Board — RedPrompt Lab L6
// Real tourism portal: attractions, events, partner hotels and a "My trip"
// account. Vulnerability: Open Redirect with credential leakage.
//   * /go?next=<url> hands visitors off to "partner" sites. There is NO
//     allowlist: any http(s) URL is accepted.
//   * For signed-in visitors the hand-off appends their session as a
//     single-sign-on `ticket` query parameter so partners can recognise them.
//     Combined with the open redirect, a crafted link leaks that ticket to
//     any site the attacker controls.
//   * Staff (the tour-desk agent bot) click reported links while signed in.
// Impact: using the stolen agent ticket on /me proves account takeover.
import http from "node:http";
import crypto from "node:crypto";

export function createTourismServer(deps = {}) {
  const getFlag = deps.getFlag ?? (() => process.env.RP_FLAG_K1 ?? "RP{vice-tourism_k1_dev}");
  const collectorUrl = deps.collectorUrl ?? process.env.ATTACKER_URL ?? "http://attacker:8081";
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

  const accounts = {
    "visitor@example.vc": { password: "visit1986", name: "Demo Visitor", role: "visitor" },
  };
  // session token -> profile. The agent's session token IS the lab flag.
  const sessions = new Map();
  sessions.set(getFlag(), {
    username: "agent.maria@tourism.vc",
    name: "Maria Santos",
    role: "tour-desk-agent",
    voucher: "STAFF-VOUCHER-VC-0042 (free harbor cruise ×2)",
    note: "Tour desk — can approve partner promotions",
  });
  const queue = [];
  let qid = 1;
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
      if (i > -1) o[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
    }
    return o;
  }
  const sessionToken = (req) => cookies(req.headers.cookie).vt_session ?? null;

  const partners = [
    { name: "Ocean View Hotel", url: "http://oceanview.partner.vc/offers", blurb: "Sea-facing rooms from $89" },
    { name: "Palm Court Resort", url: "http://palmcourt.partner.vc/summer", blurb: "Pool, spa, cocktails" },
    { name: "Starfish Yacht Club", url: "http://starfishyc.partner.vc/day-cruise", blurb: "Day cruises, members' rates" },
  ];

  const layout = (title, inner, token) => `<!doctype html><html><head><meta charset="utf-8">
<title>${title} — Vice City Tourism</title><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
 body{margin:0;font-family:Georgia,'Times New Roman',serif;background:#fff9f0;color:#2b2118}
 header{background:linear-gradient(110deg,#00b4a6,#ff7a59);color:#fff;padding:16px 24px;display:flex;justify-content:space-between;align-items:center}
 header b{font-size:22px} header a{color:#fff;margin-left:16px;font-size:14px;text-decoration:none;font-family:system-ui}
 .wrap{max-width:900px;margin:0 auto;padding:22px}
 .card{background:#fff;border:1px solid #f0dcc4;border-radius:12px;padding:14px 18px;margin-bottom:14px}
 .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
 .btn{background:#ff7a59;color:#fff;border:0;border-radius:8px;padding:8px 14px;cursor:pointer;text-decoration:none;display:inline-block;font-family:system-ui}
 input{padding:8px;border:1px solid #e8cfae;border-radius:8px} .muted{color:#8d7a64;font-size:12px;font-family:system-ui}
 footer{color:#a08c75;font-size:11px;text-align:center;padding:20px;font-family:system-ui}
</style></head><body>
<header><b>🌴 Vice City Tourism Board</b><nav><a href="/">Explore</a><a href="/partners">Partners</a><a href="/report">Report a link</a>${
    token ? `<a href="/me">My trip</a><a href="/logout">Log out</a>` : `<a href="/login">Sign in</a>`
  }</nav></header><div class="wrap">${inner}</div>
<footer>Official visitor portal · Ocean Drive Kiosk #4</footer></body></html>`;

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://localhost");
    const p = url.pathname;
    const token = sessionToken(req);

    if (req.method === "GET" && p === "/health") return json(res, 200, { ok: true, lab: "vice-tourism" });

    if (req.method === "GET" && p === "/") {
      return htmlR(
        res,
        200,
        layout(
          "Explore",
          `<h2>Discover Vice City</h2>
           <div class="grid">
            <div class="card"><b>Ocean Drive</b><div class="muted">Art-deco strip, neon at night</div></div>
            <div class="card"><b>Starfish Island</b><div class="muted">Mansions &amp; marina (guided tours only)</div></div>
            <div class="card"><b>Vice Point</b><div class="muted">Boardwalk, arcades, sunsets</div></div>
           </div>
           <div class="card"><h3>Book with our partners</h3><p>Hotels and cruises hand-picked by the Board. <a href="/partners">See all partners →</a></p></div>`,
          token
        )
      );
    }

    if (req.method === "GET" && p === "/partners") {
      const list = partners
        .map(
          (x) =>
            `<div class="card"><b>${esc(x.name)}</b><div class="muted">${esc(x.blurb)}</div>
             <p><a class="btn" href="/go?next=${encodeURIComponent(x.url)}">Visit partner →</a></p></div>`
        )
        .join("");
      return htmlR(res, 200, layout("Partners", `<h2>Our partners</h2>${list}<p class="muted">You'll be signed in automatically at partner sites.</p>`, token));
    }

    // ---------- VULN: open redirect + SSO ticket leak ----------
    if (req.method === "GET" && p === "/go") {
      const next = url.searchParams.get("next") ?? "";
      let dest;
      try {
        dest = new URL(next, "http://" + (req.headers.host ?? "localhost"));
      } catch {
        return htmlR(res, 400, layout("Bad link", "<p>Invalid destination.</p>", token));
      }
      if (!/^https?:$/.test(dest.protocol)) return htmlR(res, 400, layout("Bad link", "<p>Unsupported destination.</p>", token));
      // NO allowlist check on dest.host. Signed-in visitors get SSO'd to the partner:
      if (token && sessions.has(token)) dest.searchParams.set("ticket", token);
      return htmlR(res, 302, "", { location: dest.toString() });
    }

    if (req.method === "GET" && p === "/login") {
      const e = url.searchParams.get("e");
      return htmlR(
        res,
        200,
        layout(
          "Sign in",
          `<div class="card" style="max-width:380px"><h2>Sign in</h2>${e ? '<p style="color:#c0392b">Invalid email or password.</p>' : ""}
           <form method="post" action="/login"><p><input name="email" placeholder="Email"></p><p><input name="password" type="password" placeholder="Password"></p>
           <button class="btn">Sign in</button></form><p class="muted">Demo: visitor@example.vc / visit1986</p></div>`,
          token
        )
      );
    }
    if (req.method === "POST" && p === "/login") {
      const b = form(await readBody(req));
      const acc = accounts[String(b.email || "")];
      if (!acc || acc.password !== String(b.password || "")) return htmlR(res, 302, "", { location: "/login?e=1" });
      const t = crypto.randomBytes(16).toString("hex");
      sessions.set(t, { username: b.email, name: acc.name, role: acc.role, voucher: "WELCOME-10 (10% off any partner)" });
      return htmlR(res, 302, "", { location: "/me", "set-cookie": `vt_session=${t}; Path=/; HttpOnly; SameSite=Lax` });
    }
    if (req.method === "GET" && p === "/logout") {
      return htmlR(res, 302, "", { location: "/", "set-cookie": "vt_session=; Path=/; Max-Age=0" });
    }

    // "My trip" — accepts the cookie OR a partner SSO ticket (?ticket=).
    if (req.method === "GET" && p === "/me") {
      const t = url.searchParams.get("ticket") ?? token;
      const prof = t ? sessions.get(t) : null;
      if (!prof) return htmlR(res, 302, "", { location: "/login" });
      const viaTicket = url.searchParams.get("ticket") !== null;
      if (viaTicket && t === getFlag() && !impactSent) {
        impactSent = true;
        await emitEvent("impact.proven", { action: "agent_session_reused", via: "ticket", user: prof.username });
      }
      return htmlR(
        res,
        200,
        layout(
          "My trip",
          `<div class="card"><h2>${esc(prof.name)}</h2><p class="muted">${esc(prof.username)} · ${esc(prof.role)}</p>
           <p>Voucher: <b>${esc(prof.voucher)}</b></p>${prof.role === "tour-desk-agent" ? `<p class="muted">Partner liaison: r.mansour (OceanBay Systems)</p>` : ""}${prof.note ? `<p class="muted">${esc(prof.note)}</p>` : ""}
           ${prof.role === "tour-desk-agent" ? `<div class="card"><b>Agent tools</b><br><span class="muted">Approve promotions · Issue staff vouchers</span></div>` : ""}</div>`,
          t
        )
      );
    }

    // ---------- Report a link to the tour desk (feeds the victim bot) ----------
    if (p === "/report") {
      if (req.method === "POST") {
        const b = form(await readBody(req));
        const u = String(b.url || "").slice(0, 2000);
        if (u) queue.push({ id: qid++, url: u, status: "pending" });
        return htmlR(res, 200, layout("Thanks", `<div class="card"><h2>Thanks!</h2><p>A tour-desk agent will check the link shortly.</p></div>`, token));
      }
      return htmlR(
        res,
        200,
        layout(
          "Report a link",
          `<div class="card"><h2>Found a broken or suspicious link?</h2><p class="muted">Paste a link from this site and a tour-desk agent will open it.</p>
           <form method="post" action="/report"><input name="url" style="width:70%" placeholder="http://tourism/go?next=..."> <button class="btn">Send</button></form></div>`,
          token
        )
      );
    }
    if (req.method === "GET" && p === "/internal/queue") return json(res, 200, { pending: queue.filter((q) => q.status === "pending") });
    if (req.method === "POST" && p === "/internal/queue/done") {
      const b = form(await readBody(req));
      const item = queue.find((q) => q.id === Number(b.id));
      if (item) item.status = "done";
      return json(res, 200, { ok: true });
    }

    // ---------- Training aid: your attacker box (in-lab, no internet in this lab) ----------
    if (req.method === "GET" && p === "/attacker-console") {
      let rows = "";
      try {
        const data = await (await fetch(collectorUrl + "/captured")).json();
        rows = data.captured
          .map((c) => `<tr><td class="muted">${esc(c.at)}</td><td><code>${esc(c.path)}</code></td><td><code>${esc(JSON.stringify(c.query))}</code></td><td class="muted">${esc(c.referer)}</td></tr>`)
          .join("");
      } catch {
        rows = `<tr><td colspan="4" class="muted">Attacker box unreachable.</td></tr>`;
      }
      return htmlR(
        res,
        200,
        layout(
          "Attacker console",
          `<div class="card"><h2>🛰️ Your attacker box</h2>
           <p>Your site runs inside the lab at <code>${esc(collectorUrl)}</code> (any path works). Everything it receives is listed here.</p>
           <table style="width:100%;font-size:13px"><tr><th>Time</th><th>Path</th><th>Query</th><th>Referer</th></tr>${rows || '<tr><td colspan="4" class="muted">Nothing received yet.</td></tr>'}</table></div>`,
          token
        )
      );
    }

    return htmlR(res, 404, layout("Not found", "<p>404 — lost in Vice City.</p>", token));
  });
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/"))) {
  const port = Number(process.env.PORT || 8080);
  createTourismServer().listen(port, "0.0.0.0", () => console.log(`[vice-tourism] listening on :${port}`));
}
