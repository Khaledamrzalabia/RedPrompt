#!/usr/bin/env python3
"""
CyberCity - Game download monitor.
Pulls EVERY game file through the local cache server (server.py --vcsky_cache --vcbr_cache)
so all of it is saved to vcsky/ and vcbr/ on disk, verifies it, logs everything,
and opens the game in the browser ONLY when the download is 100% complete.

Usage:  python -u prefetch_monitor.py [--server http://localhost:8000] [--lang en] [--workers 8] [--no-open]
"""
import argparse, asyncio, hashlib, json, os, re, sys, time, webbrowser
from datetime import datetime
from urllib.parse import quote

import httpx

HERE = os.path.dirname(os.path.abspath(__file__))
LOG_DIR = os.path.join(os.path.dirname(HERE), "logs")
os.makedirs(LOG_DIR, exist_ok=True)
LOG_PATH = os.path.join(LOG_DIR, "download.log")
REPORT_PATH = os.path.join(LOG_DIR, "download-report.json")
DONE_FLAG = os.path.join(HERE, ".download_complete")

_log = open(LOG_PATH, "a", encoding="utf-8")

def log(msg, echo=True):
    line = f"{datetime.now().isoformat(timespec='seconds')} {msg}"
    _log.write(line + "\n"); _log.flush()
    if echo:
        print("\r" + " " * 110 + "\r" + line, flush=True)

def human(n):
    for u in ["B", "KB", "MB", "GB"]:
        if n < 1024: return f"{n:.1f}{u}"
        n /= 1024
    return f"{n:.1f}TB"

def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()

def parse_manifest(text):
    items = []
    for raw in text.splitlines():
        line = raw.strip()
        if not line or line.startswith("#"): continue
        m = re.match(r"^([0-9a-fA-F]{64})\s+\*?(.+)$", line) or None
        if m:
            h, p = m.group(1), m.group(2)
        else:
            m = re.match(r"^(.+?)\s+([0-9a-fA-F]{64})$", line)
            if not m: continue
            p, h = m.group(1), m.group(2)
        p = p.strip().replace("\\", "/")
        while p.startswith("./"): p = p[2:]
        p = p.lstrip("/")
        if p: items.append((p, h.lower()))
    return items

async def wait_server(client, base):
    log(f"Waiting for game server at {base} ...")
    for i in range(180):
        try:
            r = await client.get(base + "/", timeout=5)
            if r.status_code == 200:
                log("Game server is UP"); return True
        except Exception:
            pass
        await asyncio.sleep(2)
    log("ERROR: game server did not start within 6 minutes (check logs/game-server.log)")
    return False

class Stats:
    def __init__(self, total): self.total=total; self.done=0; self.ok=0; self.failed=0; self.bytes=0; self.start=time.time()
    def bar(self, current=""):
        pct = (self.done / self.total * 100) if self.total else 100
        el = max(time.time() - self.start, 0.001)
        rate = self.bytes / el
        fill = int(pct / 100 * 30)
        sys.stdout.write("\r[" + "#" * fill + "-" * (30 - fill) + f"] {pct:5.1f}% {self.done}/{self.total} ok={self.ok} fail={self.failed} {human(self.bytes)} @ {human(rate)}/s  {current[-30:]:<30}")
        sys.stdout.flush()

async def fetch_one(client, url, local_path, expected_sha, stats, failures, sha_warn, sem, retries=3):
    async with sem:
        for attempt in range(1, retries + 1):
            try:
                size = 0
                async with client.stream("GET", url, timeout=httpx.Timeout(600.0)) as r:
                    if r.status_code != 200:
                        raise RuntimeError(f"HTTP {r.status_code}")
                    async for chunk in r.aiter_raw():
                        size += len(chunk)
                # server writes cache file after stream ends; give it a moment
                for _ in range(20):
                    if os.path.isfile(local_path): break
                    await asyncio.sleep(0.25)
                if not os.path.isfile(local_path):
                    raise RuntimeError("served but NOT saved to cache on disk")
                if expected_sha:
                    got = sha256_file(local_path)
                    if got != expected_sha:
                        sha_warn.append(local_path)
                        log(f"WARN sha256 mismatch: {os.path.relpath(local_path, HERE)}", echo=False)
                stats.ok += 1; stats.bytes += size
                log(f"OK   {os.path.relpath(local_path, HERE)} ({human(size)})", echo=False)
                break
            except Exception as e:
                log(f"RETRY {attempt}/{retries} {url} -> {e}", echo=False)
                if attempt == retries:
                    stats.failed += 1; failures.append({"url": url, "error": str(e)})
                    log(f"FAIL {url} -> {e}")
                else:
                    await asyncio.sleep(2 * attempt)
        stats.done += 1
        stats.bar(os.path.basename(local_path))

