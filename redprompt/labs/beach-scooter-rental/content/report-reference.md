# Report Reference — IDOR / BOLA (CWE-639 / OWASP API1:2023)

- **Severity:** High (horizontal auth bypass; PII disclosure + unauthorized state change).
- **Root cause:** `ref` is trusted as both identifier and authorization; no owner check on read or cancel.
- **Impact:** Read any customer's PII; cancel/alter any booking.
- **Fix:** Bind objects to the authenticated user and verify ownership server-side on every access; treat Base64 as encoding, not a secret.
