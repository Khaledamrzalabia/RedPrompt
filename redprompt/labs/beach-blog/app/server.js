// Beach Blog & Comments — RedPrompt Lab L10 (Layer-1 capstone)
// Real local-news blog: articles, public comments and a moderator review
// queue. Vulnerability: Stored XSS against the moderator.
//   * Comments are stored after a naive filter that only strips <script> tags.
//     Any other vector (<img onerror>, <svg onload>, ...) survives.
//   * Public pages escape comments, but the moderator's review queue renders
//     the stored body RAW — so the payload runs in the moderator's session.
//   * A moderator bot (jsdom, logged in as admin) reviews pending comments
//     periodically. Its session cookie is the lab flag.
// Impact: the stolen admin session opens /admin — the Starfish Island
// gateway staff entry (Layer-2 door).
import http from "node:http";
import crypto from "node:crypto";

export function createBlogServer(deps = {}) {
  const getFlag = deps.getFlag ?? (() => process.env.RP_FLAG_K1 ?? "RP{beach-blog_k1_dev}");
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

  const ADMIN_PASSWORD = crypto.randomBytes(12).toString("hex");
  const adminSessions = new Map(); // token -> admin user
  adminSessions.set(getFlag(), "moderator"); // the moderator bot's live session
  const posts = [
    { id: 1, title: "Neon Nights Return to Ocean Drive", by: "Lazlow", body: "The strip is lighting up again this weekend. Expect crowds, music and the best sunsets of the summer." },
    { id: 2, title: "Lifeguards Add a Fourth Tower", by: "VC Beach Desk", body: "Starting Monday, Tower 4 will cover the northern stretch. Swim between the flags." },
    { id: 3, title: "Starfish Island: Bridge Maintenance Notice", by: "City Works", body: "The Starfish Island bridge remains restricted to residents and staff until further notice." },
  ];
  const comments = []; // { id, post, author, body, status: pending|reviewed }
  const captures = [];
  let cid = 1;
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
  const adminOf = (req) => adminSessions.get(cookies(req.headers.cookie).admin_session) ?? null;

  // Naive anti-XSS filter: strips <script> tags only. (Bypass: any other vector.)
  const sanitize = (s) => String(s).replace(/<\/?script[^>]*>/gi, "").slice(0, 600);

  const layout = (title, inner) => `<!doctype html><html><head><meta charset="utf-8">
<title>${title} — Beach Blog</title><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
 body{margin:0;font-family:Georgia,serif;background:#f4f1ea;color:#1e2a2a}
 header{background:#1e6f6f;color:#fff;padding:16px 24px;display:flex;justify-content:space-between;align-items:center}
 header b{font-size:22px} header a{color:#fff;margin-left:14px;text-decoration:none;font-size:14px;font-family:system-ui}
 .wrap{max-width:780px;margin:0 auto;padding:22px}
 .card{background:#fff;border:1px solid #ddd6c6;border-radius:10px;padding:14px 18px;margin-bottom:14px}
 .btn{background:#1e6f6f;color:#fff;border:0;border-radius:6px;padding:8px 14px;cursor:pointer;font-family:system-ui}
 input,textarea{padding:8px;border:1px solid #cfc7b4;border-radius:6px;font:inherit;width:90%} .muted{color:#7a7566;font-size:12px;font-family:system-ui}
 footer{color:#8a8472;font-size:11px;text-align:center;padding:20px;font-family:system-ui}
</style></head><body>
<header><b>📰 The Beach Blog</b><nav><a href="/">Latest</a><a href="/collector">Request bin</a></nav></header>
<div class="wrap">${inner}</div><footer>Beach Blog · Internet Café, Ocean Drive · Moderated by the editors</footer></body></html>`;

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://localhost");
    const p = url.pathname;

    if (req.method === "GET" && p === "/health") return json(res, 200, { ok: true, lab: "beach-blog" });

    if (req.method === "GET" && p === "/") {
      return htmlR(
        res,
        200,
        layout(
          "Latest",
          posts
            .map((x) => `<div class="card"><h2><a href="/post/${x.id}" style="color:#1e6f6f;text-decoration:none">${esc(x.title)}</a></h2><div class="muted">by ${esc(x.by)}</div><p>${esc(x.body.slice(0, 120))}…</p></div>`)
            .join("")
        )
      );
    }

    let m = p.match(/^\/post\/(\d+)$/);
    if (req.method === "GET" && m) {
      const post = posts.find((x) => x.id === Number(m[1]));
      if (!post) return htmlR(res, 404, layout("Not found", "<p>No such article.</p>"));
      const approved = comments
        .filter((c) => c.post === post.id && c.status === "reviewed")
        .map((c) => `<div class="card"><b>${esc(c.author)}</b><div>${esc(c.body)}</div></div>`)
        .join("");
      const flash = url.searchParams.get("sent") ? `<div class="card" style="background:#e8f6ef">Thanks! Your comment is awaiting moderation.</div>` : "";
      return htmlR(
        res,
        200,
        layout(
          post.title,
          `<div class="card"><h1>${esc(post.title)}</h1><div class="muted">by ${esc(post.by)}</div><p>${esc(post.body)}</p></div>
           <h3>Comments</h3>${flash}${approved || '<p class="muted">No comments yet.</p>'}
           <div class="card"><h3>Leave a comment</h3><form method="post" action="/post/${post.id}/comments">
             <p><input name="author" placeholder="Your name"></p><p><textarea name="body" rows="3" placeholder="Your comment"></textarea></p>
             <button class="btn">Post comment</button></form><p class="muted">Comments are reviewed by an editor before they appear.</p></div>`
        )
      );
    }

    m = p.match(/^\/post\/(\d+)\/comments$/);
    if (req.method === "POST" && m) {
      const post = posts.find((x) => x.id === Number(m[1]));
      if (!post) return htmlR(res, 404, layout("Not found", "<p>No such article.</p>"));
      const b = form(await readBody(req));
      // Stored after the naive filter. Public pages escape it; the review queue does not.
      comments.push({ id: cid++, post: post.id, author: String(b.author || "Anonymous").slice(0, 40), body: sanitize(b.body || ""), status: "pending" });
      return htmlR(res, 302, "", { location: `/post/${post.id}?sent=1` });
    }

    // ---------- Moderator review queue (admin only) — renders bodies RAW ----------
    if (req.method === "GET" && p === "/admin/review") {
      if (!adminOf(req)) return htmlR(res, 302, "", { location: "/admin/login" });
      const pending = comments.filter((c) => c.status === "pending");
      const list = pending.length
        ? pending
            .map((c) => `<div class="card"><b>${esc(c.author)}</b> on article #${c.post}<div class="comment">${c.body}</div></div>`)
            .join("")
        : '<p class="muted">Queue is empty. 🎉</p>';
      return htmlR(res, 200, layout("Review queue", `<h2>Moderation queue (${pending.length})</h2>${list}`));
    }

    // ---------- Internal: moderator bot hooks (lab network only) ----------
    if (req.method === "GET" && p === "/internal/pending") {
      return json(res, 200, { pending: comments.filter((c) => c.status === "pending").length });
    }
    if (req.method === "POST" && p === "/internal/reviewed") {
      for (const c of comments) if (c.status === "pending") c.status = "reviewed";
      return json(res, 200, { ok: true });
    }

    // ---------- Exfil sink + player's request bin (lab has no internet egress) ----------
    if (req.method === "GET" && p === "/collect") {
      const c = (url.searchParams.get("c") || "").slice(0, 1000);
      if (c) captures.unshift({ at: new Date().toISOString(), data: c });
      if (captures.length > 50) captures.length = 50;
      res.writeHead(200, { "content-type": "image/gif" });
      return res.end(Buffer.from("R0lGODlhAQABAAAAACwAAAAAAQABAAA=", "base64"));
    }
    if (req.method === "GET" && p === "/collector") {
      const rows = captures.length
        ? captures.map((c) => `<tr><td class="muted">${esc(c.at)}</td><td><code>${esc(c.data)}</code></td></tr>`).join("")
        : `<tr><td colspan="2" class="muted">Nothing captured yet. Send data to /collect?c=...</td></tr>`;
      return htmlR(res, 200, layout("Request bin", `<div class="card"><h2>📥 Your request bin</h2><table style="width:100%;font-size:13px"><tr><th>Time</th><th>Data</th></tr>${rows}</table></div>`));
    }

    // ---------- Admin: login + Starfish Island gateway staff entry ----------
    if (p === "/admin/login") {
      if (req.method === "POST") {
        const b = form(await readBody(req));
        if (b.user === "moderator" && b.password === ADMIN_PASSWORD) {
          const t = crypto.randomBytes(16).toString("hex");
          adminSessions.set(t, "moderator");
          return htmlR(res, 302, "", { location: "/admin", "set-cookie": `admin_session=${t}; Path=/` });
        }
        return htmlR(res, 200, layout("Admin login", `<div class="card"><p style="color:#b03a2e">Invalid credentials.</p><a href="/admin/login">Try again</a></div>`));
      }
      return htmlR(
        res,
        200,
        layout(
          "Admin login",
          `<div class="card" style="max-width:340px"><h2>Editors only</h2><form method="post"><p><input name="user" placeholder="Username"></p><p><input name="password" type="password" placeholder="Password"></p><button class="btn">Sign in</button></form></div>`
        )
      );
    }
    if (req.method === "GET" && p === "/admin") {
      const who = adminOf(req);
      if (!who) return htmlR(res, 302, "", { location: "/admin/login" });
      // The bot only ever opens /admin/review. Any /admin hit with the stolen session is the player.
      if (!impactSent) {
        impactSent = true;
        await emitEvent("impact.proven", { action: "admin_session_reused", user: who });
      }
      return htmlR(
        res,
        200,
        layout(
          "Admin",
          `<div class="card"><h2>Editors' desk — welcome, ${esc(who)}</h2>
           <p><a href="/admin/review">Moderation queue</a></p></div>
           <div class="card" style="border-left:6px solid #1e6f6f"><h3>🌉 Starfish Island Gateway — staff entry</h3>
             <p>Bridge control pre-authorisation for press staff. Your editor account is cleared for the Starfish Island gateway.</p>
             <p class="muted">Gateway access token issued — the bridge will recognise you at the checkpoint.</p></div>
           <div class="card"><h3>System log</h3><pre>ANOMALY — escalated to Smart City Core</pre></div>`
        )
      );
    }

    return htmlR(res, 404, layout("Not found", "<p>404 — page not found.</p>"));
  });
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("\\").join("/"))) {
  const port = Number(process.env.PORT || 8080);
  createBlogServer().listen(port, "0.0.0.0", () => console.log(`[beach-blog] listening on :${port}`));
}