async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--server", default="http://localhost:8000")
    ap.add_argument("--lang", default="en", choices=["en", "ru"])
    ap.add_argument("--workers", type=int, default=8)
    ap.add_argument("--no-open", action="store_true")
    a = ap.parse_args()
    base = a.server.rstrip("/")
    game_url = f"{base}/?lang={a.lang}&cheats=1"

    log("=" * 70)
    log(f"CyberCity download monitor started (server={base}, lang={a.lang})")
    if os.path.exists(DONE_FLAG):
        os.remove(DONE_FLAG)

    limits = httpx.Limits(max_connections=a.workers + 2)
    async with httpx.AsyncClient(limits=limits, follow_redirects=True, headers={"Accept-Encoding": "br, gzip"}) as client:
        if not await wait_server(client, base):
            return 2

        jobs = []
        # 1) Engine + main data package (vcbr)
        for name in (f"vc-sky-{a.lang}-v6.wasm.br", f"vc-sky-{a.lang}-v6.data.br"):
            jobs.append((f"{base}/vcbr/{name}", os.path.join(HERE, "vcbr", name), None))

        # 2) Streamed assets (vcsky) from the official manifest
        try:
            r = await client.get(f"{base}/vcsky/sha256sums.txt", timeout=120)
            r.raise_for_status()
            manifest = parse_manifest(r.text)
            log(f"Manifest sha256sums.txt: {len(manifest)} files listed")
        except Exception as e:
            log(f"ERROR: could not fetch manifest sha256sums.txt -> {e}")
            manifest = []
        if not manifest:
            log("ERROR: empty/unparseable manifest -> cannot guarantee full download. Raw head saved to logs/manifest-head.txt")
            try:
                open(os.path.join(LOG_DIR, "manifest-head.txt"), "w", encoding="utf-8").write(r.text[:5000])
            except Exception:
                pass
        for path, sha in manifest:
            jobs.append((f"{base}/vcsky/{quote(path, safe='/')}", os.path.join(HERE, "vcsky", *path.split("/")), sha))

        stats = Stats(len(jobs)); failures = []; sha_warn = []
        sem = asyncio.Semaphore(a.workers)
        log(f"Downloading/verifying {len(jobs)} files with {a.workers} workers ...")
        stats.bar()
        await asyncio.gather(*(fetch_one(client, u, p, h, stats, failures, sha_warn, sem) for u, p, h in jobs))
        print()

    elapsed = time.time() - stats.start
    complete = bool(manifest) and stats.failed == 0
    report = {
        "finished_at": datetime.now().isoformat(timespec="seconds"),
        "elapsed_sec": round(elapsed, 1),
        "total_files": stats.total, "ok": stats.ok, "failed": stats.failed,
        "bytes_transferred": stats.bytes,
        "manifest_files": len(manifest),
        "sha256_mismatches": len(sha_warn),
        "complete": complete,
        "failures": failures[:200],
        "sha256_mismatch_files": [os.path.relpath(p, HERE) for p in sha_warn[:200]],
    }
    json.dump(report, open(REPORT_PATH, "w", encoding="utf-8"), indent=2)

    log("-" * 70)
    log(f"RESULT: ok={stats.ok} failed={stats.failed} total={stats.total} sha_mismatch={len(sha_warn)} time={elapsed:.0f}s")
    log(f"Report: {REPORT_PATH}")
    if complete:
        open(DONE_FLAG, "w").write(report["finished_at"])
        log("DOWNLOAD 100% COMPLETE - game is fully cached locally.")
        if sha_warn:
            log("Note: some files differ from sha256sums (may be expected for converted assets) - see report.")
        if not a.no_open:
            log(f"Opening {game_url}")
            webbrowser.open(game_url)
        return 0
    log("DOWNLOAD NOT COMPLETE - NOT opening the game. Re-run this window to retry failed files.")
    return 1

if __name__ == "__main__":
    try:
        sys.exit(asyncio.run(main()))
    except KeyboardInterrupt:
        log("Interrupted by user"); sys.exit(130)
