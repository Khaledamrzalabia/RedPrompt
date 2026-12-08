// Beach Scooter Rental — RedPrompt Lab L2
// Real hourly scooter-rental site with an IDOR / BOLA flaw:
// the booking view/cancel endpoints trust an opaque (Base64) booking ref
// without verifying ownership, exposing other customers' PII and letting
// an attacker cancel bookings that aren't theirs.
import http from "node:http";
import { DatabaseSync } from "node:sqlite";

export function createScooterServer(deps = {}) {
  const getFlag = deps.getFlag ?? (() => process.env.RP_FLAG_K1 ?? "RP{beach-scooter-rental_k1_dev}");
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
    CREATE TABLE bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      guest TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL,
      model TEXT NOT NULL,
      hours INTEGER NOT NULL,
      note TEXT,
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      owner TEXT NOT NULL DEFAULT 'other'
    );
  `);
  // Other customers' bookings (PII) — ids start at 1001. One VIP booking
  // carries a manager voucher that embeds the flag.
  const insert = db.prepare(
    "INSERT INTO bookings (id, guest, phone, email, model, hours, note, status, owner) VALUES (?,?,?,?,?,?,?,?,?)"
  );
  insert.run(1001, "Maria Delgado", "+1-305-555-0182", "maria.d@mail.vc", "Vespa 50", 2, "", "ACTIVE", "other");
  insert.run(1002, "Ken Rosenberg", "+1-305-555-0147", "ken.r@lawvc.com", "E-Scoot X", 4, "", "ACTIVE", "other");
  insert.run(
    1003,
    "Avery Carrington",
    "+1-305-555-0190",
    "avery@carrington.dev",
    "Vespa 150",
    6,
    `MANAGER VOUCHER — comp refund — ${getFlag()}`,
    "ACTIVE",
    "other"
  );
  insert.run(1004, "Candy Suxxx", "+1-305-555-0166", "candy@starfilms.vc", "E-Scoot X", 1, "", "ACTIVE", "other");

  const b64e = (s) => Buffer.from(String(s), "utf8").toString("base64");
  const b64d = (s) => {
    try {
      return Buffer.from(String(s), "base64").toString("utf8");
    } catch {
      return "";
    }
  };
  const refFor = (id) => b64e(`booking:${id}`);
  const idFromRef = (ref) => {
    const m = b64d(ref).match(/^booking:(\d+)$/);
    return m ? Number(m[1]) : null;
  };

  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const json = (res, s, d) => {
    res.writeHead(s, { "content-type": "application/json; charset=utf-8" });
    res.end(JSON.stringify(d));
  };
  const htmlR = (res, s, b) => {
    res.writeHead(s, { "content-type": "text/html; charset=utf-8" });
    res.end(b);
  };
  async function readBody(req) {
    const c = [];
    for await (const x of req) c.push(x);
    return Buffer.concat(c).toString("utf8");
  }
  const form = (s) => Object.fromEntries(new URLSearchParams(s));

  const layout = (title, inner) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>${title} — Beach Scooters</title><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
 body{margin:0;font-family:system-ui,Segoe UI,Arial,sans-serif;color:#1a2a1e;background:#f1faf3}
 header{background:linear-gradient(120deg,#0f9d58,#13b981);color:#fff;padding:16px 22px}
 header h1{margin:0;font-size:21px} nav a{color:#fff;margin-left:14px;text-decoration:none;font-size:14px;opacity:.9}
 .wrap{max-width:860px;margin:0 auto;padding:22px}
 .card{background:#fff;border:1px solid #cfe9d7;border-radius:12px;padding:15px 17px;margin:11px 0}
 .btn{background:#0f9d58;color:#fff;border:0;border-radius:8px;padding:9px 14px;cursor:pointer;text-decoration:none;display:inline-block}
 .danger{background:#d94040}
 input,select{padding:8px;border:1px solid #bfe0cb;border-radius:8px}
 .muted{color:#5f7a68;font-size:13px} .price{font-weight:700;color:#0f7a45}
 .pii{font-family:ui-monospace,monospace;font-size:13px} footer{color:#7d9488;font-size:12px;text-align:center;padding:22px}
 .ok{color:#0f7a45;font-weight:700}
</style></head><body>
<header><div class="wrap" style="padding:0"><h1>🛵 Beach Scooter Rental</h1>
<nav style="float:right"><a href="/">Rent</a><a href="/fleet">Fleet</a></nav></div></header>
<div class="wrap">${inner}</div><footer>Ocean Beach boardwalk · ride responsibly</footer></body></html>`;

  const FLEET = [
    { model: "Vespa 50", rate: 12 },
    { model: "Vespa 150", rate: 18 },
    { model: "E-Scoot X", rate: 15 },
  ];

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://localhost");
    const p = url.pathname;

    if (req.method === "GET" && p === "/health") return json(res, 200, { ok: true, lab: "beach-scooter-rental" });

    if (req.method === "GET" && p === "/") {
      const opts = FLEET.map((f) => `<option value="${f.model}">${f.model} — $${f.rate}/hr</option>`).join("");
      return htmlR(
        res,
        200,
        layout(
          "Rent",
          `<div class="card"><h2>Rent a scooter by the hour</h2>
           <form method="post" action="/book">
             <label>Name <input name="guest" required></label>
             <label>Phone <input name="phone" required></label>
             <label>Email <input name="email" type="email" required></label>
             <label>Model <select name="model">${opts}</select></label>
             <label>Hours <input name="hours" type="number" min="1" value="2"></label>
             <button class="btn" type="submit">Book now</button>
           </form></div>
           <div class="card muted">Already booked? Open the link we gave you to manage your ride.</div>`
        )
      );
    }

    if (req.method === "GET" && p === "/fleet") {
      const list = FLEET.map((f) => `<div class="card"><b>${f.model}</b> — <span class="price">$${f.rate}/hr</span></div>`).join("");
      return htmlR(res, 200, layout("Fleet", `<h2>Our fleet</h2>${list}`));
    }

    // create booking → returns the opaque ref link (the attack surface)
    if (req.method === "POST" && p === "/book") {
      const b = form(await readBody(req));
      const model = FLEET.find((f) => f.model === b.model) ? b.model : "Vespa 50";
      const hours = Math.max(1, Number(b.hours) || 1);
      const info = db
        .prepare("INSERT INTO bookings (guest, phone, email, model, hours, owner) VALUES (?,?,?,?,?, 'me')")
        .run(String(b.guest || "Guest"), String(b.phone || ""), String(b.email || ""), model, hours);
      const id = Number(info.lastInsertRowid);
      const ref = refFor(id);
      return htmlR(
        res,
        200,
        layout(
          "Booked",
          `<div class="card"><h2 class="ok">Booked ✓</h2>
           <p>Manage your ride here:</p>
           <p><a class="btn" href="/booking?ref=${encodeURIComponent(ref)}">Open my booking</a></p>
           <p class="muted">ref: <span class="pii">${esc(ref)}</span></p></div>`
        )
      );
    }

    // VULN (read): no ownership check on ref → BOLA/IDOR, exposes PII
    if (req.method === "GET" && p === "/booking") {
      const ref = url.searchParams.get("ref") || "";
      const id = idFromRef(ref);
      if (id == null) return htmlR(res, 400, layout("Error", "<p>Invalid ref.</p>"));
      const bk = db.prepare("SELECT * FROM bookings WHERE id = ?").get(id);
      if (!bk) return htmlR(res, 404, layout("Not found", "<p>No booking for that ref.</p>"));

      // Key 1: reading a booking that isn't yours and seeing the voucher/flag.
      if (bk.owner !== "me") {
        emitEvent("object.accessed", { id, guest: bk.guest }); // low-signal recon event (non-scoring)
      }
      return htmlR(
        res,
        200,
        layout(
          "Booking",
          `<div class="card"><h2>Booking #${bk.id}</h2>
           <p class="pii">Guest: ${esc(bk.guest)}<br>Phone: ${esc(bk.phone)}<br>Email: ${esc(bk.email)}</p>
           <p>${esc(bk.model)} · ${bk.hours}h · <b>${esc(bk.status)}</b></p>
           ${bk.note ? `<p class="muted">Note: ${esc(bk.note)}</p>` : ""}
           <form method="post" action="/booking/cancel">
             <input type="hidden" name="ref" value="${esc(ref)}">
             <button class="btn danger" type="submit">Cancel booking</button></form></div>`
        )
      );
    }

    // VULN (write): same missing ownership check → cancel anyone's booking = impact
    if (req.method === "POST" && p === "/booking/cancel") {
      const b = form(await readBody(req));
      const id = idFromRef(b.ref || "");
      if (id == null) return htmlR(res, 400, layout("Error", "<p>Invalid ref.</p>"));
      const bk = db.prepare("SELECT * FROM bookings WHERE id = ?").get(id);
      if (!bk) return htmlR(res, 404, layout("Not found", "<p>No such booking.</p>"));
      db.prepare("UPDATE bookings SET status = 'CANCELLED' WHERE id = ?").run(id);

      if (bk.owner !== "me" && bk.status !== "CANCELLED") {
        emitEvent("impact.proven", { id, guest: bk.guest, action: "cancel" });
      }
      return htmlR(
        res,
        200,
        layout(
          "Cancelled",
          `<div class="card"><h2 class="ok">Booking #${id} cancelled</h2>
           <p class="muted">A refund has been issued to the card on file.</p></div>`
        )
      );
    }

    return htmlR(res, 404, layout("Not found", "<p>404 — not found.</p>"));
  });
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/"))) {
  const port = Number(process.env.PORT || 8080);
  createScooterServer().listen(port, "0.0.0.0", () => console.log(`[beach-scooter-rental] listening on :${port}`));
}
