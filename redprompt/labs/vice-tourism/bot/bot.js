// Tour-desk agent victim-bot for Vice City Tourism (L6).
// Polls the app's internal queue for reported links and "clicks" them while
// logged in (cookie vt_session = the agent's session). It follows redirects
// MANUALLY, one hop at a time, and ONLY to {app origin, attacker-box origin}:
// the open redirect is the vulnerability, but the bot never leaves the lab.
const APP_URL = process.env.APP_URL ?? "http://app:8080";
const ATTACKER_URL = process.env.ATTACKER_URL ?? "http://attacker:8081";
const SESSION = process.env.RP_FLAG_K1 ?? "RP{vice-tourism_k1_dev}";
const POLL_MS = Number(process.env.BOT_POLL_MS ?? 3000);

export async function visit(link, { appUrl = APP_URL, attackerUrl = ATTACKER_URL, session = SESSION, maxHops = 5 } = {}) {
  const appOrigin = new URL(appUrl).origin;
  const allowedOrigins = new Set([appOrigin, new URL(attackerUrl).origin]);

  // Reported links must point at the public tourism site (or be relative); the
  // bot only reuses path+query and always talks to its internal app URL.
  let target;
  try {
    const parsed = new URL(link, appUrl);
    const looksRelative = !/^[a-z][a-z0-9+.-]*:/i.test(String(link));
    if (!looksRelative && parsed.hostname !== new URL(appUrl).hostname && parsed.hostname !== "tourism") {
      console.log("[bot] blocked non-site link:", link);
      return { ok: false, reason: "blocked" };
    }
    target = new URL(parsed.pathname + parsed.search, appUrl).toString();
  } catch {
    return { ok: false, reason: "bad-url" };
  }

  const trail = [];
  for (let hop = 0; hop <= maxHops; hop++) {
    const u = new URL(target);
    if (!allowedOrigins.has(u.origin)) {
      console.log("[bot] blocked redirect off-lab:", target);
      trail.push({ url: target, blocked: true });
      return { ok: true, trail };
    }
    // Cookie is only sent to the app origin (browser cookie scoping).
    const headers = { "user-agent": "VC-TourDesk-Bot/1.0" };
    if (u.origin === appOrigin) headers.cookie = `vt_session=${session}`;
    let res;
    try {
      res = await fetch(target, { redirect: "manual", headers });
    } catch (e) {
      trail.push({ url: target, error: e.message });
      return { ok: true, trail };
    }
    trail.push({ url: target, status: res.status });
    const loc = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && loc) {
      target = new URL(loc, target).toString();
      continue;
    }
    break;
  }
  return { ok: true, trail };
}

async function poll() {
  try {
    const { pending = [] } = await (await fetch(`${APP_URL}/internal/queue`)).json();
    for (const item of pending) {
      await visit(item.url);
      await fetch(`${APP_URL}/internal/queue/done`, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ id: String(item.id) }).toString(),
      }).catch(() => {});
    }
  } catch (e) {
    console.log("[bot] poll error:", e.message);
  }
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("\\").join("/"))) {
  console.log(`[bot] tour-desk agent online, watching ${APP_URL} (origins: app + attacker box only)`);
  setInterval(poll, POLL_MS);
  poll();
}
