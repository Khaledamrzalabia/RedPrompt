// Self-check: nginx-style autoindex, dump.sql leak (flag + endpoint + key),
// JPEG COM metadata leak, traversal tease, and hidden-mode sync -> impact.
import assert from "node:assert/strict";
import { createArchiveServer } from "../app/server.js";

const FLAG = "RP{beach-camera-archive_k1_selftest}";
const events = [];
const srv = createArchiveServer({
  getFlag: () => FLAG,
  emitEvent: async (event, evidence) => (events.push({ event, evidence }), { ok: true, status: 200 }),
});
await new Promise((r) => srv.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${srv.address().port}`;
const get = (p, o = {}) => fetch(base + p, { redirect: "manual", ...o });

try {
  assert.equal((await get("/health")).status, 200);

  const landing = await get("/");
  assert.match(await landing.text(), /\/footage\//);
  assert.match(landing.headers.get("server"), /^nginx/);

  // autoindex
  const idx = await get("/footage/");
  const idxText = await idx.text();
  assert.equal(idx.status, 200);
  assert.match(idxText, /Index of \/footage\//);
  assert.match(idxText, /dump\.sql/);
  assert.match(idxText, /cam03_0703_0940\.jpg/);

  // dump leak
  const dump = await (await get("/footage/dump.sql")).text();
  assert.ok(dump.includes(FLAG), "dump must contain the flag");
  assert.match(dump, /\/internal\/vcpd-sync/);
  const key = dump.match(/'(vcpd-sync-[0-9a-f]+)'/)[1];
  assert.match(dump, /\/admin/);

  // JPEG metadata leak + still a valid JPEG
  const jpg = Buffer.from(await (await get("/footage/cam03_0703_0940.jpg")).arrayBuffer());
  assert.equal(jpg[0], 0xff);
  assert.equal(jpg[1], 0xd8);
  assert.ok(jpg.toString("latin1").includes("cam03.beach.internal"));

  // traversal tease
  assert.equal((await get("/viewer?file=../dump.sql")).status, 403);
  assert.equal((await get("/viewer?file=cam01_0702_1130.jpg")).status, 200);

  // hidden mode without key; impact with key
  assert.equal((await get("/internal/vcpd-sync")).status, 404);
  assert.equal((await get("/internal/vcpd-sync?key=wrong")).status, 404);
  assert.equal(events.length, 0);
  const ok = await get(`/internal/vcpd-sync?key=${key}`);
  assert.equal(ok.status, 200);
  assert.match(await ok.text(), /VCPD-1986-0042/);
  assert.equal(events.filter((e) => e.event === "impact.proven").length, 1);

  console.log("OK: beach-camera-archive self-check passed");
} finally {
  srv.close();
}
