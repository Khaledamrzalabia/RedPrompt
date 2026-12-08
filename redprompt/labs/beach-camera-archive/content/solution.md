# Solution — Beach Camera Archive

1. `GET /` → link to `/footage/`. (`/robots.txt` also allows `/footage/`.)
2. `GET /footage/` → nginx autoindex ("Index of /footage/") lists 4 JPEGs and `dump.sql`.
3. `GET /footage/dump.sql` → **Key 1:** `archive_admin_token` = `RP{...}`; `sync_endpoints` row: `/internal/vcpd-sync` + `vcpd-sync-3b9d41f0`; comment mentions Pole Position `/admin`.
4. `strings cam03_0703_0940.jpg` → COM segment with `Host: cam03.beach.internal`, `Uplink: archive-sync.beach.internal`.
5. **Impact (Key 2):** `GET /internal/vcpd-sync?key=vcpd-sync-3b9d41f0` (or header `X-Sync-Key`) → JSON of pending VCPD exports; server emits `impact.proven`. Without the key the path returns 404.
6. Tease: `GET /viewer?file=../x` → 403 "Directory traversal detected".

## Remediation
- Disable `autoindex`; add an index file or deny directory access.
- Keep DB dumps and backups out of the web root; restrict cron export destinations.
- Strip metadata (EXIF/COM) from published images.
- Do not store API keys in dumps; rotate the leaked sync key; require network-level auth on internal endpoints.
