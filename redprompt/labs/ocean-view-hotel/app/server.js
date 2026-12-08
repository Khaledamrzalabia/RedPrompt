// Ocean View Hotel — RedPrompt Lab L1
// Real hotel-booking website with an Information Disclosure vulnerability:
// a forgotten `config.php.bak` and an exposed `.git/` directory leak the
// internal staff-ops path + ops key. Using them proves impact.
import http from "node:http";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";

export function createHotelServer(deps = {}) {
  const getFlag = deps.getFlag ?? (() => process.env.RP_FLAG_K1 ?? "RP{ocean-view-hotel_k1_dev}");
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

  // Internal secret (leaked by the vuln). The ops key gates the staff panel.
  const OPS_KEY = deps.opsKey ?? process.env.RP_OPS_KEY ?? "ov-ops-7fa31c9e";
  const STAFF_PATH = "/staff-ops";

  const db = new DatabaseSync(":memory:");
  db.exec(`
    CREATE TABLE rooms (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      view TEXT NOT NULL,
      price INTEGER NOT NULL,
      beds INTEGER NOT NULL,
      available INTEGER NOT NULL
    );
    CREATE TABLE bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      room_id INTEGER NOT NULL,
      guest TEXT NOT NULL,
      nights INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
  db.exec(`
    INSERT INTO rooms (id, name, view, price, beds, available) VALUES
      (101,'Seabreeze Standard','Ocean',  89,1,1),
      (204,'Palm Deluxe',       'Ocean', 149,2,1),
      (305,'Vice Suite',        'City',  219,2,1),
      (410,'Sunset Penthouse',  'Ocean', 480,3,0);
  `);

  // --- helpers ---
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  function html(res, status, body) {
    res.writeHead(status, { "content-type": "text/html; charset=utf-8" });
    res.end(body);
  }
  function text(res, status, body, ct = "text/plain; charset=utf-8") {
    res.writeHead(status, { "content-type": ct });
    res.end(body);
  }
  function json(res, status, data) {
    res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
    res.end(JSON.stringify(data));
  }
  async function readBody(req) {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    return Buffer.concat(chunks).toString("utf8");
  }
  function parseForm(s) {
    const p = new URLSearchParams(s);
    const o = {};
    for (const [k, v] of p) o[k] = v;
    return o;
  }

  const layout = (title, inner) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>${title} — Ocean View Hotel</title><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
 body{margin:0;font-family:system-ui,Segoe UI,Arial,sans-serif;color:#15233a;background:#eef4fb}
 header{background:linear-gradient(120deg,#0b3d6b,#1f7fb8);color:#fff;padding:18px 24px}
 header h1{margin:0;font-size:22px;letter-spacing:.5px}
 header .tag{opacity:.85;font-size:13px}
 nav a{color:#fff;text-decoration:none;margin-left:16px;font-size:14px;opacity:.9}
 .wrap{max-width:900px;margin:0 auto;padding:24px}
 .card{background:#fff;border:1px solid #d9e3f0;border-radius:12px;padding:16px 18px;margin:12px 0;box-shadow:0 1px 2px rgba(10,40,80,.05)}
 .room{display:flex;justify-content:space-between;align-items:center}
 .price{font-weight:700;color:#0b3d6b}
 .muted{color:#6b7a90;font-size:13px}
 .btn{background:#0b3d6b;color:#fff;border:0;border-radius:8px;padding:9px 14px;cursor:pointer;text-decoration:none;display:inline-block}
 input,select{padding:8px;border:1px solid #c7d4e6;border-radius:8px}
 footer{color:#8595ab;font-size:12px;text-align:center;padding:24px}
 .ok{color:#128a5b;font-weight:700}
</style></head><body>
<header><div class="wrap" style="padding:0"><h1>🌊 Ocean View Hotel</h1>
<div class="tag">Washington Beach · Vice City
<nav style="float:right"><a href="/">Home</a><a href="/rooms">Rooms</a><a href="/offers">Offers</a></nav></div></div></header>
<div class="wrap">${inner}</div>
<footer>© 1986 Ocean View Hotel · booking engine v2.3</footer></body></html>`;

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://localhost");
    const p = url.pathname;

    if (req.method === "GET" && p === "/health") return json(res, 200, { ok: true, lab: "ocean-view-hotel" });

    // ---------- robots.txt (recon breadcrumb) ----------
    if (req.method === "GET" && p === "/robots.txt") {
      return text(res, 200, `User-agent: *\nDisallow: /backup/\nDisallow: /.git/\nDisallow: /staff-ops\n`);
    }

    // ---------- VULN 1: forgotten backup of the app config ----------
    // Editors (vim/editor "Save as") left config.php.bak readable as plain text.
    if (req.method === "GET" && (p === "/config.php.bak" || p === "/backup/config.php.bak")) {
      const leak = `<?php
// Ocean View Hotel — application config (DO NOT COMMIT)
// last edit: n.farouk (OceanBay Systems)
// someone else patched it again, nobody reviews anymore
$DB_HOST = "db.internal.oceanview";
$DB_USER = "ov_app";
$DB_PASS = "H0tel-Vice-86";
// Internal staff operations console (hidden from public nav)
define('STAFF_OPS_PATH', '${STAFF_PATH}');
define('STAFF_OPS_KEY',  '${OPS_KEY}');
// Lifeguard HQ shares our default bootstrap creds: admin / admin
// Partner VIP bookings: Pole Position club manages tables from its /admin panel (no login yet — TODO)
define('OPS_FLAG', '${getFlag()}');
?>`;
      return text(res, 200, leak);
    }

    // ---------- VULN 2: exposed .git directory ----------
    if (req.method === "GET" && p === "/.git/HEAD") return text(res, 200, "ref: refs/heads/main\n");
    if (req.method === "GET" && p === "/.git/config") {
      return text(
        res,
        200,
        `[core]\n\trepositoryformatversion = 0\n[remote "origin"]\n\turl = git@git.internal.oceanview:web/booking.git\n`
      );
    }
    if (req.method === "GET" && p === "/.git/logs/HEAD") {
      return text(
        res,
        200,
        `0000000000000000000000000000000000000000 a1c9f3e 'root' <ops@oceanview> 1986 commit (initial): booking engine\n` +
          `a1c9f3e b7d20a4 'root' <ops@oceanview> 1986 commit: add staff-ops console (key=${OPS_KEY})\n`
      );
    }

    // ---------- Home ----------
    if (req.method === "GET" && p === "/") {
      return html(
        res,
        200,
        layout(
          "Home",
          `<div class="card"><h2>Book your ocean escape</h2>
           <p class="muted">Beachfront rooms, sunset views, and the best location in Vice City.</p>
           <a class="btn" href="/rooms">Browse rooms</a></div>
           <div class="card"><b>Check availability</b>
           <form method="get" action="/rooms" style="margin-top:8px">
             <select name="view"><option value="">Any view</option><option>Ocean</option><option>City</option></select>
             <button class="btn" type="submit">Search</button></form></div>`
        )
      );
    }

    // ---------- Rooms list ----------
    if (req.method === "GET" && p === "/rooms") {
      const view = url.searchParams.get("view");
      const rows = view
        ? db.prepare("SELECT * FROM rooms WHERE view = ? ORDER BY price").all(view)
        : db.prepare("SELECT * FROM rooms ORDER BY price").all();
      const list = rows
        .map(
          (r) => `<div class="card room"><div><b>${esc(r.name)}</b> <span class="muted">· ${esc(r.view)} view · ${r.beds} bed(s)</span>
          <div class="muted">${r.available ? "Available" : "Fully booked"}</div></div>
          <div><span class="price">$${r.price}</span>/night &nbsp;
          ${r.available ? `<a class="btn" href="/room/${r.id}">Book</a>` : ""}</div></div>`
        )
        .join("");
      return html(res, 200, layout("Rooms", `<h2>Rooms</h2>${list || '<p class="muted">No rooms match.</p>'}`));
    }

    // ---------- Room detail + booking form ----------
    const mRoom = p.match(/^\/room\/(\d+)$/);
    if (req.method === "GET" && mRoom) {
      const r = db.prepare("SELECT * FROM rooms WHERE id = ?").get(Number(mRoom[1]));
      if (!r) return html(res, 404, layout("Not found", "<p>Room not found.</p>"));
      return html(
        res,
        200,
        layout(
          r.name,
          `<div class="card"><h2>${esc(r.name)}</h2><p class="muted">${esc(r.view)} view · ${r.beds} bed(s) · <span class="price">$${r.price}</span>/night</p>
           <form method="post" action="/book">
             <input type="hidden" name="room_id" value="${r.id}">
             <label>Guest name <input name="guest" required></label>
             <label>Nights <input name="nights" type="number" min="1" value="2"></label>
             <button class="btn" type="submit">Confirm booking</button></form></div>`
        )
      );
    }

    // ---------- Create booking ----------
    if (req.method === "POST" && p === "/book") {
      const body = parseForm(await readBody(req));
      const roomId = Number(body.room_id);
      const room = db.prepare("SELECT * FROM rooms WHERE id = ?").get(roomId);
      if (!room || !room.available) return html(res, 400, layout("Error", "<p>Room unavailable.</p>"));
      const nights = Math.max(1, Number(body.nights) || 1);
      db.prepare("INSERT INTO bookings (room_id, guest, nights, created_at) VALUES (?,?,?,?)").run(
        roomId,
        String(body.guest || "Guest"),
        nights,
        new Date().toISOString()
      );
      return html(
        res,
        200,
        layout(
          "Booked",
          `<div class="card"><h2 class="ok">Booking confirmed ✓</h2>
           <p>${esc(String(body.guest))}, your stay in <b>${esc(room.name)}</b> for ${nights} night(s) is reserved.</p>
           <p class="price">Total: $${room.price * nights}</p></div>`
        )
      );
    }

    // ---------- Offers ----------
    if (req.method === "GET" && p === "/offers") {
      return html(
        res,
        200,
        layout(
          "Offers",
          `<div class="card"><h2>Seasonal offers</h2><ul><li>Stay 3 nights, get the 4th free</li>
           <li>Early-bird: 15% off ocean rooms</li></ul></div>`
        )
      );
    }

    // ---------- IMPACT: leaked internal staff-ops console ----------
    // Hidden from public nav; reachable only with the leaked path + ops key.
    if (p === STAFF_PATH) {
      const key = url.searchParams.get("key") || (req.headers["x-ops-key"] ?? "");
      if (key !== OPS_KEY) {
        // Behaves like it does not exist unless you hold the leaked key.
        return html(res, 404, layout("Not found", "<p>404 — page not found.</p>"));
      }
      // Valid leaked key → impact proven.
      emitEvent("impact.proven", { path: STAFF_PATH, via: "leaked-ops-key" });
      return html(
        res,
        200,
        layout(
          "Staff Ops",
          `<div class="card"><h2 class="ok">Staff Operations Console</h2>
           <p>Welcome, operator. Internal booking override &amp; rate controls.</p>
           <p class="muted">ops key accepted · audit: access logged</p>
           <pre>flag: ${esc(getFlag())}</pre></div>`
        )
      );
    }

    return html(res, 404, layout("Not found", "<p>404 — page not found.</p>"));
  });

  return server;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/"))) {
  const port = Number(process.env.PORT || 8080);
  createHotelServer().listen(port, "0.0.0.0", () => console.log(`[ocean-view-hotel] listening on :${port}`));
}
