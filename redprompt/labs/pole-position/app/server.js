// Pole Position Club — RedPrompt Lab L5
// Real nightclub site: events, table reservations, VIP membership, member
// accounts and a management panel — with Broken Access Control:
//   * /admin and /admin/user/{id} perform NO authorization check. The site
//     only hides the "Admin" link in the UI (forced browsing works).
//   * /reservations?role=admin trusts a client-supplied role parameter and
//     returns every guest's reservation (parameter-based authz).
//   * POST /admin/user/{id}/comp issues house credit for any member, from any
//     session — a privileged action executed by an unauthorized user = impact.
import http from "node:http";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";

export function createClubServer(deps = {}) {
  const getFlag = deps.getFlag ?? (() => process.env.RP_FLAG_K1 ?? "RP{pole-position_k1_dev}");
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

  const db = new DatabaseSync(":memory:");
  db.exec(`
    CREATE TABLE members (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT UNIQUE, password TEXT, name TEXT, tier TEXT, role TEXT, credit INTEGER, phone TEXT);
    CREATE TABLE events (id INTEGER PRIMARY KEY, night TEXT, title TEXT, dj TEXT);
    CREATE TABLE reservations (id INTEGER PRIMARY KEY AUTOINCREMENT, member_id INTEGER, night TEXT, table_no TEXT, guests INTEGER, note TEXT);
    CREATE TABLE audit (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT, actor TEXT, action TEXT);
  `);
  db.exec(`INSERT INTO members (id,email,password,name,tier,role,credit,phone) VALUES
    (1,'manager@poleposition.vc','${crypto.randomBytes(9).toString("hex")}','Club Manager','house','admin',0,'305-555-0100'),
    (2,'r.diaz@diaz-imports.vc','${crypto.randomBytes(9).toString("hex")}','Ricardo Diaz','black','member',5000,'305-555-0111'),
    (3,'candy@vicepr.vc','${crypto.randomBytes(9).toString("hex")}','Candy Suxxx','gold','member',800,'305-555-0123'),
    (4,'kent@lawoffice.vc','${crypto.randomBytes(9).toString("hex")}','Ken Rosenberg','silver','member',120,'305-555-0135'),
    (5,'guest@example.vc','guest1986','Demo Guest','basic','member',0,'305-555-0199');`);
  db.exec(`INSERT INTO events (id,night,title,dj) VALUES
    (1,'Fri','Neon Nights','DJ Flash'),(2,'Sat','Miami Heat Gala','Lazlow'),(3,'Sun','Sunset Lounge','Fernando Martinez');`);
  db.exec(`INSERT INTO reservations (member_id,night,table_no,guests,note) VALUES
    (2,'Sat','VIP-1',8,'Bring the usual. Back entrance — no cameras.'),
    (3,'Fri','B-4',4,'Photoshoot crew'),
    (4,'Sat','C-2',2,'Client meeting, keep it quiet'),
    (5,'Fri','A-7',2,'Birthday');`);

  const sessions = new Map(); // token -> member id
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
  const me = (req) => {
    const id = sessions.get(cookies(req.headers.cookie).pp_session);
    return id ? db.prepare("SELECT * FROM members WHERE id = ?").get(id) : null;
  };
  const audit = (actor, action) => db.prepare("INSERT INTO audit (at,actor,action) VALUES (datetime('now'),?,?)").run(actor, action);

  const layout = (title, inner, user) => `<!doctype html><html><head><meta charset="utf-8">
<title>${title} — Pole Position Club</title><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
 body{margin:0;font-family:'Trebuchet MS',system-ui,sans-serif;background:#0d0613;color:#f4e9ff}
 header{background:linear-gradient(90deg,#ff00a8,#6a00ff);padding:14px 22px;display:flex;justify-content:space-between;align-items:center}
 header b{font-size:20px;letter-spacing:2px} header a{color:#fff;margin-left:14px;font-size:13px;text-decoration:none}
 .wrap{max-width:920px;margin:0 auto;padding:20px}
 .card{background:#1b0f26;border:1px solid #3a1f52;border-radius:12px;padding:14px 18px;margin-bottom:14px}
 table{width:100%;border-collapse:collapse;font-size:13px} td,th{border-bottom:1px solid #2e1a40;padding:6px;text-align:left}
 .btn{background:#ff00a8;color:#fff;border:0;border-radius:20px;padding:8px 16px;cursor:pointer}
 input,select{padding:7px;border:1px solid #4b2a68;border-radius:8px;background:#120a1b;color:#fff}
 .muted{color:#a48bb8;font-size:12px} a{color:#ff7ad1}
 footer{color:#6f5a80;font-size:11px;text-align:center;padding:18px}
</style><script src="/static/app.js" defer></script></head><body>
<header><b>🏁 POLE POSITION</b><nav><a href="/">Tonight</a><a href="/vip">VIP</a>${
    user
      ? `<a href="/account">My account</a><a href="/reservations">My tables</a><span id="admin-link"></span><a href="/logout">Log out</a>`
      : `<a href="/login">Member login</a>`
  }</nav></header>
<div class="wrap">${inner}</div>
<footer>Pole Position Club · Ocean Beach · 21+ · Dress code enforced</footer>
<script>window.__member = ${user ? JSON.stringify({ id: user.id, name: user.name, role: user.role }) : "null"};</script></body></html>`;

  // Front-end bundle: the ONLY place the admin link is "protected".
  const appJs = `// pole-position web bundle v1.4
document.addEventListener('DOMContentLoaded', function () {
  var m = window.__member;
  // TODO(security): server should also check this. For now the UI hides it.
  if (m && m.role === 'admin') {
    document.getElementById('admin-link').innerHTML = '<a href="/admin">Admin</a>';
  }
});
// Management routes: /admin (dashboard), /admin/user/:id (member file), POST /admin/user/:id/comp (house credit)
`;

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://localhost");
    const p = url.pathname;
    const user = me(req);

    if (req.method === "GET" && p === "/health") return json(res, 200, { ok: true, lab: "pole-position" });
    if (req.method === "GET" && p === "/static/app.js") {
      res.writeHead(200, { "content-type": "application/javascript" });
      return res.end(appJs);
    }

    if (req.method === "GET" && p === "/") {
      const ev = db
        .prepare("SELECT * FROM events ORDER BY id")
        .all()
        .map((e) => `<div class="card"><b>${esc(e.night)} · ${esc(e.title)}</b><div class="muted">on the decks: ${esc(e.dj)}</div></div>`)
        .join("");
      return htmlR(
        res,
        200,
        layout(
          "Tonight",
          `<h2>This weekend at Pole Position</h2>${ev}
           <div class="card"><h3>Book a table</h3>${
             user
               ? `<form method="post" action="/reservations"><select name="night"><option>Fri</option><option>Sat</option><option>Sun</option></select>
                  <input name="guests" type="number" min="1" max="12" value="2"> <input name="note" placeholder="Occasion"> <button class="btn">Reserve</button></form>`
               : `<p class="muted"><a href="/login">Sign in</a> to reserve. Demo account: guest@example.vc / guest1986</p>`
           }</div>`,
          user
        )
      );
    }

    if (req.method === "GET" && p === "/vip") {
      return htmlR(
        res,
        200,
        layout(
          "VIP",
          `<div class="card"><h2>VIP membership</h2><p>Silver · Gold · Black. Priority entry, bottle service, house credit.</p>
           <p class="muted">Membership upgrades are handled by club management.</p></div>`,
          user
        )
      );
    }

    if (req.method === "GET" && p === "/login") {
      const e = url.searchParams.get("e");
      return htmlR(
        res,
        200,
        layout(
          "Login",
          `<div class="card" style="max-width:380px"><h2>Member login</h2>${e ? `<p style="color:#ff6b9d">Invalid email or password.</p>` : ""}
           <form method="post" action="/login"><p><input name="email" placeholder="Email"></p><p><input name="password" type="password" placeholder="Password"></p>
           <button class="btn">Enter</button></form></div>`,
          user
        )
      );
    }
    if (req.method === "POST" && p === "/login") {
      const b = form(await readBody(req));
      const row = db.prepare("SELECT * FROM members WHERE email = ? AND password = ?").get(String(b.email || ""), String(b.password || ""));
      if (!row) return htmlR(res, 302, "", { location: "/login?e=1" });
      const t = crypto.randomBytes(16).toString("hex");
      sessions.set(t, row.id);
      return htmlR(res, 302, "", { location: "/account", "set-cookie": `pp_session=${t}; Path=/; HttpOnly; SameSite=Lax` });
    }
    if (req.method === "GET" && p === "/logout") {
      sessions.delete(cookies(req.headers.cookie).pp_session);
      return htmlR(res, 302, "", { location: "/", "set-cookie": "pp_session=; Path=/; Max-Age=0" });
    }

    if (req.method === "GET" && p === "/account") {
      if (!user) return htmlR(res, 302, "", { location: "/login" });
      return htmlR(
        res,
        200,
        layout(
          "Account",
          `<div class="card"><h2>${esc(user.name)}</h2><p>Tier: <b>${esc(user.tier)}</b> · House credit: <b>$${user.credit}</b></p>
           <p class="muted">Member #${user.id} · ${esc(user.email)}</p></div>`,
          user
        )
      );
    }

    if (p === "/reservations") {
      if (!user) return htmlR(res, 302, "", { location: "/login" });
      if (req.method === "POST") {
        const b = form(await readBody(req));
        const night = ["Fri", "Sat", "Sun"].includes(b.night) ? b.night : "Fri";
        db.prepare("INSERT INTO reservations (member_id,night,table_no,guests,note) VALUES (?,?,?,?,?)").run(
          user.id,
          night,
          "A-" + (Math.floor(Math.random() * 9) + 1),
          Math.max(1, Math.min(12, Number(b.guests) || 2)),
          String(b.note || "").slice(0, 120)
        );
        return htmlR(res, 302, "", { location: "/reservations" });
      }
      // VULN: authorization decided by a client-supplied query parameter.
      const role = url.searchParams.get("role") ?? user.role;
      const rows =
        role === "admin"
          ? db.prepare("SELECT r.*, m.name, m.phone FROM reservations r JOIN members m ON m.id=r.member_id ORDER BY r.id").all()
          : db.prepare("SELECT r.*, m.name, m.phone FROM reservations r JOIN members m ON m.id=r.member_id WHERE r.member_id = ? ORDER BY r.id").all(user.id);
      const list = rows
        .map((r) => `<tr><td>${esc(r.night)}</td><td>${esc(r.table_no)}</td><td>${r.guests}</td><td>${esc(r.name)}</td><td>${esc(r.phone)}</td><td>${esc(r.note)}</td></tr>`)
        .join("");
      return htmlR(
        res,
        200,
        layout(
          "Reservations",
          `<div class="card"><h2>${role === "admin" ? "All reservations" : "My tables"}</h2>
           <table><tr><th>Night</th><th>Table</th><th>Guests</th><th>Name</th><th>Phone</th><th>Note</th></tr>${list}</table></div>`,
          user
        )
      );
    }

    // ---------- VULN: management panel with no server-side authorization ----------
    if (req.method === "GET" && p === "/admin") {
      const members = db
        .prepare("SELECT * FROM members ORDER BY id")
        .all()
        .map((m) => `<tr><td>#${m.id}</td><td><a href="/admin/user/${m.id}">${esc(m.name)}</a></td><td>${esc(m.tier)}</td><td>$${m.credit}</td><td>${esc(m.email)}</td></tr>`)
        .join("");
      const log = db
        .prepare("SELECT * FROM audit ORDER BY id DESC LIMIT 10")
        .all()
        .map((a) => `<li class="muted">${esc(a.at)} — ${esc(a.actor)}: ${esc(a.action)}</li>`)
        .join("");
      return htmlR(
        res,
        200,
        layout(
          "Management",
          `<h2>Club management</h2>
           <div class="card"><h3>Members</h3><table><tr><th>ID</th><th>Name</th><th>Tier</th><th>Credit</th><th>Email</th></tr>${members}</table></div>
           <div class="card"><h3>Manager notes</h3><p>Safe combination rotated. Cash-office override code: <code>${esc(getFlag())}</code></p>
             <p class="muted">Diaz's Sabre Turbo is parked out back for valet — keys in the office.</p></div>
           <div class="card"><h3>Recent activity</h3><ul>${log || '<li class="muted">No activity.</li>'}</ul></div>
           <div class="card"><h3>Recent logins</h3><ul><li class="muted">user: whistler_ (via OceanBay VPN) — 3 weeks ago</li></ul></div>`,
          user
        )
      );
    }

    const m = p.match(/^\/admin\/user\/(\d+)(\/comp)?$/);
    if (m) {
      const target = db.prepare("SELECT * FROM members WHERE id = ?").get(Number(m[1]));
      if (!target) return htmlR(res, 404, layout("Not found", "<p>No such member.</p>", user));
      if (req.method === "GET" && !m[2]) {
        return htmlR(
          res,
          200,
          layout(
            "Member file",
            `<div class="card"><h2>${esc(target.name)} <span class="muted">#${target.id}</span></h2>
             <p>Email: ${esc(target.email)} · Phone: ${esc(target.phone)}</p><p>Tier: <b>${esc(target.tier)}</b> · Credit: <b>$${target.credit}</b> · Role: ${esc(target.role)}</p>
             <form method="post" action="/admin/user/${target.id}/comp"><input name="amount" type="number" value="500"> <button class="btn">Issue house credit</button></form></div>`,
            user
          )
        );
      }
      if (req.method === "POST" && m[2]) {
        const b = form(await readBody(req));
        const amount = Math.max(1, Math.min(100000, Math.floor(Number(b.amount) || 0)));
        db.prepare("UPDATE members SET credit = credit + ? WHERE id = ?").run(amount, target.id);
        const actor = user ? user.email : "anonymous";
        audit(actor, `comp +$${amount} to #${target.id}`);
        // Impact: privileged action by someone who is not an admin.
        if ((!user || user.role !== "admin") && !impactSent) {
          impactSent = true;
          await emitEvent("impact.proven", { action: "house_credit_issued", actor, target: target.id, amount });
        }
        return htmlR(res, 302, "", { location: `/admin/user/${target.id}` });
      }
    }

    return htmlR(res, 404, layout("Not found", "<p>404 — not on the list.</p>", user));
  });
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/"))) {
  const port = Number(process.env.PORT || 8080);
  createClubServer().listen(port, "0.0.0.0", () => console.log(`[pole-position] listening on :${port}`));
}
