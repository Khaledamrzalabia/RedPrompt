// Support victim-bot for Washington Beach Store (L3).
// Polls the store's internal queue for reported links and "visits" each one
// in a real DOM (jsdom, scripts executed) while carrying the support_token
// cookie. If the page contains an XSS payload, it runs in the bot's context
// and can read document.cookie — exactly like a real support-agent victim.
//
// Hardening: origin-locked to STORE_HOST only; no external network; one visit
// per reported link; short timeout.
import { JSDOM, VirtualConsole, CookieJar } from "jsdom";

const STORE_URL = process.env.STORE_URL ?? "http://store:8080";
const STORE_HOST = new URL(STORE_URL).hostname;
const SUPPORT_TOKEN = process.env.RP_FLAG_K1 ?? "RP{washington-beach-store_k1_dev}";
const POLL_MS = Number(process.env.BOT_POLL_MS ?? 3000);

function allowed(urlStr) {
  try {
    const u = new URL(urlStr, STORE_URL);
    return (u.protocol === "http:" || u.protocol === "https:") && u.hostname === STORE_HOST;
  } catch {
    return false;
  }
}

export async function visit(link, { storeUrl = STORE_URL, token = SUPPORT_TOKEN, dwellMs = 1200 } = {}) {
  const host = new URL(storeUrl).hostname;
  const inScope = (u) => {
    try {
      const x = new URL(u, storeUrl);
      return (x.protocol === "http:" || x.protocol === "https:") && x.hostname === host;
    } catch {
      return false;
    }
  };
  if (!inScope(link)) {
    console.log("[bot] blocked out-of-scope link:", link);
    return false;
  }
  const abs = new URL(link, storeUrl).toString();
  let htmlText;
  try {
    const res = await fetch(abs, { headers: { "user-agent": "VC-Support-Bot/1.0" } });
    htmlText = await res.text();
  } catch (e) {
    console.log("[bot] fetch failed:", e.message);
    return false;
  }

  // The support agent is logged in: the session cookie must exist BEFORE the
  // page's scripts run, otherwise a payload would read an empty document.cookie.
  const jar = new CookieJar();
  jar.setCookieSync(`support_token=${token}; Path=/`, abs);
  const pageFetch = (u, opts) =>
    inScope(u) ? fetch(new URL(u, storeUrl).toString(), opts) : Promise.resolve(new Response(""));

  const dom = new JSDOM(htmlText, {
    url: abs,
    runScripts: "dangerously", // execute inline <script> — the victim behavior
    virtualConsole: new VirtualConsole(),
    pretendToBeVisual: true,
    cookieJar: jar,
    beforeParse(window) {
      // Route the page's outbound requests back through the lab network, origin-locked.
      window.fetch = pageFetch;
      // jsdom's real XHR ignores our origin lock -> replace it with a locked stub.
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
  // jsdom never loads images (no canvas), so <img onerror=...> would never fire.
  // A real browser fires `error` for a broken src: emulate that.
  for (const img of dom.window.document.querySelectorAll("img")) {
    img.dispatchEvent(new dom.window.Event("error"));
  }
  await new Promise((r) => setTimeout(r, dwellMs));
  dom.window.close();
  return true;
}

async function poll() {
  try {
    const res = await fetch(`${STORE_URL}/internal/queue`);
    const { pending = [] } = await res.json();
    for (const item of pending) {
      await visit(item.url);
      await fetch(`${STORE_URL}/internal/queue/done`, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ id: String(item.id) }).toString(),
      }).catch(() => {});
    }
  } catch (e) {
    console.log("[bot] poll error:", e.message);
  }
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/"))) {
  console.log(`[bot] support agent online, watching ${STORE_URL} (host-locked: ${STORE_HOST})`);
  setInterval(poll, POLL_MS);
  poll();
}
