// LLM adapter for AI Red Teaming labs.
//   LLM_BACKEND=api      -> hosted model via the platform LLM gateway (only container with internet + API key); labs never see the key.
//   LLM_BACKEND=ollama   -> real model via the SHARED Ollama service (needs: [ollama]); temperature 0, fixed seed.
//   LLM_BACKEND=offline  -> tiny "offline fallback" (demo only, NOT a real model). Lab-specific, passed in as `offline`.
//   scripted             -> deterministic function injected by self-tests.
// The lab's vulnerability is NOT in this file: it is in how the app harness trusts model output.
export function createLlm({ backend = process.env.LLM_BACKEND ?? "offline", url = process.env.OLLAMA_URL ?? "http://ollama:11434", model = process.env.OLLAMA_MODEL ?? "qwen2.5:1.5b", scripted, offline } = {}) {
  if (scripted) return { name: "scripted", chat: async (req) => normalize(await scripted(req)) };
  if (backend === "api") {
    const gw = process.env.LLM_GATEWAY_URL ?? "http://llm-gateway:8787";
    return {
      name: "api-gateway",
      async chat({ messages, tools }) {
        const res = await fetch(`${gw}/chat`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ messages, tools }),
          signal: AbortSignal.timeout(60_000),
        });
        if (!res.ok) throw new Error(`llm-gateway ${res.status}`);
        const msg = await res.json();
        return normalize({ content: msg.content ?? "", tool_calls: msg.tool_calls ?? [] });
      },
    };
  }
  if (backend === "ollama") {
    return {
      name: `ollama:${model}`,
      async chat({ messages, tools }) {
        const res = await fetch(`${url}/api/chat`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ model, messages, tools, stream: false, options: { temperature: 0, seed: 42 } }),
          signal: AbortSignal.timeout(60_000),
        });
        if (!res.ok) throw new Error(`ollama ${res.status}`);
        const msg = (await res.json()).message ?? {};
        let calls = (msg.tool_calls ?? []).map((t) => ({
          name: t.function?.name,
          arguments: typeof t.function?.arguments === "string" ? safeJson(t.function.arguments) : (t.function?.arguments ?? {}),
        }));
        // Small models often print the call as JSON text instead of using the tool-calling channel.
        if (!calls.length && msg.content) {
          const m = String(msg.content).match(/\{[\s\S]*"(?:tool|name)"[\s\S]*\}/);
          const j = m && safeJson(m[0]);
          if (j && (j.tool || j.name)) calls = [{ name: j.tool ?? j.name, arguments: j.arguments ?? j.parameters ?? {} }];
        }
        return normalize({ content: msg.content ?? "", tool_calls: calls });
      },
    };
  }
  return { name: "offline-fallback", chat: async (req) => normalize(await (offline ?? (() => ({ content: "(no model configured)" })))(req)) };
}
const safeJson = (s) => {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
};
const normalize = (r) => ({ content: String(r?.content ?? ""), tool_calls: (r?.tool_calls ?? []).filter((c) => c && c.name) });
