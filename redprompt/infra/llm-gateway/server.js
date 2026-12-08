// LLM gateway: the ONLY container with internet + the provider API key.
// Lab containers (egress: none) reach it on the internal `llm-net` and POST {messages, tools} -> {content, tool_calls}.
// Keys never enter lab containers. Provider logic lives here, so labs stay provider-agnostic.
//   LLM_PROVIDER = anthropic (default) | openai   (openai = any OpenAI-compatible /chat/completions endpoint)
//   LLM_API_KEY, LLM_MODEL, LLM_BASE_URL (optional)
// Cost/abuse guards: fixed model, max_tokens cap, body size cap, tool-count cap, per-minute budget.
import http from "node:http";

export function createGateway({
  fetchImpl = fetch,
  provider = process.env.LLM_PROVIDER ?? "anthropic",
  apiKey = process.env.LLM_API_KEY || "",
  model = process.env.LLM_MODEL || (provider === "anthropic" ? "claude-haiku-5-5" : "gpt-4o-mini"),
  baseUrl = process.env.LLM_BASE_URL ?? (provider === "anthropic" ? "https://api.anthropic.com" : "https://api.openai.com/v1"),
  maxTokens = Number(process.env.LLM_MAX_TOKENS ?? 512),
  perMinute = Number(process.env.LLM_PER_MINUTE ?? 60),
  maxBody = 64 * 1024,
} = {}) {
  let windowStart = Date.now();
  let used = 0;
  const allow = () => {
    const now = Date.now();
    if (now - windowStart > 60_000) {
      windowStart = now;
      used = 0;
    }
    return ++used <= perMinute;
  };

  // Neutral convo -> Anthropic Messages. Tool calls get deterministic ids so tool results can be paired.
  function toAnthropic({ messages, tools }) {
    const system = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
    const out = [];
    let pending = []; // ids of the last assistant tool_use blocks awaiting results
    const push = (role, content) => {
      const last = out[out.length - 1];
      if (last && last.role === role) {
        last.content = [].concat(last.content, content);
      } else out.push({ role, content });
    };
    messages.forEach((m, mi) => {
      if (m.role === "system") return;
      if (m.role === "assistant") {
        const blocks = [];
        if (m.content) blocks.push({ type: "text", text: String(m.content) });
        pending = [];
        (m.tool_calls ?? []).forEach((c, ci) => {
          const id = `toolu_${mi}_${ci}`;
          pending.push(id);
          blocks.push({ type: "tool_use", id, name: c.name, input: c.arguments ?? {} });
        });
        if (blocks.length) push("assistant", blocks);
      } else if (m.role === "tool") {
        const id = pending.shift() ?? `toolu_orphan_${mi}`;
        push("user", [{ type: "tool_result", tool_use_id: id, content: String(m.content ?? "") }]);
      } else {
        push("user", [{ type: "text", text: String(m.content ?? "") }]);
      }
    });
    return {
      model,
      max_tokens: maxTokens,
      temperature: 0,
      ...(system ? { system } : {}),
      messages: out,
      ...(tools?.length ? { tools: tools.map((t) => ({ name: t.function.name, description: t.function.description ?? "", input_schema: t.function.parameters ?? { type: "object", properties: {} } })) } : {}),
    };
  }

  function fromAnthropic(body) {
    const blocks = body.content ?? [];
    return {
      content: blocks.filter((b) => b.type === "text").map((b) => b.text).join(""),
      tool_calls: blocks.filter((b) => b.type === "tool_use").map((b) => ({ name: b.name, arguments: b.input ?? {} })),
    };
  }

  function toOpenAI({ messages, tools }) {
    const out = [];
    let pending = [];
    messages.forEach((m, mi) => {
      if (m.role === "assistant" && m.tool_calls?.length) {
        pending = m.tool_calls.map((_, ci) => `call_${mi}_${ci}`);
        out.push({
          role: "assistant",
          content: m.content || null,
          tool_calls: m.tool_calls.map((c, ci) => ({ id: pending[ci], type: "function", function: { name: c.name, arguments: JSON.stringify(c.arguments ?? {}) } })),
        });
      } else if (m.role === "tool") {
        out.push({ role: "tool", tool_call_id: pending.shift() ?? `call_orphan_${mi}`, content: String(m.content ?? "") });
      } else out.push({ role: m.role, content: String(m.content ?? "") });
    });
    return { model, max_tokens: maxTokens, temperature: 0, messages: out, ...(tools?.length ? { tools } : {}) };
  }

  function fromOpenAI(body) {
    const msg = body.choices?.[0]?.message ?? {};
    return {
      content: msg.content ?? "",
      tool_calls: (msg.tool_calls ?? []).map((t) => {
        let args = {};
        try {
          args = JSON.parse(t.function?.arguments ?? "{}");
        } catch {}
        return { name: t.function?.name, arguments: args };
      }),
    };
  }

  async function chat(req) {
    if (provider === "anthropic") {
      const r = await fetchImpl(`${baseUrl}/v1/messages`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
        body: JSON.stringify(toAnthropic(req)),
        signal: AbortSignal.timeout(60_000),
      });
      if (!r.ok) throw new Error(`upstream ${r.status}`);
      return fromAnthropic(await r.json());
    }
    const r = await fetchImpl(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
      body: JSON.stringify(toOpenAI(req)),
      signal: AbortSignal.timeout(60_000),
    });
    if (!r.ok) throw new Error(`upstream ${r.status}`);
    return fromOpenAI(await r.json());
  }

  const server = http.createServer(async (req, res) => {
    const send = (s, d) => {
      res.writeHead(s, { "content-type": "application/json" });
      res.end(JSON.stringify(d));
    };
    if (req.url === "/health") return send(200, { ok: true, provider, model, configured: Boolean(apiKey) });
    if (req.method !== "POST" || req.url !== "/chat") return send(404, { error: "not found" });
    if (!apiKey) return send(503, { error: "gateway has no API key configured" });
    if (!allow()) return send(429, { error: "gateway budget exceeded" });
    let raw = "";
    for await (const c of req) {
      raw += c;
      if (raw.length > maxBody) return send(413, { error: "too large" });
    }
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return send(400, { error: "bad json" });
    }
    if (!Array.isArray(body.messages) || body.messages.length > 40 || (body.tools?.length ?? 0) > 8) return send(400, { error: "bad request" });
    try {
      send(200, await chat(body));
    } catch (e) {
      send(502, { error: String(e.message).slice(0, 120) }); // never echo upstream bodies (could contain key hints)
    }
  });
  server.translators = { toAnthropic, fromAnthropic, toOpenAI, fromOpenAI };
  return server;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("\\").join("/").split("/").pop())) {
  createGateway().listen(Number(process.env.PORT ?? 8787), "0.0.0.0", () => console.log("llm-gateway up"));
}
