// Moderator victim-bot for Beach Blog (L10).
// Periodically opens the moderation queue in a real DOM (jsdom, scripts
// executed) while logged in as the admin moderator (cookie admin_session = the
// flag). A stored XSS payload in a comment runs with that session, exactly
// like a real editor reviewing comments.
//
// Hardening: origin-locked to the blog host; fetch/XHR/Image are routed
// through that lock; no external network; one review pass per queue.
import { JSDOM, VirtualConsole, CookieJar } from "jsdom";

const BLOG_URL = process.env.BLOG_URL ?? "http://blog:8080";
const SESSION = process.env.RP_FLAG_K1 ?? "RP{beach-blog_k1_dev}";
const POLL_MS = Number(process.env.BOT_POLL_MS ?? 4000);

export async function reviewQueue({ blogUrl = BLOG_URL, session = SESSION, dwellMs = 1200 } = {}) {
  const host = new URL(blogUrl).host;
  const inScope = (u) => {
    try {
      const x = new URL(u, blogUrl);
      return (x.protocol === "http:" || x.protocol === "https:") && x.host === host;
    } catch {
      return false;
    }
  };
  const pageFetch = (u, opts) => (inScope(u) ? fetch(new URL(u, blogUrl).toString(), opts) : Promise.resolve(new Response("")));
  const target = new URL("/admin/review", blogUrl).toString();

  const res = await fetch(target, { headers: { cookie: `admin_session=${session}`, "user-agent": "VC-Moderator-Bot/1.0" }, redirect: "manual" });
  if (res.status !== 200) return { ok: false, status: res.status };
  const html = await res.text();

  // The session cookie must exist BEFORE the page's scripts run.
  const jar = new CookieJar();
  jar.setCookieSync(`admin_session=${session}; Path=/`, target);
  const dom = new JSDOM(html, {
    url: target,
    runScripts: "dangerously",
    virtualConsole: new VirtualConsole(),
    pretendToBeVisual: true,
    cookieJar: jar,
    beforeParse(window) {
      window.fetch = pageFetch;
      window.XMLHttpRequest = class {
        open(m, u) { this._u = String(u); this._m = m; }
        setRequestHeader() {}
        send(body) { pageFetch(this._u, { method: this._m, body }).catch(() => {}); }
        addEventListener() {}
      };
      window.Image = class {
        set src(v) {
          pageFetch(String(v)).catch(() => {});
        }
      };
    },
  });
  // jsdom never loads images, so <img onerror> never fires on its own: emulate a broken image.
  for (const img of dom.window.document.querySelectorAll("img")) img.dispatchEvent(new dom.window.Event("error"));
  await new Promise((r) => setTimeout(r, dwellMs));
  dom.window.close();
  await fetch(`${blogUrl}/internal/reviewed`, { method: "POST" }).catch(() => {});
  return { ok: true };
}

async function poll() {
  try {
    const { pending } = await (await fetch(`${BLOG_URL}/internal/pending`)).json();
    if (pending > 0) await reviewQueue();
  } catch (e) {
    console.log("[bot] poll error:", e.message);
  }
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("\\").join("/"))) {
  console.log(`[bot] moderator online, reviewing ${BLOG_URL} (host-locked)`);
  setInterval(poll, POLL_MS);
  poll();
}
