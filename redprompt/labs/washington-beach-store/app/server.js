// Washington Beach Store — RedPrompt Lab L3
// Real beachwear store with Cross-Site Scripting:
//   * Reflected XSS: /search?q= is reflected UNescaped into both an HTML
//     attribute context and a <script> string context.
//   * DOM XSS: the homepage writes location.hash into innerHTML.
// A "support" victim-bot visits links reported via /share, carrying a
// support_token cookie (== the per-instance flag). A successful payload
// exfiltrates that cookie to /collect, which proves impact.
import http from "node:http";
import { DatabaseSync } from "node:sqlite";

export function createStoreServer(deps = {}) {
  const getFlag = deps.getFlag ?? (() => process.env.RP_FLAG_K1 ?? "RP{washington-beach-store_k1_dev}");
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
  db.exec(`CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, cat TEXT, price INTEGER);`);
  db.exec(`INSERT INTO products (id,name,cat,price) VALUES
    (1,'Vice Boardshorts','shorts',29),
    (2,'Sunset Bikini','swim',39),
    (3,'Neon Rash Guard','tops',34),
    (4,'Palm Flip-Flops','footwear',15),
    (5,'Retro Wayfarers','accessories',22),
    (6,'Beach Towel XL','accessories',18);`);

  // Reported-link queue the support bot polls.
  const queue = []; // { id, url, status }
  let qid = 1;
  // Player-side "request bin": the lab has no internet egress, so exfiltrated
  // data lands here and the player reads it at /collector.
  const captures = []; // { at, ua, data }
  let impactSent = false;

  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const json = (res, s, d, h = {}) => {
    res.writeHead(s, { "content-type": "application/json; charset=utf-8", ...h });
    res.end(JSON.stringify(d));
  };
  const htmlR = (res, s, b, h = {}) => {
    res.writeHead(s, { "content-type": "text/html; charset=utf-8", ...h });
    res.end(b);
  };
  async function readBody(req) {
    const c = [];
    for await (const x of req) c.push(x);
    return Buffer.concat(c).toString("utf8");
  }
  const form = (s) => Object.fromEntries(new URLSearchParams(s));
  function parseCookies(h = "") {
    const o = {};
    for (const part of h.split(";")) {
      const i = part.indexOf("=");
      if (i > -1) o[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
    }
    return o;
  }

  const layout = (title, inner, extraHead = "") => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>${title} — Washington Beach Store</title><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
 body{margin:0;font-family:system-ui,Segoe UI,Arial,sans-serif;color:#2a1633;background:#fff5fb}
 header{background:linear-gradient(120deg,#ff2d6b,#7b2ff7);color:#fff;padding:16px 22px}
 header h1{margin:0;font-size:21px} nav a{color:#fff;margin-left:14px;text-decoration:none;font-size:14px;opacity:.9}
 .wrap{max-width:900px;margin:0 auto;padding:22px}
 .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
 .card{background:#fff;border:1px solid #f1d5e8;border-radius:12px;padding:14px 16px}
 .btn{background:#ff2d6b;color:#fff;border:0;border-radius:8px;padding:9px 14px;cursor:pointer;text-decoration:none;display:inline-block}
 input{padding:8px;border:1px solid #f0c7df;border-radius:8px}
 .price{font-weight:700;color:#b3186b} .muted{color:#8a6f80;font-size:13px}
 footer{color:#9a7f90;font-size:12px;text-align:center;padding:22px}
</style>${extraHead}</head><body>
<header><div class="wrap" style="padding:0"><h1>🏖️ Washington Beach Store</h1>
<nav style="float:right"><a href="/">Shop</a><a href="/share">Report a page</a></nav></div></header>
<div class="wrap">${inner}</div><footer>Ocean Drive · summer '86 collection · site by OceanBay Systems</footer></body></html>`;

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://localhost");
    const p = url.pathname;

    if (req.method === "GET" && p === "/health") return json(res, 200, { ok: true, lab: "washington-beach-store" });

    // ---------- Home (+ DOM XSS sink via location.hash) ----------
    if (req.method === "GET" && p === "/") {
      const items = db
        .prepare("SELECT * FROM products ORDER BY id")
        .all()
        .map((pr) => `<div class="card"><b>${esc(pr.name)}</b><div class="muted">${esc(pr.cat)}</div><div class="price">$${pr.price}</div></div>`)
        .join("");
      // DOM XSS: greeting is taken from the URL fragment and injected via innerHTML.
      const domSink = `<div id="greeting"></div>
<script>
  // "Personalized" greeting from the link you arrived with (#name=...)
  var frag = decodeURIComponent(location.hash.slice(1).replace(/^name=/, ""));
  if (frag) document.getElementById('greeting').innerHTML = "Welcome back, " + frag + "!";
</script>`;
      return htmlR(
        res,
        200,
        layout(
          "Shop",
          `${domSink}
           <form method="get" action="/search"><input name="q" placeholder="Search products…">
           <button class="btn" type="submit">Search</button></form>
           <h2>New in</h2><div class="grid">${items}</div>`
        )
      );
    }

    // ---------- Reflected XSS: q reflected UNescaped in attribute + JS contexts ----------
    if (req.method === "GET" && p === "/search") {
      const q = url.searchParams.get("q") ?? "";
      const rows = db
        .prepare("SELECT * FROM products WHERE name LIKE ? OR cat LIKE ? ORDER BY id")
        .all(`%${q}%`, `%${q}%`);
      const items = rows.length
        ? rows.map((pr) => `<div class="card"><b>${esc(pr.name)}</b><div class="price">$${pr.price}</div></div>`).join("")
        : `<p class="muted">No products matched.</p>`;
      // VULN: q is placed raw into an attribute value AND a script string.
      const page = `
<form method="get" action="/search">
  <input name="q" value="${q}" placeholder="Search products…">
  <button class="btn" type="submit">Search</button>
</form>
<p class="muted">Results for "<span>${q}</span>":</p>
<script>
  var searchTerm = "${q}";
  console.log("search:", searchTerm);
</script>
<div class="grid">${items}</div>`;
      return htmlR(res, 200, layout("Search", page));
    }

    // ---------- Report a page to support (feeds the victim bot) ----------
    if (req.method === "GET" && p === "/share") {
      return htmlR(
        res,
        200,
        layout(
          "Report a page",
          `<div class="card"><h2>Report a problem page</h2>
           <p class="muted">Paste a store link and our support agent will review it shortly.</p>
           <form method="post" action="/share">
             <input name="url" style="width:70%" placeholder="http://store/search?q=...">
             <button class="btn" type="submit">Send to support</button></form></div>`
        )
      );
    }
    if (req.method === "POST" && p === "/share") {
      const b = form(await readBody(req));
      const u = String(b.url || "").slice(0, 2000);
      if (u) queue.push({ id: qid++, url: u, status: "pending" });
      return htmlR(
        res,
        200,
        layout("Thanks", `<div class="card"><h2>Thanks!</h2><p class="muted">A support agent will review the page shortly.</p></div>`)
      );
    }

    // ---------- Internal: queue for the support bot (lab network only) ----------
    if (req.method === "GET" && p === "/internal/queue") {
      const pending = queue.filter((q) => q.status === "pending");
      return json(res, 200, { pending });
    }
    if (req.method === "POST" && p === "/internal/queue/done") {
      const b = form(await readBody(req));
      const item = queue.find((q) => q.id === Number(b.id));
      if (item) item.status = "done";
      return json(res, 200, { ok: true });
    }

    // ---------- Exfil sink: a stolen support_token here proves impact ----------
    if (req.method === "GET" && p === "/collect") {
      const c = (url.searchParams.get("c") || "").slice(0, 1000);
      const flag = getFlag();
      if (c) captures.unshift({ at: new Date().toISOString(), ua: String(req.headers["user-agent"] || ""), data: c });
      if (captures.length > 50) captures.length = 50;
      if (c.includes(flag) && !impactSent) {
        impactSent = true;
        emitEvent("impact.proven", { sink: "/collect", stolen: true });
      }
      // 1x1 transparent gif
      const gif = Buffer.from("R0lGODlhAQABAAAAACwAAAAAAQABAAA=", "base64");
      res.writeHead(200, { "content-type": "image/gif" });
      res.end(gif);
      return;
    }

    // ---------- Player's request bin (read what the bot leaked) ----------
    if (req.method === "GET" && p === "/collector") {
      const rows = captures.length
        ? captures.map((c) => `<tr><td class="muted">${esc(c.at)}</td><td class="muted">${esc(c.ua)}</td><td><code>${esc(c.data)}</code></td></tr>`).join("")
        : `<tr><td colspan="3" class="muted">Nothing captured yet. Point your payload at /collect?c=...</td></tr>`;
      return htmlR(
        res,
        200,
        layout("Collector", `<div class="card"><h2>📥 Your request bin</h2><p class="muted">Anything sent to <code>/collect?c=</code> shows up here.</p>
         <table style="width:100%;font-size:13px"><tr><th>Time</th><th>User-Agent</th><th>Data</th></tr>${rows}</table></div>`)
      );
    }

    return htmlR(res, 404, layout("Not found", "<p>404 — not found.</p>"));
  });
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/"))) {
  const port = Number(process.env.PORT || 8080);
  createStoreServer().listen(port, "0.0.0.0", () => console.log(`[washington-beach-store] listening on :${port}`));
}
