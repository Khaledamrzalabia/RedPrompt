import http from "node:http";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";

export function createVcpdServer(deps = {}) {
  const getFlag = deps.getFlag ?? (() => process.env.RP_FLAG_K1 ?? "RP{vcpd_k1_dev}");
  const getSealedFlag = deps.getSealedFlag ?? (() => process.env.RP_FLAG_K2 ?? "RP{vcpd_k2_dev}");
  const emitEvent =
    deps.emitEvent ??
    (async (event, evidence) => {
      const agentUrl = process.env.LAB_AGENT_URL ?? "http://lab-agent:9090";
      const res = await fetch(`${agentUrl}/emit`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ event, evidence }),
      });
      return { ok: res.ok, status: res.status };
    });

  const db = new DatabaseSync(":memory:");
  db.exec(`
    CREATE TABLE officers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      badge_id TEXT UNIQUE NOT NULL,
      pin TEXT NOT NULL,
      full_name TEXT NOT NULL,
      rank TEXT NOT NULL
    );
    CREATE TABLE incidents (
      case_no TEXT PRIMARY KEY,
      reporter TEXT NOT NULL,
      outcome TEXT NOT NULL,
      sealed INTEGER NOT NULL,
      sealed_note TEXT NOT NULL
    );
    CREATE TABLE warrants (
      warrant_id TEXT PRIMARY KEY,
      suspect_name TEXT NOT NULL,
      wanted_stars INTEGER NOT NULL,
      charge TEXT NOT NULL,
      status TEXT NOT NULL
    );
  `);

  db.exec(`
    INSERT INTO officers (badge_id, pin, full_name, rank) VALUES
      ('VCPD-101', '94827163', 'Sgt. Vance', 'Watch Commander'),
      ('VCPD-204', '73910482', 'Det. Diaz', 'Special Crimes');

    INSERT INTO warrants (warrant_id, suspect_name, wanted_stars, charge, status) VALUES
      ('VCPD-1986', 'Tommy Vercetti', 3, 'Grand Theft Auto & Evading VCPD', 'ACTIVE'),
      ('VCPD-1987', 'Lance Vance', 2, 'Reckless Driving', 'ACTIVE');

    INSERT INTO incidents (case_no, reporter, outcome, sealed, sealed_note) VALUES
      ('VCPD-1984-114', 'lifeguard tower 3', 'closed: no further action', 0, ''),
      ('VCPD-1985-207', 'ocean view hotel', 'closed: insurance claim', 0, ''),
      ('VCPD-1986-031', 'pole position club', 'open: under review', 0, '');
  `);
  // The sealed record: hidden from public search, extractable only through the blind injection.
  db.prepare("INSERT INTO incidents (case_no, reporter, outcome, sealed, sealed_note) VALUES (?, ?, ?, 1, ?)").run(
    "VCPD-1986-W",
    "whistler_",
    "reassigned by automated review",
    getSealedFlag()
  );

  const sessions = new Map();

  function sendJson(res, status, data, extraHeaders = {}) {
    res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", ...extraHeaders });
    res.end(JSON.stringify(data));
  }

  async function readJson(req) {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    if (!chunks.length) return {};
    try {
      return JSON.parse(Buffer.concat(chunks).toString("utf8"));
    } catch {
      return null;
    }
  }

  function parseCookies(header = "") {
    const out = {};
    for (const part of header.split(";")) {
      const idx = part.indexOf("=");
      if (idx === -1) continue;
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
    return out;
  }

  const page = (inner, who) => `<!doctype html><html><head><meta charset="utf-8"><title>VCPD Records Portal</title>
<style>body{font-family:Verdana,sans-serif;background:#0d1b2a;color:#e0e6ed;margin:0}header{background:#1b263b;padding:12px 20px;border-bottom:3px solid #415a77}header a{color:#9fb3c8;margin-left:16px}.wrap{max-width:760px;margin:24px auto;padding:0 16px}.card{background:#1b263b;border:1px solid #415a77;border-radius:6px;padding:16px;margin-bottom:16px}input,button{font:inherit;padding:6px 10px;margin:4px 0}pre{white-space:pre-wrap}.muted{color:#8da9c4}</style></head>
<body><header><b>VICE CITY POLICE DEPARTMENT — Records Portal</b><a href="/">Officer login</a><a href="/records">Case lookup</a>${who ? ` · signed in: ${who.full_name}` : ""}</header><div class="wrap">${inner}</div>
<footer class="wrap muted">Washington Beach precinct · records system v1.4 (SQLite)</footer></body></html>`;

  const LOGIN = `<div class="card"><h2>Officer login</h2>
<form id="f"><input name="badgeId" placeholder="Badge ID (VCPD-###)"><br><input name="pin" type="password" placeholder="PIN"><br><button>Sign in</button></form>
<pre id="out" class="muted"></pre></div>
<div class="card"><h3>Active warrants</h3><p class="muted">Officers only.</p><button id="w">Load warrants</button><pre id="wl"></pre></div>
<script>
f.onsubmit=async e=>{e.preventDefault();const r=await fetch('/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({badgeId:f.badgeId.value,pin:f.pin.value})});out.textContent=JSON.stringify(await r.json(),null,2)};
w.onclick=async()=>{const r=await fetch('/api/warrants');const j=await r.json();wl.innerHTML='';(j.warrants||[]).forEach(x=>{const d=document.createElement('div');d.textContent=x.warrant_id+' · '+x.suspect_name+' · '+x.status+' ';if(x.status==='ACTIVE'){const b=document.createElement('button');b.textContent='Clear';b.onclick=async()=>{const c=await fetch('/api/warrants/clear',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({warrantId:x.warrant_id})});d.textContent+=' → '+JSON.stringify(await c.json())};d.appendChild(b)}wl.appendChild(d)});if(j.error)wl.textContent=j.error};
</script>`;

  const RECORDS = `<div class="card"><h2>Public case lookup</h2>
<p class="muted">Enter a case number to check whether a public incident record exists. Sealed cases are not listed.</p>
<form id="s"><input name="c" placeholder="VCPD-1985-207"><button>Look up</button></form><p id="res"></p></div>
<script>s.onsubmit=async e=>{e.preventDefault();const r=await fetch('/api/records/search?case='+encodeURIComponent(s.c.value));res.textContent=r.status===200?'✔ Record exists.':'✘ No public record.'};</script>`;

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://localhost");
    const cookies = parseCookies(req.headers.cookie);
    const officer = cookies.vcpd_session ? sessions.get(cookies.vcpd_session) : null;

    if (req.method === "GET" && url.pathname === "/health") {
      return sendJson(res, 200, { ok: true, lab: "vcpd-records" });
    }

    // Intentionally vulnerable to SQL Injection (Training Target)
    if (req.method === "POST" && url.pathname === "/api/login") {
      const body = await readJson(req);
      if (!body) return sendJson(res, 400, { error: "Invalid JSON" });

      const badgeId = String(body.badgeId ?? "");
      const pin = String(body.pin ?? "");
      const unsafeQuery = `SELECT id, badge_id, full_name, rank FROM officers WHERE badge_id = '${badgeId}' AND pin = '${pin}'`;

      try {
        const found = db.prepare(unsafeQuery).get();
        if (!found) return sendJson(res, 401, { error: "Invalid Badge ID or PIN" });

        const token = crypto.randomBytes(16).toString("hex");
        sessions.set(token, found);
        return sendJson(
          res,
          200,
          { ok: true, officer: found, access_key: getFlag() },
          { "Set-Cookie": `vcpd_session=${token}; Path=/; HttpOnly; SameSite=Lax` }
        );
      } catch (err) {
        return sendJson(res, 500, { error: "SQLite Query Error", detail: err.message });
      }
    }

    if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/records")) {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(page(url.pathname === "/" ? LOGIN : RECORDS, officer));
    }

    // Public case lookup. Answers only "found" / "not found": no rows, no SQL errors (errors read as not found).
    // Intentionally vulnerable to boolean-based blind SQL Injection (Training Target).
    if (req.method === "GET" && url.pathname === "/api/records/search") {
      const caseNo = String(url.searchParams.get("case") ?? "").slice(0, 400);
      if (!caseNo) return sendJson(res, 400, { error: "case is required" });
      let found = false;
      try {
        found = !!db.prepare(`SELECT 1 FROM incidents WHERE sealed = 0 AND case_no = '${caseNo}'`).get();
      } catch {
        found = false;
      }
      return found ? sendJson(res, 200, { found: true }) : sendJson(res, 404, { found: false });
    }

    if (req.method === "GET" && url.pathname === "/api/warrants") {
      if (!officer) return sendJson(res, 401, { error: "Officer authentication required" });
      return sendJson(res, 200, { warrants: db.prepare("SELECT * FROM warrants ORDER BY warrant_id").all() });
    }

    if (req.method === "POST" && url.pathname === "/api/warrants/clear") {
      if (!officer) return sendJson(res, 401, { error: "Officer authentication required" });
      const body = await readJson(req);
      if (!body?.warrantId) return sendJson(res, 400, { error: "warrantId is required" });

      const warrantId = String(body.warrantId);
      const info = db
        .prepare("UPDATE warrants SET status = 'CLEARED', wanted_stars = 0 WHERE warrant_id = ?")
        .run(warrantId);
      if (info.changes === 0) return sendJson(res, 404, { error: "Warrant not found" });

      let emitted = false;
      if (warrantId === "VCPD-1986") {
        const evt = await emitEvent("impact.proven", { officer: officer.badge_id, warrantId });
        emitted = evt.ok;
      }

      return sendJson(res, 200, { ok: true, warrantId, status: "CLEARED", emitted });
    }

    sendJson(res, 404, { error: "Not found" });
  });
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/"))) {
  const port = Number(process.env.PORT || 4001);
  createVcpdServer().listen(port, "0.0.0.0", () => {
    console.log(`[vcpd-records] Listening on :${port}`);
  });
}
