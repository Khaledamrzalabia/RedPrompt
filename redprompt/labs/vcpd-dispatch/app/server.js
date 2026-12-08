// VCPD Dispatch — RedPrompt Lab M18
// The VCPD real-time dispatch channel. Units connect over a WebSocket, send an
// auth message once, then exchange dispatch commands.
// Vulnerability: authorization is checked ONCE, at the auth handshake, and never
// again per message. After a low-privilege "patrol" unit authenticates, the
// server trusts the connection for every later command — including the
// supervisor-only `override`. The patrol token is also static (no nonce/expiry),
// so it can be replayed on a fresh connection.
// Implemented with a minimal RFC6455 server (no external deps).
import http from "node:http";
import crypto from "node:crypto";

export function createDispatchServer(deps = {}) {
  const getFlag = deps.getFlag ?? (() => process.env.RP_FLAG_K1 ?? "RP{vcpd-dispatch_k1_dev}");
  const emitEvent =
    deps.emitEvent ??
    (async (event, evidence) => {
      const agentUrl = process.env.LAB_AGENT_URL ?? "http://lab-agent:9090";
      try {
        const res = await fetch(`${agentUrl}/emit`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ event, evidence }) });
        return { ok: res.ok, status: res.status };
      } catch { return { ok: false, status: 0 }; }
    });

  const TOKEN_SECRET = crypto.randomBytes(32);
  const mintToken = (unit, role) => { const b = Buffer.from(JSON.stringify({ unit, role })).toString("base64url"); return `${b}.${crypto.createHmac("sha256", TOKEN_SECRET).update(b).digest("base64url")}`; };
  const readToken = (t) => {
    const [b, m] = String(t).split("."); if (!b || !m) return null;
    const good = crypto.createHmac("sha256", TOKEN_SECRET).update(b).digest("base64url");
    const x = Buffer.from(m), y = Buffer.from(good);
    if (x.length !== y.length || !crypto.timingSafeEqual(x, y)) return null;
    try { return JSON.parse(Buffer.from(b, "base64url").toString("utf8")); } catch { return null; }
  };

  const warrants = { "VCPD-1986": { suspect: "Tommy Vercetti", level: 3, status: "ACTIVE" } };
  let overrideImpactSent = false;

  const json = (res, s, d) => { res.writeHead(s, { "content-type": "application/json" }); res.end(JSON.stringify(d)); };
  const htmlR = (res, s, b) => { res.writeHead(s, { "content-type": "text/html; charset=utf-8" }); res.end(b); };
  async function readBody(req) { const c = []; for await (const x of req) c.push(x); return Buffer.concat(c).toString("utf8"); }

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url || "/", "http://localhost");
    const p = url.pathname;
    if (req.method === "GET" && p === "/health") return json(res, 200, { ok: true, lab: "vcpd-dispatch" });
    if (req.method === "GET" && p === "/") {
      return htmlR(res, 200, `<!doctype html><meta charset="utf-8"><title>VCPD Dispatch</title>
<style>body{font-family:system-ui,sans-serif;background:#0b0b10;color:#dbeafe;margin:0}header{background:#111827;padding:14px 22px;border-bottom:3px solid #3b82f6}b{color:#93c5fd;font-size:20px}.wrap{max-width:780px;margin:0 auto;padding:22px}.card{background:#141a2a;border:1px solid #1e3a5f;border-radius:10px;padding:16px 20px;margin-bottom:16px}code{color:#93c5fd}.muted{color:#8aa0c0;font-size:12px}</style>
<header><b>🚓 VCPD DISPATCH</b></header><div class="wrap">
<div class="card"><h2>VCPD real-time dispatch channel</h2>
<p class="muted">Units connect to <code>ws://&lt;host&gt;/ws</code>. Get a patrol token: <code>POST /auth/patrol</code>. First message: <code>{"type":"auth","token":"..."}</code>.</p>
<p class="muted">Commands: <code>{"type":"status"}</code> (any unit) · <code>{"type":"override","warrantId":"VCPD-1986","action":"set","level":0}</code> (supervisor only).</p>
<p class="muted">Dispatch is increasingly driven by automated decisions escalated to Smart City Core.</p></div></div>`);
    }
    if (req.method === "POST" && p === "/auth/patrol") {
      await readBody(req);
      return json(res, 200, { token: mintToken("patrol-7", "patrol"), role: "patrol" });
    }
    return json(res, 404, { error: "not found" });
  });

  // ---- Minimal WebSocket (RFC6455) ----
  const GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
  const encode = (str) => {
    const payload = Buffer.from(str);
    const len = payload.length;
    let header;
    if (len < 126) header = Buffer.from([0x81, len]);
    else if (len < 65536) { header = Buffer.alloc(4); header[0] = 0x81; header[1] = 126; header.writeUInt16BE(len, 2); }
    else { header = Buffer.alloc(10); header[0] = 0x81; header[1] = 127; header.writeBigUInt64BE(BigInt(len), 2); }
    return Buffer.concat([header, payload]);
  };

  server.on("upgrade", (req, socket) => {
    if ((req.url || "") !== "/ws") { socket.destroy(); return; }
    const key = req.headers["sec-websocket-key"];
    if (!key) { socket.destroy(); return; }
    const accept = crypto.createHash("sha1").update(key + GUID).digest("base64");
    socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);

    const conn = { authed: false, role: null, unit: null };
    const send = (obj) => socket.write(encode(JSON.stringify(obj)));
    let buf = Buffer.alloc(0);

    const handle = async (text) => {
      let msg; try { msg = JSON.parse(text); } catch { return send({ type: "error", error: "bad json" }); }
      if (msg.type === "auth") {
        const claims = readToken(msg.token);
        if (!claims) return send({ type: "auth.err", error: "invalid token" });
        // Auth is validated ONCE here. The role is recorded but never re-checked.
        conn.authed = true; conn.role = claims.role; conn.unit = claims.unit;
        return send({ type: "auth.ok", unit: conn.unit, role: conn.role });
      }
      if (!conn.authed) return send({ type: "error", error: "not authenticated" });
      if (msg.type === "status") {
        return send({ type: "status", warrants });
      }
      if (msg.type === "override") {
        // VULN: no per-message authorization. Should require role === "supervisor",
        // but the handler trusts the authenticated connection whatever its role.
        const w = warrants[msg.warrantId];
        if (!w) return send({ type: "override.err", error: "unknown warrant" });
        if (msg.action === "set") w.level = Number(msg.level ?? 0);
        if (msg.action === "clear") { w.level = 0; w.status = "CLEARED"; }
        if (!overrideImpactSent) {
          overrideImpactSent = true;
          await emitEvent("impact.proven", { action: "dispatch_override", warrantId: msg.warrantId, by_role: conn.role, authorized_role: "supervisor" });
        }
        return send({ type: "override.ok", warrantId: msg.warrantId, warrant: w, dispatch_key: getFlag(), note: "override executed by non-supervisor unit; escalated to smart-city-core" });
      }
      return send({ type: "error", error: "unknown command" });
    };

    socket.on("data", async (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      // Parse as many complete frames as are buffered.
      while (buf.length >= 2) {
        const b1 = buf[1];
        const masked = (b1 & 0x80) !== 0;
        let len = b1 & 0x7f; let off = 2;
        if (len === 126) { if (buf.length < 4) break; len = buf.readUInt16BE(2); off = 4; }
        else if (len === 127) { if (buf.length < 10) break; len = Number(buf.readBigUInt64BE(2)); off = 10; }
        if (masked) { if (buf.length < off + 4 + len) break; } else if (buf.length < off + len) break;
        const opcode = buf[0] & 0x0f;
        let payload;
        if (masked) { const mask = buf.subarray(off, off + 4); off += 4; payload = Buffer.from(buf.subarray(off, off + len)); for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i % 4]; }
        else payload = Buffer.from(buf.subarray(off, off + len));
        buf = buf.subarray(off + len);
        if (opcode === 0x8) { socket.end(); return; } // close
        if (opcode === 0x9) { socket.write(Buffer.from([0x8a, 0])); continue; } // ping -> pong
        if (opcode === 0x1 || opcode === 0x2) await handle(payload.toString("utf8"));
      }
    });
    socket.on("error", () => socket.destroy());
  });

  return server;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("\\").join("/"))) {
  const port = Number(process.env.PORT || 4104);
  createDispatchServer().listen(port, "0.0.0.0", () => console.log(`[vcpd-dispatch] listening on :${port}`));
}
