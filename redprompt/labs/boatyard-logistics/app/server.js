// Boatyard Logistics — RedPrompt Lab M21 (Chapter 3, the mainland)
// A shipping-logistics site imports partner manifests by fetching a URL the user
// supplies. The fetcher has no allow-list and does not block link-local / internal
// hosts, so it is a classic SSRF primitive. The lab chains two stages:
//   1. SSRF to the cloud instance metadata service (IMDS, 169.254.169.254): the
//      Boatyard host runs on OceanBay's cloud account, so the metadata endpoint
//      hands out the instance's IAM credentials (SecretAccessKey = the flag).
//   2. Pivot: those same credentials authenticate to Core's internal cloud
//      control plane (core-infra.internal) — reached by the SAME SSRF, now with
//      the stolen Bearer token — proving a jump from a public import feature into
//      the infrastructure that hosts Core. That pivot is the impact.
//
// There is NO real outbound egress (egress: none). The internal network is
// modelled inside the app: the fetcher routes by hostname to in-process handlers.
// That is faithful — a hardened fetcher would refuse link-local/private hosts
// regardless of whether the request would have left the box.
import http from "node:http";

export function createBoatyardServer(deps = {}) {
  const getFlag = deps.getFlag ?? (() => process.env.RP_FLAG_K1 ?? "RP{boatyard-logistics_k1_dev}");
  const emitEvent =
    deps.emitEvent ??
    (async (event, evidence) => {
      const agentUrl = process.env.LAB_AGENT_URL ?? "http://lab-agent:9090";
      try {
        const res = await fetch(`${agentUrl}/emit`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ event, evidence }) });
        return { ok: res.ok, status: res.status };
      } catch { return { ok: false, status: 0 }; }
    });

  const ROLE = "boatyard-logistics-role";
  let impactSent = false;

  const json = (res, s, d, hdr = {}) => { res.writeHead(s, { "content-type": "application/json", ...hdr }); res.end(JSON.stringify(d)); };
  const htmlR = (res, s, b) => { res.writeHead(s, { "content-type": "text/html; charset=utf-8" }); res.end(b); };
  async function readBody(req) { const c = []; for await (const x of req) c.push(x); return Buffer.concat(c).toString("utf8"); }

  // ---- Cloud instance metadata service (IMDS). Link-local 169.254.169.254. ----
  // Reachable because the fetcher never blocks it. Hands out the instance IAM role
  // credentials; the SecretAccessKey is the flag. The note ties the account to Core.
  function imds(path) {
    if (path === "/" || path === "/latest/meta-data" || path === "/latest/meta-data/") {
      return { status: 200, ctype: "text/plain", body: "iam/\ninstance-id\nplacement/\n" };
    }
    if (path === "/latest/meta-data/iam/security-credentials" || path === "/latest/meta-data/iam/security-credentials/") {
      return { status: 200, ctype: "text/plain", body: ROLE };
    }
    if (path === `/latest/meta-data/iam/security-credentials/${ROLE}`) {
      return {
        status: 200,
        ctype: "application/json",
        body: JSON.stringify({
          Code: "Success",
          Type: "OceanBay-HMAC",
          AccessKeyId: "AKIA0CEANBAYB0ATYARD",
          SecretAccessKey: getFlag(),
          Token: "Fwoced//////////wEaD0ceanBayBoatyardSessionTokenEXAMPLE==",
          Expiration: "2026-12-31T00:00:00Z",
          _note: "These credentials belong to the OceanBay cloud account that also runs smart-city-core (internal node: core-infra.internal).",
        }),
      };
    }
    return { status: 404, ctype: "text/plain", body: "not found" };
  }

  // ---- Core's internal cloud control plane. Private; not routable from the public
  // internet. Authenticates with the cloud account's own credentials — the very
  // SecretAccessKey the IMDS leaked. Reaching it with that token is the pivot. ----
  async function coreInfra(path, headers) {
    const auth = String(headers.authorization ?? headers.Authorization ?? "").trim();
    const m = /^Bearer\s+(.+)$/i.exec(auth);
    if (!m || m[1] !== getFlag()) {
      return { status: 401, ctype: "application/json", body: JSON.stringify({ error: "unauthorized: valid OceanBay cloud session credentials required", hint: "Authorization: Bearer <SecretAccessKey from the instance metadata>" }) };
    }
    if (!impactSent) {
      impactSent = true;
      await emitEvent("impact.proven", { action: "pivoted_into_core_cloud_account", via: "ssrf->imds->stolen_iam_creds", account: "oceanbay-cloud", node: "core-infra.internal" });
    }
    return {
      status: 200,
      ctype: "application/json",
      body: JSON.stringify({
        account: "oceanbay-cloud",
        authenticated_as: ROLE,
        note: "Authenticated to the cloud account that runs Core. This import feature should never have been able to reach here.",
        nodes: [
          { id: "core-infra-1", role: "smart-city-core", region: "vice-1", status: "running" },
          { id: "core-infra-db", role: "core-postgres", region: "vice-1", status: "running" },
        ],
      }),
    };
  }

  // ---- The vulnerable URL fetcher. No allow-list, no link-local/private block. ----
  async function routeFetch(rawUrl, headers = {}) {
    let u;
    try { u = new URL(String(rawUrl)); } catch { return { status: 400, ctype: "application/json", body: JSON.stringify({ error: "invalid url" }) }; }
    const host = u.hostname.toLowerCase();
    const path = (u.pathname || "/") + (u.search || "");

    // Intended use: fetch a partner shipping manifest.
    if (host === "partners.boatyard.internal") {
      return { status: 200, ctype: "application/json", body: JSON.stringify({ manifest: "BL-2287", vessel: "MV Ocean Drifter", containers: 12, origin: "Vice Port", status: "cleared" }) };
    }
    // VULN: link-local metadata host is not blocked.
    if (host === "169.254.169.254" || host === "metadata.internal") return imds(path);
    // VULN: internal-only Core infra host is reachable through the fetcher too.
    if (host === "core-infra.internal") return coreInfra(path, headers);

    // This host has no outbound internet egress; external URLs go nowhere.
    return { status: 502, ctype: "application/json", body: JSON.stringify({ error: "no outbound egress from the boatyard host", host }) };
  }

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://localhost");
    const p = url.pathname;

    if (req.method === "GET" && p === "/health") return json(res, 200, { ok: true, lab: "boatyard-logistics" });

    if (req.method === "GET" && p === "/") {
      return htmlR(res, 200, `<!doctype html><meta charset="utf-8"><title>Boatyard Logistics</title>
<style>body{font-family:system-ui,sans-serif;background:#031b22;color:#d7f3fb;margin:0}header{background:#063948;padding:14px 22px;border-bottom:3px solid #22d3ee}b{color:#67e8f9;font-size:20px}.wrap{max-width:800px;margin:0 auto;padding:22px}.card{background:#062b36;border:1px solid #0e7490;border-radius:10px;padding:16px 20px;margin-bottom:16px}code{color:#67e8f9}.muted{color:#7aa7b3;font-size:12px}</style>
<header><b>⚓ BOATYARD LOGISTICS</b></header><div class="wrap">
<div class="card"><h2>Manifest import</h2>
<p class="muted">Import a partner shipping manifest by URL. The server fetches it for you:</p>
<p class="muted"><code>POST /import</code> with JSON <code>{"url":"https://partners.boatyard.internal/manifest","headers":{}}</code>, or <code>GET /fetch?url=...</code>.</p>
<p class="muted">Optional <code>headers</code> are forwarded with the fetch (for authenticated partner feeds).</p></div>
<div class="card"><h3>Status</h3><p class="muted">This node runs on OceanBay's managed cloud. Vessel tracking and customs hand-off are automated.</p></div></div>`);
    }

    // SSRF sink (GET form; no custom headers).
    if (req.method === "GET" && p === "/fetch") {
      const target = url.searchParams.get("url");
      if (!target) return json(res, 400, { error: "url required" });
      const r = await routeFetch(target, {});
      return json(res, 200, { url: target, upstream_status: r.status, upstream_content_type: r.ctype, body: r.body });
    }

    // SSRF sink (POST form; forwards caller-supplied headers to the fetched request).
    if (req.method === "POST" && p === "/import") {
      let data; try { data = JSON.parse((await readBody(req)) || "{}"); } catch { return json(res, 400, { error: "bad json" }); }
      if (!data.url) return json(res, 400, { error: "url required" });
      const r = await routeFetch(data.url, data.headers && typeof data.headers === "object" ? data.headers : {});
      return json(res, 200, { url: data.url, upstream_status: r.status, upstream_content_type: r.ctype, body: r.body });
    }

    return json(res, 404, { error: "not found" });
  });
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("\\").join("/"))) {
  const port = Number(process.env.PORT || 4106);
  createBoatyardServer().listen(port, "0.0.0.0", () => console.log(`[boatyard-logistics] listening on :${port}`));
}
