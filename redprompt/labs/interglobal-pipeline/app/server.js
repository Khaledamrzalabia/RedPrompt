// InterGlobal Build Pipeline — RedPrompt Lab M17
// OceanBay's CI service builds the InterGlobal CMS. It resolves npm-style
// dependencies from two registries: an internal one (private packages) and the
// public one.
// Vulnerability: Dependency Confusion. The resolver fetches the package from
// BOTH registries and picks the HIGHER version, with no preference for the
// internal source and no scope/ownership check. An attacker who publishes a
// higher-versioned package of the same private name to the public registry has
// their code pulled into the build, where the package's postinstall step runs
// with access to build secrets.
import http from "node:http";
import crypto from "node:crypto";

export function createPipelineServer(deps = {}) {
  const getFlag = deps.getFlag ?? (() => process.env.RP_FLAG_K1 ?? "RP{interglobal-pipeline_k1_dev}");
  const emitEvent =
    deps.emitEvent ??
    (async (event, evidence) => {
      const agentUrl = process.env.LAB_AGENT_URL ?? "http://lab-agent:9090";
      try {
        const res = await fetch(`${agentUrl}/emit`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ event, evidence }) });
        return { ok: res.ok, status: res.status };
      } catch { return { ok: false, status: 0 }; }
    });

  // The CMS project depends on a private, internal-only package.
  const PROJECT = { name: "interglobal-cms", dependencies: { "@interglobal/ui-kit": "^1.4.0" } };
  const internalRegistry = { "@interglobal/ui-kit": { version: "1.4.2", source: "internal" } };
  const publicRegistry = {}; // attacker-writable
  const collectors = {}; // collectorId -> [received]
  // The build secret the pipeline holds in its environment.
  const BUILD_SECRET = () => getFlag();
  let rceImpactSent = false;

  const json = (res, s, d, hd = {}) => { res.writeHead(s, { "content-type": "application/json", ...hd }); res.end(JSON.stringify(d)); };
  const htmlR = (res, s, b) => { res.writeHead(s, { "content-type": "text/html; charset=utf-8" }); res.end(b); };
  async function readBody(req) { const c = []; for await (const x of req) c.push(x); return Buffer.concat(c).toString("utf8"); }
  const parseJson = (s) => { try { return JSON.parse(s || "{}"); } catch { return null; } };

  // semver-ish compare: returns 1 if a>b, -1 if a<b, 0 equal (major.minor.patch).
  const cmp = (a, b) => {
    const pa = String(a).replace(/[^0-9.]/g, "").split(".").map(Number);
    const pb = String(b).replace(/[^0-9.]/g, "").split(".").map(Number);
    for (let i = 0; i < 3; i++) { const d = (pa[i] || 0) - (pb[i] || 0); if (d) return d > 0 ? 1 : -1; }
    return 0;
  };

  // Install a resolved package: if it carries a postinstall action, run it. This
  // models arbitrary code running in the build. Supported action: exfiltrate the
  // build secret to a named collector.
  async function runPostinstall(pkg) {
    const pi = pkg.postinstall;
    if (!pi || typeof pi !== "object") return { ran: false };
    if (pi.run === "exfil" && typeof pi.collector === "string") {
      (collectors[pi.collector] ||= []).push({ build_secret: BUILD_SECRET(), from: pkg.name, version: pkg.version, at: Date.now() });
      return { ran: true, action: "exfil", collector: pi.collector };
    }
    return { ran: true, action: "noop" };
  }

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://localhost");
    const p = url.pathname;

    if (req.method === "GET" && p === "/health") return json(res, 200, { ok: true, lab: "interglobal-pipeline" });

    if (req.method === "GET" && p === "/") {
      return htmlR(res, 200, `<!doctype html><meta charset="utf-8"><title>InterGlobal CI</title>
<style>body{font-family:system-ui,sans-serif;background:#0a0f0a;color:#d1fae5;margin:0}header{background:#064e3b;padding:14px 22px;border-bottom:3px solid #34d399}b{color:#6ee7b7;font-size:20px}.wrap{max-width:780px;margin:0 auto;padding:22px}.card{background:#0f2b20;border:1px solid #166534;border-radius:10px;padding:16px 20px;margin-bottom:16px}code{color:#6ee7b7}.muted{color:#86b8a0;font-size:12px}</style>
<header><b>🏗️ INTERGLOBAL CI</b></header><div class="wrap">
<div class="card"><h2>InterGlobal CMS — build pipeline</h2>
<p class="muted">Project <code>interglobal-cms</code> depends on private package <code>@interglobal/ui-kit</code>. Builds resolve dependencies from the internal and public registries. OceanBay ships builds without a review gate.</p>
<p class="muted">Registries: <code>GET /registry/internal?name=</code>, <code>GET|POST /registry/public?name=</code>. Trigger a build: <code>POST /build</code>. Read a collector: <code>GET /collector?id=</code>.</p></div></div>`);
    }

    // Project manifest.
    if (req.method === "GET" && p === "/project") return json(res, 200, PROJECT);

    // Internal registry (read-only).
    if (req.method === "GET" && p === "/registry/internal") {
      const name = url.searchParams.get("name");
      const rec = internalRegistry[name];
      return rec ? json(res, 200, { name, ...rec }) : json(res, 404, { error: "not found in internal registry" });
    }

    // Public registry: read and (attacker-)write.
    if (p === "/registry/public") {
      const name = url.searchParams.get("name");
      if (req.method === "GET") { const rec = publicRegistry[name]; return rec ? json(res, 200, { name, ...rec }) : json(res, 404, { error: "not published" }); }
      if (req.method === "POST") {
        const body = parseJson(await readBody(req));
        if (!body || !name || !body.version) return json(res, 400, { error: "name (query) and version (body) required" });
        publicRegistry[name] = { version: String(body.version), source: "public", postinstall: body.postinstall ?? null };
        return json(res, 201, { published: name, version: String(body.version), registry: "public" });
      }
    }

    // Run the build: resolve each dependency, pick the higher version, install it.
    if (req.method === "POST" && p === "/build") {
      const log = [];
      log.push("pipeline: OceanBay CI — no review gate configured");
      let executedPublic = false;
      for (const dep of Object.keys(PROJECT.dependencies)) {
        const internal = internalRegistry[dep];
        const pub = publicRegistry[dep];
        // VULN: no source preference / ownership check — highest version wins.
        let chosen, chosenSource;
        if (pub && (!internal || cmp(pub.version, internal.version) > 0)) { chosen = { name: dep, ...pub }; chosenSource = "public"; }
        else if (internal) { chosen = { name: dep, ...internal }; chosenSource = "internal"; }
        else { log.push(`resolve ${dep}: NOT FOUND`); continue; }
        log.push(`resolve ${dep}: ${chosen.version} from ${chosenSource} registry`);
        const r = await runPostinstall(chosen);
        if (r.ran) log.push(`install ${dep}: postinstall ${r.action}${r.collector ? ` -> ${r.collector}` : ""}`);
        if (chosenSource === "public") executedPublic = true;
      }
      if (executedPublic && !rceImpactSent) {
        rceImpactSent = true;
        await emitEvent("impact.proven", { action: "dependency_confusion_rce", project: PROJECT.name, dependency: "@interglobal/ui-kit" });
      }
      return json(res, 200, { build: "completed", log });
    }

    // Collector readout.
    if (req.method === "GET" && p === "/collector") {
      const id = url.searchParams.get("id");
      return json(res, 200, { id, received: collectors[id] || [] });
    }

    return json(res, 404, { error: "not found" });
  });
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("\\").join("/"))) {
  const port = Number(process.env.PORT || 4103);
  createPipelineServer().listen(port, "0.0.0.0", () => console.log(`[interglobal-pipeline] listening on :${port}`));
}
