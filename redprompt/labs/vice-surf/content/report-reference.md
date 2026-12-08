# Report Reference — Cookie / Session Tampering (CWE-565 / CWE-602 / CWE-347)

- **Severity:** Critical (privilege escalation to staff with no credentials).
- **Root cause:** Session state stored client-side as unsigned Base64 JSON and trusted by the server; legacy JWT parser accepts `alg:none`.
- **Impact:** Full staff panel access, disclosure of internal keys and all customer orders, ability to perform staff-only actions.
- **Fix:** Server-side sessions or signed/encrypted cookies, algorithm pinning, strong secrets, authorization re-validation.
