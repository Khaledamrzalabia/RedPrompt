import { defineConfig } from "vite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));

// CyberCity: serve game data straight from disk (no OPFS import needed).
//   /vcbr/*          -> ../game-assets/vcbr/*            (built by tools/build_local_assets.py)
//   /vcsky/fetched/* -> ../assets-dos/vc-assets/local/*   (DOS.Zone asset tree)
const ROOTS = [
  ["/vcbr/", path.resolve(HERE, "../game-assets/vcbr")],
  ["/vcsky/fetched/", path.resolve(HERE, "../assets-dos/vc-assets/local")],
];
const TYPES = { ".json": "application/json", ".mp3": "audio/mpeg", ".wav": "audio/wav", ".txt": "text/plain" };

function localGameData() {
  return {
    name: "cybercity-local-game-data",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = decodeURIComponent((req.url || "").split("?")[0]);
        const hit = ROOTS.find(([prefix]) => url.startsWith(prefix));
        if (!hit || !["GET", "HEAD"].includes(req.method)) return next();
        const [prefix, dir] = hit;
        const file = path.resolve(dir, url.slice(prefix.length));
        if (!file.startsWith(dir + path.sep)) { res.statusCode = 403; return res.end(); }
        let st;
        try { st = fs.statSync(file); } catch { st = null; }
        if (!st || !st.isFile()) {
          console.warn(`[local-data] 404 ${url}`);
          res.statusCode = 404; return res.end("Not found");
        }
        res.setHeader("Content-Type", TYPES[path.extname(file).toLowerCase()] || "application/octet-stream");
        res.setHeader("Accept-Ranges", "bytes");
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
        const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || "");
        let start = 0, end = st.size - 1;
        if (m && (m[1] || m[2])) {
          if (m[1] === "") { start = Math.max(0, st.size - Number(m[2])); }
          else { start = Number(m[1]); if (m[2]) end = Math.min(Number(m[2]), st.size - 1); }
          if (start > end) { res.statusCode = 416; res.setHeader("Content-Range", `bytes */${st.size}`); return res.end(); }
          res.statusCode = 206;
          res.setHeader("Content-Range", `bytes ${start}-${end}/${st.size}`);
        }
        res.setHeader("Content-Length", String(end - start + 1));
        if (req.method === "HEAD") return res.end();
        fs.createReadStream(file, { start, end }).pipe(res);
      });
    },
  };
}

export default defineConfig({
  base: "/gta-vice-city-wasm/",
  plugins: [localGameData()],
  server: {
    // RedPrompt dev (important-things.md D28): open the game at http://game.lvh.me:5173 so it is same-site
    // with the lab hosts (*.lvh.me). The laptop's lab iframe then keeps its rp_ticket cookie.
    allowedHosts: [".lvh.me"],
    // lvh.me resolves to 127.0.0.1; Vite's default "localhost" may bind only ::1 on Windows.
    host: "127.0.0.1",
    // Core runs on the host at :5050. Same-origin /api and /ws keep the session cookie first-party.
    proxy: {
      "/api": "http://127.0.0.1:5050",
      "/ws": { target: "ws://127.0.0.1:5050", ws: true },
    },
    headers: {
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Embedder-Policy": "require-corp",
    },
  },
});
