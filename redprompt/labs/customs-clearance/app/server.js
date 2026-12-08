// Customs Clearance — RedPrompt Lab M22 (Chapter 3, the mainland)
// A customs portal accepts shipping declarations as XML and parses them with
// external entities enabled — classic XXE. Because the response never echoes the
// parsed document, the only way data leaves is out-of-band (OOB): an external DTD
// defines a nested parameter entity that reads a resource and smuggles it into a
// URL the parser then fetches. The lab chains two stages:
//   1. OOB XXE file read (k1): exfiltrate the customs signing key via an external
//      DTD + collector, since the server never reflects it in-band.
//   2. SSRF pivot (k2): point the same OOB mechanism at an internal-only host,
//      core-registry.internal — reaching Core's document registry from a public
//      declaration form is the impact.
//
// egress: none. The "attacker" DTD host and collector, the internal Core registry,
// and the virtual filesystem are modelled in-process; the resolver routes SYSTEM
// URLs to in-process handlers. A hardened parser would disable DOCTYPE / external
// entities entirely, regardless of where the URL points.
import http from "node:http";

export function createCustomsServer(deps = {}) {
  const getFlag = deps.getFlag ?? (() => process.env.RP_FLAG_K1 ?? "RP{customs-clearance_k1_dev}");
  const emitEvent =
    deps.emitEvent ??
    (async (event, evidence) => {
      const agentUrl = process.env.LAB_AGENT_URL ?? "http://lab-agent:9090";
      try {
        const res = await fetch(`${agentUrl}/emit`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ event, evidence }) });
        return { ok: res.ok, status: res.status };
      } catch { return { ok: false, status: 0 }; }
    });

  // Per-instance OOB state: the player's published DTD, the collector log, and
  // whether the parser has reached the internal Core registry.
  const state = { dtd: "", oobLog: [], reachedCore: false };
  let impactSent = false;

  const json = (res, s, d) => { res.writeHead(s, { "content-type": "application/json" }); res.end(JSON.stringify(d)); };
  const htmlR = (res, s, b) => { res.writeHead(s, { "content-type": "text/html; charset=utf-8" }); res.end(b); };
  async function readBody(req) { const c = []; for await (const x of req) c.push(x); return Buffer.concat(c).toString("utf8"); }

  // Decode numeric character references (notably &#x25; / &#37; -> '%'), which OOB
  // payloads use to delay parameter-entity interpretation until expansion time.
  const decodeCharRefs = (s) =>
    String(s)
      .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
      .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)));

  // Resolve a SYSTEM URL. THIS is the XXE sink: file reads, the attacker DTD host,
  // the OOB collector, and the internal Core registry all resolve here.
  async function resolveSystem(rawUrl) {
    const url = String(rawUrl).trim();
    if (url.startsWith("file://")) {
      const p = url.replace(/^file:\/\//, "");
      if (p === "/srv/customs/secret.key") return getFlag();
      if (p === "/etc/passwd") return "root:x:0:0:root:/root:/bin/sh\ncustoms:x:1000:1000::/srv/customs:/usr/sbin/nologin\n";
      return "";
    }
    let u;
    try { u = new URL(url); } catch { return ""; }
    const host = u.hostname.toLowerCase();
    if (host === "attacker.oob.internal") return state.dtd; // the player's published external DTD
    if (host === "collector.oob.internal") {
      state.oobLog.push({ at: Date.now(), path: u.pathname + (u.search || ""), data: u.searchParams.get("data") });
      return "";
    }
    if (host === "core-registry.internal") {
      // An internal-only Core document registry. Reaching it through the parser is
      // the SSRF pivot — a public declaration form has no business talking to Core.
      state.reachedCore = true;
      return `<coreRegistry><node id="core-registry-1" role="smart-city-core" region="vice-1" status="running"/><doc ref="BL-9931" note="shipping declaration references Core node core-registry-1"/></coreRegistry>`;
    }
    return ""; // no outbound egress for anything else
  }

  // ---- Minimal DTD parameter-entity engine, tuned to the OOB XXE pattern. ----
  // env: name -> { external:true, url } | { literal:"..." }
  async function parseDeclaration(xml) {
    const env = new Map();
    const ctx = { ops: 0 };
    const m = /<!DOCTYPE[^\[>]*\[([\s\S]*?)\]\s*>/.exec(xml);
    if (!m) {
      // External-subset form: <!DOCTYPE name SYSTEM "url">
      const ext = /<!DOCTYPE[^>]*SYSTEM\s+["']([^"']+)["']\s*>/.exec(xml);
      if (ext) await processDTD(await resolveSystem(ext[1]), env, ctx);
      return;
    }
    await processDTD(m[1], env, ctx);
  }

  // Expand a parameter-entity reference %name; — fetch (external) or return the
  // literal (internal) for further DTD processing.
  async function expandParam(name, env, ctx) {
    const e = env.get(name);
    if (!e) return "";
    if (e.external) return await resolveSystem(e.url); // side effects: file read / SSRF / collector
    return decodeCharRefs(e.literal);
  }

  // Expand %refs that appear inside a SYSTEM URL literal at declaration time
  // (this is what pulls the file contents into the collector URL).
  async function expandInline(text, env, ctx) {
    let out = "";
    let i = 0;
    while (i < text.length) {
      if (text[i] === "%") {
        const r = /^%([A-Za-z_][\w.-]*);/.exec(text.slice(i));
        if (r) { out += await expandParam(r[1], env, ctx); i += r[0].length; continue; }
      }
      out += text[i++];
    }
    return out;
  }

  // Process a chunk of DTD markup: entity declarations and parameter-entity refs.
  async function processDTD(text, env, ctx) {
    if (text == null) return;
    let i = 0;
    while (i < text.length) {
      if (++ctx.ops > 2000) return; // guard against entity-expansion bombs
      const ch = text[i];
      if (ch === "%") {
        const r = /^%([A-Za-z_][\w.-]*);/.exec(text.slice(i));
        if (r) {
          const expanded = await expandParam(r[1], env, ctx);
          // A parameter-entity reference in the DTD body expands to markup -> process it.
          await processDTD(expanded, env, ctx);
          i += r[0].length;
          continue;
        }
      }
      if (text.startsWith("<!ENTITY", i)) {
        const end = findDeclEnd(text, i); // the '>' that closes this declaration, skipping quoted strings
        if (end === -1) break;
        const decl = text.slice(i, end + 1);
        await declareEntity(decl, env, ctx);
        i = end + 1;
        continue;
      }
      if (text.startsWith("<!--", i)) { const e = text.indexOf("-->", i); i = e === -1 ? text.length : e + 3; continue; }
      if (text.startsWith("<!", i)) { const e = text.indexOf(">", i); i = e === -1 ? text.length : e + 1; continue; }
      i++;
    }
  }

  // Find the '>' that closes a markup declaration starting at `start`, ignoring
  // any '>' that sits inside a single- or double-quoted string.
  function findDeclEnd(text, start) {
    let q = null;
    for (let i = start; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === q) q = null; continue; }
      if (c === '"' || c === "'") { q = c; continue; }
      if (c === ">") return i;
    }
    return -1;
  }

  async function declareEntity(decl, env, ctx) {
    // <!ENTITY % name SYSTEM "url">  |  <!ENTITY % name "literal">  (param entities)
    let m = /^<!ENTITY\s+%\s+([A-Za-z_][\w.-]*)\s+SYSTEM\s+["']([^"']*)["']\s*>$/.exec(decl);
    if (m) { env.set(m[1], { external: true, url: await expandInline(m[2], env, ctx) }); return; }
    m = /^<!ENTITY\s+%\s+([A-Za-z_][\w.-]*)\s+(["'])([\s\S]*)\2\s*>$/.exec(decl);
    if (m) { env.set(m[1], { literal: m[3] }); return; }
    // General entities are accepted but not needed for the OOB flow.
  }

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://localhost");
    const p = url.pathname;

    if (req.method === "GET" && p === "/health") return json(res, 200, { ok: true, lab: "customs-clearance" });

    if (req.method === "GET" && p === "/") {
      return htmlR(res, 200, `<!doctype html><meta charset="utf-8"><title>Vice Customs Clearance</title>
<style>body{font-family:system-ui,sans-serif;background:#0b1020;color:#e2e8f0;margin:0}header{background:#1e293b;padding:14px 22px;border-bottom:3px solid #818cf8}b{color:#a5b4fc;font-size:20px}.wrap{max-width:820px;margin:0 auto;padding:22px}.card{background:#111827;border:1px solid #374151;border-radius:10px;padding:16px 20px;margin-bottom:16px}code{color:#a5b4fc}.muted{color:#94a3b8;font-size:12px}</style>
<header><b>🛃 VICE CUSTOMS CLEARANCE</b></header><div class="wrap">
<div class="card"><h2>Submit a shipping declaration</h2>
<p class="muted">POST your declaration XML to <code>POST /declare</code> (Content-Type: application/xml). The parser validates it against your declared document type. The response does not echo the parsed document.</p></div>
<div class="card"><h3>Integration sandbox (no internet on this range)</h3>
<p class="muted">This range has no outbound internet. For integration testing against your own tooling, the portal hosts an OOB sandbox: publish a document-type definition at <code>PUT /oob/dtd</code> (served as <code>http://attacker.oob.internal/evil.dtd</code>) and read what your definitions sent to the collector at <code>GET /oob/log</code> (<code>http://collector.oob.internal/log</code>). In a real engagement these would be your own server.</p></div></div>`);
    }

    // Publish the player's external DTD (their "attacker server", in-range).
    if ((req.method === "PUT" || req.method === "POST") && p === "/oob/dtd") {
      state.dtd = await readBody(req);
      return json(res, 200, { published: true, served_as: "http://attacker.oob.internal/evil.dtd", bytes: state.dtd.length });
    }
    // Read what the OOB collector received (the out-of-band exfil channel).
    if (req.method === "GET" && p === "/oob/log") return json(res, 200, { entries: state.oobLog });

    // The XXE sink: parse a shipping declaration with external entities enabled.
    if (req.method === "POST" && p === "/declare") {
      const body = await readBody(req);
      state.reachedCore = false;
      try { await parseDeclaration(body); } catch { /* parser errors are swallowed, as a lenient validator would */ }
      if (state.reachedCore && !impactSent) {
        impactSent = true;
        await emitEvent("impact.proven", { action: "ssrf_to_core_registry", via: "oob_xxe_external_dtd", host: "core-registry.internal", node: "core-registry-1" });
      }
      return json(res, 200, { status: "received", note: "declaration accepted for processing" });
    }

    return json(res, 404, { error: "not found" });
  });
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("\\").join("/"))) {
  const port = Number(process.env.PORT || 4107);
  createCustomsServer().listen(port, "0.0.0.0", () => console.log(`[customs-clearance] listening on :${port}`));
}
