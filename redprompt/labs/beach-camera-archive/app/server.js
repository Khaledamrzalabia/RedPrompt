// Beach Camera Archive — RedPrompt Lab L7
// Real-looking footage archive served by "nginx" (autoindex on). Vulnerability:
// Directory Listing — /footage/ has no index file, so the server lists every
// file, including a non-image `dump.sql` (a forgotten DB export) that leaks an
// internal VCPD sync endpoint + key, and JPEG metadata that leaks internal
// camera hostnames. Using the leaked endpoint proves impact.
//   * /viewer?file= is a tease for path traversal (blocked here; see L27).
import http from "node:http";

// 1x1 JPEG; we splice a COM (comment) segment in after SOI so each "camera
// frame" carries metadata a player can read with `strings` / exiftool.
const BASE_JPEG = Buffer.from(
  "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=",
  "base64"
);
function jpegWithComment(text) {
  const body = Buffer.from(text, "utf8");
  const len = body.length + 2;
  const seg = Buffer.concat([Buffer.from([0xff, 0xfe, (len >> 8) & 0xff, len & 0xff]), body]);
  return Buffer.concat([BASE_JPEG.subarray(0, 2), seg, BASE_JPEG.subarray(2)]);
}

export function createArchiveServer(deps = {}) {
  const getFlag = deps.getFlag ?? (() => process.env.RP_FLAG_K1 ?? "RP{beach-camera-archive_k1_dev}");
  const SYNC_KEY = deps.syncKey ?? process.env.RP_SYNC_KEY ?? "vcpd-sync-3b9d41f0";
  const SYNC_PATH = "/internal/vcpd-sync";
  const emitEvent =
    deps.emitEvent ??
    (async (event, evidence) => {
      const agentUrl = process.env.LAB_AGENT_URL ?? "http://lab-agent:9090";
      try {
        const res = await fetch(`${agentUrl}/emit`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ event, evidence }),
        });
        return { ok: res.ok, status: res.status };
      } catch {
        return { ok: false, status: 0 };
      }
    });

  let impactSent = false;

  const frames = [
    ["cam01_0702_1130.jpg", "02-Jul-1986 11:30", "Camera: CAM-01 | Location: Ocean Drive North | Host: cam01.beach.internal | Firmware: VC-Cam 2.1"],
    ["cam02_0702_1505.jpg", "02-Jul-1986 15:05", "Camera: CAM-02 | Location: Lifeguard Tower 3 | Host: cam02.beach.internal | Firmware: VC-Cam 2.1"],
    ["cam03_0703_0940.jpg", "03-Jul-1986 09:40", "Camera: CAM-03 | Location: Pier | Host: cam03.beach.internal | Uplink: archive-sync.beach.internal"],
    ["cam04_0703_2210.jpg", "03-Jul-1986 22:10", "Camera: CAM-04 | Location: Pole Position rear lot | Host: cam04.beach.internal | Note: night mode"],
  ].map(([name, mtime, comment]) => ({ name, mtime, data: jpegWithComment(comment), type: "image/jpeg" }));

  const dump = `-- MySQL dump 10.13  Distrib 5.5.62, for Linux (x86_64)
-- Host: db.archive.internal    Database: archive
-- Dumped on 1986-07-04 02:11:07 by cron (nightly-export.sh) — TODO: move out of web root

DROP TABLE IF EXISTS \`settings\`;
CREATE TABLE \`settings\` (\`k\` varchar(64) PRIMARY KEY, \`v\` varchar(255));
INSERT INTO \`settings\` VALUES ('archive_admin_token','${getFlag()}');
INSERT INTO \`settings\` VALUES ('retention_days','90');

DROP TABLE IF EXISTS \`sync_endpoints\`;
CREATE TABLE \`sync_endpoints\` (\`name\` varchar(32), \`path\` varchar(128), \`api_key\` varchar(64));
-- VCPD evidence sync (internal only, not exposed through the public proxy)
INSERT INTO \`sync_endpoints\` VALUES ('vcpd-evidence','${SYNC_PATH}','${SYNC_KEY}');
-- Pole Position CCTV partner export: managed by club staff at /admin (no auth yet)
INSERT INTO \`sync_endpoints\` VALUES ('pole-position','/admin','n/a');

DROP TABLE IF EXISTS \`cameras\`;
CREATE TABLE \`cameras\` (\`id\` int, \`host\` varchar(64), \`site\` varchar(64));
INSERT INTO \`cameras\` VALUES (1,'cam01.beach.internal','Ocean Drive North');
INSERT INTO \`cameras\` VALUES (2,'cam02.beach.internal','Lifeguard Tower 3');
INSERT INTO \`cameras\` VALUES (3,'cam03.beach.internal','Pier');
INSERT INTO \`cameras\` VALUES (4,'cam04.beach.internal','Pole Position rear lot');

DROP TABLE IF EXISTS \`incidents\`;
CREATE TABLE \`incidents\` (\`id\` int, \`date\` varchar(16), \`reporter\` varchar(32), \`summary\` varchar(128));
INSERT INTO \`incidents\` VALUES (17,'1986-06-11','whistler_','last reported incident — forwarded to VCPD evidence sync');
`;

  const files = [
    ...frames,
    { name: "dump.sql", mtime: "04-Jul-1986 02:11", data: Buffer.from(dump, "utf8"), type: "application/sql" },
  ];
  const byName = new Map(files.map((f) => [f.name, f]));

  const nginxHeaders = (extra = {}) => ({ server: "nginx/1.18.0 (Ubuntu)", date: new Date().toUTCString(), ...extra });
  const htmlPage = (res, status, title, body) => {
    res.writeHead(status, nginxHeaders({ "content-type": "text/html; charset=utf-8" }));
    res.end(body);
  };
  const nginxError = (res, status, text) =>
    htmlPage(res, status, text, `<html>\r\n<head><title>${status} ${text}</title></head>\r\n<body>\r\n<center><h1>${status} ${text}</h1></center>\r\n<hr><center>nginx/1.18.0 (Ubuntu)</center>\r\n</body>\r\n</html>\r\n`);

  const pad = (s, n) => s + " ".repeat(Math.max(1, n - s.length));
  function autoindex(dir, entries) {
    const rows = entries
      .map((e) => `<a href="${e.href}">${e.label}</a>${pad("", 52 - e.label.length)}${e.mtime}${pad("", 4)}${e.size}`)
      .join("\r\n");
    return `<html>\r\n<head><title>Index of ${dir}</title></head>\r\n<body>\r\n<h1>Index of ${dir}</h1><hr><pre><a href="../">../</a>\r\n${rows}\r\n</pre><hr></body>\r\n</html>\r\n`;
  }

  return http.createServer((req, res) => {
    const url = new URL(req.url || "/", "http://localhost");
    const p = url.pathname;
    const head = req.method === "HEAD";
    const send = (status, headers, body) => {
      res.writeHead(status, headers);
      res.end(head ? undefined : body);
    };

    if ((req.method === "GET" || head) && p === "/health") {
      return send(200, { "content-type": "application/json" }, JSON.stringify({ ok: true, lab: "beach-camera-archive" }));
    }

    // Public landing page (has an index, so no listing here).
    if ((req.method === "GET" || head) && (p === "/" || p === "/index.html")) {
      return send(
        200,
        nginxHeaders({ "content-type": "text/html; charset=utf-8" }),
        `<!doctype html><html><head><meta charset="utf-8"><title>Ocean Beach Camera Archive</title>
<style>body{font-family:system-ui;background:#0c1620;color:#d7e6f2;margin:0}.w{max-width:760px;margin:40px auto;padding:0 20px}
a{color:#6fd3ff}.c{background:#13263a;border:1px solid #1f3f5e;border-radius:10px;padding:14px 18px;margin:14px 0}small{color:#7d97ad}</style></head>
<body><div class="w"><h1>📹 Ocean Beach Camera Archive</h1>
<p>Public footage from the Ocean Beach safety cameras. Frames are retained for 90 days.</p>
<div class="c"><b>Browse stills</b><br>Daily stills from CAM-01…CAM-04 are published in <a href="/footage/">/footage/</a>.<br><small>Please credit "VC Beach Safety Office".</small></div>
<div class="c"><b>Request a video clip</b><br><small>Email the Safety Office with the date, time and camera number.</small></div>
<div class="c"><b>Viewer</b><br><a href="/viewer?file=cam01_0702_1130.jpg">Open the stills viewer</a></div></div></body></html>`
      );
    }

    // robots.txt — hints at the footage folder
    if ((req.method === "GET" || head) && p === "/robots.txt") {
      return send(200, nginxHeaders({ "content-type": "text/plain" }), "User-agent: *\nAllow: /footage/\n");
    }

    // ---------- VULN: autoindex on a directory without an index file ----------
    if ((req.method === "GET" || head) && (p === "/footage" || p === "/footage/")) {
      if (p === "/footage") return send(301, nginxHeaders({ location: "/footage/" }), "");
      const entries = files.map((f) => ({ href: f.name, label: f.name, mtime: f.mtime, size: String(f.data.length) }));
      return send(200, nginxHeaders({ "content-type": "text/html; charset=utf-8" }), autoindex("/footage/", entries));
    }
    if ((req.method === "GET" || head) && p.startsWith("/footage/")) {
      const f = byName.get(decodeURIComponent(p.slice("/footage/".length)));
      if (!f) return nginxError(res, 404, "Not Found");
      return send(200, nginxHeaders({ "content-type": f.type, "content-length": String(f.data.length) }), f.data);
    }

    // Viewer: tease for path traversal (blocked in this lab).
    if ((req.method === "GET" || head) && p === "/viewer") {
      const file = url.searchParams.get("file") ?? "";
      if (file.includes("..") || file.includes("/")) {
        return send(
          403,
          nginxHeaders({ "content-type": "text/html; charset=utf-8" }),
          `<html><body style="font-family:system-ui;background:#0c1620;color:#ffb4b4"><h1>403</h1><p>Directory traversal detected and blocked. (Viewer v1 — hardening in progress.)</p></body></html>`
        );
      }
      const f = byName.get(file);
      if (!f || f.type !== "image/jpeg") return nginxError(res, 404, "Not Found");
      return send(
        200,
        nginxHeaders({ "content-type": "text/html; charset=utf-8" }),
        `<html><body style="font-family:system-ui;background:#0c1620;color:#d7e6f2"><h2>${f.name}</h2><img src="/footage/${f.name}" width="320" height="180" style="background:#223"><p>Captured ${f.mtime}</p></body></html>`
      );
    }

    // ---------- Internal VCPD evidence sync (hidden mode: 404 without the key) ----------
    if (req.method === "GET" && p === SYNC_PATH) {
      const key = url.searchParams.get("key") ?? req.headers["x-sync-key"];
      if (key !== SYNC_KEY) return nginxError(res, 404, "Not Found");
      if (!impactSent) {
        impactSent = true;
        emitEvent("impact.proven", { endpoint: SYNC_PATH, via: "leaked-dump" });
      }
      res.writeHead(200, nginxHeaders({ "content-type": "application/json" }));
      return res.end(
        JSON.stringify({
          source: "vcpd-evidence-sync",
          pending_exports: [
            { case: "VCPD-1986-0042", camera: "CAM-04", clip: "cam04_0703_2210", subject: "Pole Position rear lot" },
            { case: "VCPD-1986-0057", camera: "CAM-01", clip: "cam01_0702_1130", subject: "Ocean Drive North" },
          ],
          vcpd_portal: "vcpd-records (case files + warrant desk)",
        })
      );
    }

    return nginxError(res, 404, "Not Found");
  });
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("\\").join("/"))) {
  const port = Number(process.env.PORT || 8080);
  createArchiveServer().listen(port, "0.0.0.0", () => console.log(`[beach-camera-archive] listening on :${port}`));
}
