# Report Reference — Stored XSS (CWE-79 / CWE-184 / CWE-1004)

- **Severity:** Critical (stored XSS reaching a privileged user → session hijack → admin takeover).
- **Root cause:** Blacklist filter (`<script>` only) + raw rendering in the moderator queue; session cookie readable by JavaScript.
- **Impact:** Theft of the moderator session; access to the editors' desk and the Starfish Island gateway staff entry.
- **Fix:** Output encoding, allowlist sanitizer, CSP, HttpOnly cookies, isolate moderation previews.
