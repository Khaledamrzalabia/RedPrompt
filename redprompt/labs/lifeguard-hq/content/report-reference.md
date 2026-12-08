# Report Reference — Security Misconfiguration (CWE-1188 / CWE-489 / CWE-1021 / CWE-204)

- **Severity:** Critical (default admin creds → full staff portal + secrets via debug console).
- **Root cause:** Install-time defaults kept in production: bootstrap `admin/admin`, framework debug mode on, no security headers, verbose banners, user-enumerating login errors.
- **Impact:** Admin takeover, environment secrets disclosure (DB URL, tokens), public-facing alert tampering, clickjacking of the staff dashboard, crew PII exposure.
- **Fix:** Hardening checklist on deploy (disable defaults, debug off, security headers, cookie flags, uniform auth errors, banner removal).
