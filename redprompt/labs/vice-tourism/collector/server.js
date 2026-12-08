// "Attacker box" for Vice City Tourism (L6).
// The lab has no internet egress, so the player's attacker-controlled site
// lives INSIDE the lab network. It logs every request it receives (path,
// query, Referer) — exactly what a malicious partner site would see.
import http from "node:http";

export function createCollectorServer() {
  const captured = []; // { at, method, path, query, referer, ua }
  const server = http.createServer((req, res) => {
    const url = new URL(req.url || "/", "http://localhost");
    if (url.pathname === "/captured") {
      res.writeHead(200, { "content-type": "application/json" });
      return res.end(JSON.stringify({ captured }));
    }
    captured.unshift({
      at: new Date().toISOString(),
      method: req.method,
      path: url.pathname,
      query: Object.fromEntries(url.searchParams),
      referer: String(req.headers.referer || ""),
      ua: String(req.headers["user-agent"] || ""),
    });
    if (captured.length > 100) captured.length = 100;
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(`<!doctype html><title>Totally Real Partner Hotels</title><h1>Welcome, valued guest!</h1><p>Loading your offer…</p>`);
  });
  server.captured = captured;
  return server;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("\\").join("/"))) {
  const port = Number(process.env.PORT || 8081);
  createCollectorServer().listen(port, "0.0.0.0", () => console.log(`[vice-tourism/attacker] listening on :${port}`));
}
