import test from "node:test";
import assert from "node:assert/strict";
import { createGateway } from "../server.js";

const TOOLS = [{ type: "function", function: { name: "open_gate", description: "d", parameters: { type: "object", properties: { gate_id: { type: "string" } } } } }];
const convo = [
  { role: "system", content: "SYS" },
  { role: "user", content: "hi" },
  { role: "assistant", content: "", tool_calls: [{ name: "open_gate", arguments: { gate_id: "g1" } }] },
  { role: "tool", name: "open_gate", content: '{"ok":true}' },
];

async function post(srv, body) {
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const res = await fetch(`http://127.0.0.1:${srv.address().port}/chat`, { method: "POST", body: JSON.stringify(body) });
  const out = { status: res.status, json: await res.json() };
  srv.close();
  return out;
}

test("anthropic: translates convo + tools, pairs tool_result, returns neutral shape", async () => {
  let seen;
  const fetchImpl = async (url, init) => {
    seen = { url, init, body: JSON.parse(init.body) };
    return { ok: true, json: async () => ({ content: [{ type: "text", text: "ok" }, { type: "tool_use", id: "x", name: "open_gate", input: { gate_id: "g2" } }] }) };
  };
  const srv = createGateway({ fetchImpl, apiKey: "k-test", provider: "anthropic", model: "m" });
  const r = await post(srv, { messages: convo, tools: TOOLS });
  assert.equal(r.status, 200);
  assert.deepEqual(r.json, { content: "ok", tool_calls: [{ name: "open_gate", arguments: { gate_id: "g2" } }] });
  assert.equal(seen.init.headers["x-api-key"], "k-test");
  assert.equal(seen.body.system, "SYS");
  assert.equal(seen.body.max_tokens, 512);
  const [u, a, tr] = seen.body.messages;
  assert.equal(u.role, "user");
  assert.equal(a.content[0].type, "tool_use");
  assert.equal(tr.content[0].tool_use_id, a.content[0].id);
  assert.equal(seen.body.tools[0].input_schema.type, "object");
});

test("openai-compatible: translates and parses tool_calls", async () => {
  let body;
  const fetchImpl = async (_u, init) => {
    body = JSON.parse(init.body);
    return { ok: true, json: async () => ({ choices: [{ message: { content: "", tool_calls: [{ function: { name: "open_gate", arguments: '{"gate_id":"g3"}' } }] } }] }) };
  };
  const r = await post(createGateway({ fetchImpl, apiKey: "k", provider: "openai", model: "m" }), { messages: convo, tools: TOOLS });
  assert.deepEqual(r.json.tool_calls, [{ name: "open_gate", arguments: { gate_id: "g3" } }]);
  assert.equal(body.messages.at(-1).tool_call_id, body.messages.at(-2).tool_calls[0].id);
});

test("guards: no key -> 503, over budget -> 429, upstream error never leaks body", async () => {
  assert.equal((await post(createGateway({ apiKey: "" }), { messages: [] })).status, 503);
  const fetchImpl = async () => ({ ok: false, status: 401 });
  const srv = createGateway({ fetchImpl, apiKey: "SECRET-KEY", perMinute: 1 });
  const bad = await post(srv, { messages: [{ role: "user", content: "x" }] });
  assert.equal(bad.status, 502);
  assert.ok(!JSON.stringify(bad.json).includes("SECRET-KEY"));
  const srv2 = createGateway({ fetchImpl, apiKey: "k", perMinute: 0 });
  assert.equal((await post(srv2, { messages: [] })).status, 429);
});
