# Solution — Ocean View Hotel

1. `GET /robots.txt` → reveals `/backup/`, `/.git/`, `/staff-ops`.
2. `GET /config.php.bak` (or `/backup/config.php.bak`) → leaks:
   - DB creds, `STAFF_OPS_PATH=/staff-ops`, `STAFF_OPS_KEY=ov-ops-7fa31c9e`, and `OPS_FLAG` (**Key 1 flag**).
3. Alternatively `GET /.git/logs/HEAD` → leaks the same ops key in a commit message.
4. **Impact (Key 2):** `GET /staff-ops?key=ov-ops-7fa31c9e` (or header `X-Ops-Key`) → staff console loads and
   the server emits `impact.proven`. Without the key the path returns 404 (hidden-mode).

## Remediation
- Never deploy editor backups (`.bak`, `~`, swap files) or `.git/` to web roots.
- Treat leaked secrets as compromised; rotate DB creds and the ops key.
- Put the staff console behind real authentication, not a shared static key.
