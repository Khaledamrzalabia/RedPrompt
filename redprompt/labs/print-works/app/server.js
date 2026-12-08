// Print Works — RedPrompt Lab M23 (Chapter 3, the mainland)
// The city's report-printing service renders report templates server-side against
// a data context. Two linked flaws:
//   1. SSTI (k1): the template is attacker-controlled and is rendered against a
//      context that also carries system metadata — including the report-signing
//      key that legitimate templates never reference. A crafted template reads it.
//   2. Prototype pollution (k2): the per-render data is deep-merged into the
//      context with a merge that treats a JSON "__proto__" key as data, polluting
//      Object.prototype. A fresh options object then inherits a flag that unlocks
//      the privileged Core template store, so an attacker template can render
//      Core's internal control report. Pollution alone does nothing without an
//      attacker template, and the template cannot reach Core without the pollution
//      — the two bugs only matter together.
import http from "node:http";

export function createPrintWorksServer(deps = {}) {
  const getFlag = deps.getFlag ?? (() => process.env.RP_FLAG_K1 ?? "RP{print-works_k1_dev}");
  const emitEvent =
    deps.emitEvent ??
    (async (event, evidence) => {
      const agentUrl = process.env.LAB_AGENT_URL ?? "http://lab-agent:9090";
      try {
        const res = await fetch(`${agentUrl}/emit`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ event, evidence }) });
        return { ok: res.ok, status: res.status };
      } catch { return { ok: false, status: 0 }; }
    });

  // Internal Core template store — privileged, never exposed to the public render
  // path unless the Core-templates option is enabled. The marker string is what
  // proves a Core control report was actually rendered.
  const CORE_MARKER = "CORE-NODE core-registry-1 / smart-city-core";
  const CORE_TEMPLATES = {
    incidentReport: `${CORE_MARKER} — automated incident clearance report (node authority: CORE-ADMIN)`,
    nodeRoster: `${CORE_MARKER} — nodes: core-registry-1, core-postgres`,
  };
  let impactSent = false;

  const json = (res, s, d) => { res.writeHead(s, { "content-type": "application/json" }); res.end(JSON.stringify(d)); };
  const htmlR = (res, s, b) => { res.writeHead(s, { "content-type": "text/html; charset=utf-8" }); res.end(b); };
  async function readBody(req) { const c = []; for await (const x of req) c.push(x); return Buffer.concat(c).toString("utf8"); }

  // VULN: recursive merge that copies a JSON "__proto__" own key into the target's
  // prototype. (Object.keys enumerates the JSON-parsed "__proto__" own property;
  // src["__proto__"] returns that own payload while target["__proto__"] is the
  // prototype — so the payload lands on Object.prototype.)
  function deepMerge(target, src) {
    if (!src || typeof src !== "object") return target;
    for (const k of Object.keys(src)) {
      const v = src[k];
      if (v && typeof v === "object" && !Array.isArray(v)) {
        if (!target[k] || typeof target[k] !== "object") target[k] = {};
        deepMerge(target[k], v);
      } else {
        target[k] = v;
      }
    }
    return target;
  }

  // Resolve a dotted path against the context (ordinary member access, so inherited
  // properties resolve too). Used by the template engine.
  function resolvePath(ctx, path) {
    return path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), ctx);
  }

  // Minimal server-side template engine. {{#if path}}..{{/if}} and {{ path }}.
  // The template is attacker-controlled on this endpoint — that is the SSTI.
  function render(tpl, ctx) {
    let out = String(tpl).replace(/\{\{#if\s+([\w.$]+)\}\}([\s\S]*?)\{\{\/if\}\}/g, (_, p, inner) => {
      const v = resolvePath(ctx, p);
      return v ? inner : "";
    });
    out = out.replace(/\{\{\s*([\w.$]+)\s*\}\}/g, (_, p) => {
      const v = resolvePath(ctx, p);
      if (v == null) return "";
      return typeof v === "object" ? JSON.stringify(v) : String(v);
    });
    return out;
  }

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://localhost");
    const p = url.pathname;

    if (req.method === "GET" && p === "/health") return json(res, 200, { ok: true, lab: "print-works" });

    if (req.method === "GET" && p === "/") {
      return htmlR(res, 200, `<!doctype html><meta charset="utf-8"><title>Vice Print Works</title>
<style>body{font-family:system-ui,sans-serif;background:#120a1f;color:#ede9fe;margin:0}header{background:#2e1065;padding:14px 22px;border-bottom:3px solid #c084fc}b{color:#d8b4fe;font-size:20px}.wrap{max-width:820px;margin:0 auto;padding:22px}.card{background:#1e123a;border:1px solid #6d28d9;border-radius:10px;padding:16px 20px;margin-bottom:16px}code{color:#d8b4fe}.muted{color:#a78bca;font-size:12px}pre{white-space:pre-wrap}</style>
<header><b>🖨️ VICE PRINT WORKS</b></header><div class="wrap">
<div class="card"><h2>Render a report</h2>
<p class="muted">Print a report from a template and a data object:</p>
<p class="muted"><code>POST /render</code> JSON <code>{"template":"Report: {{ report.title }} ({{ $system.timestamp }})","data":{"report":{"title":"Weekly"}}}</code>.</p>
<p class="muted">Templates support <code>{{ path }}</code> and <code>{{#if path}}...{{/if}}</code>. The data object is merged into the render context.</p></div>
<div class="card"><h3>Sample templates</h3><pre class="muted">Weekly: {{ report.title }} — generated {{ $system.timestamp }}
{{#if report.urgent}}URGENT{{/if}}</pre></div></div>`);
    }

    if (req.method === "POST" && p === "/render") {
      let payload;
      try { payload = JSON.parse((await readBody(req)) || "{}"); } catch { return json(res, 400, { error: "bad json" }); }
      const template = typeof payload.template === "string" ? payload.template : "";

      // Base render context. $system carries report metadata for footers/stamps —
      // and, left in scope by mistake, the report-signing key (the k1 secret).
      const ctx = {
        report: { title: "Untitled", urgent: false },
        $system: { timestamp: "1986-06-14T09:00:00Z", printer: "vice-print-works-1", reportSigningKey: getFlag() },
      };

      // VULN: merge attacker-supplied data into the context (prototype pollution).
      if (payload.data && typeof payload.data === "object") deepMerge(ctx, payload.data);

      // Gadget: a fresh options object inherits any polluted Object.prototype
      // property. If Core templates are "enabled", expose the internal Core store.
      const opts = {};
      if (opts.allowCoreTemplates) ctx.core = CORE_TEMPLATES;

      const output = render(template, ctx);

      // Impact: a Core control report was actually rendered (needs both the
      // pollution to expose ctx.core AND an attacker template that references it).
      if (ctx.core && output.includes(CORE_MARKER) && !impactSent) {
        impactSent = true;
        await emitEvent("impact.proven", { action: "rendered_core_control_report", via: "ssti->prototype_pollution", marker: CORE_MARKER });
      }

      return json(res, 200, { output, core_templates_enabled: Boolean(opts.allowCoreTemplates) });
    }

    return json(res, 404, { error: "not found" });
  });
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("\\").join("/"))) {
  const port = Number(process.env.PORT || 4108);
  createPrintWorksServer().listen(port, "0.0.0.0", () => console.log(`[print-works] listening on :${port}`));
}
