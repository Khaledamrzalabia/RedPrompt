# Solution — Lifeguard HQ

1. `POST /login` with `username=nobody` → "Unknown username." vs `username=admin` → "Incorrect password for admin." (enumeration).
2. L1's `config.php.bak` says "Lifeguard HQ shares our default bootstrap creds: admin / admin".
3. Log in `admin` / `admin`. Note response headers: no `X-Frame-Options`, no `Content-Security-Policy`, no `Strict-Transport-Security`; `lg_session` cookie lacks `HttpOnly`/`SameSite`.
4. **Key 1:** footer → `/debug` → environment dump contains `HQ_AUDIT_TOKEN=RP{...}`.
   (Unauthenticated `/debug` throws a verbose Werkzeug-style traceback — version + path disclosure.)
5. **Key 2 (impact):** `POST /alerts` (`level=red&message=...`) as admin → public status page changes; server emits `impact.proven`.

**Clickjacking PoC (bonus, report-worthy):**
```html
<iframe src="http://lifeguard/dashboard" style="opacity:.1;width:900px;height:700px"></iframe>
```
The dashboard renders inside a foreign frame because no frame-ancestors / X-Frame-Options policy is sent.

## Remediation
- Force rotation of bootstrap accounts on first login; disable/rename `admin`.
- Never run debug mode in production; generic error pages only.
- Send `Content-Security-Policy: frame-ancestors 'none'`, `X-Frame-Options: DENY`, HSTS; set cookies `HttpOnly; Secure; SameSite=Strict`.
- Use one generic login error message; rate-limit login.
- Remove version banners (`Server`, `X-Powered-By`).
