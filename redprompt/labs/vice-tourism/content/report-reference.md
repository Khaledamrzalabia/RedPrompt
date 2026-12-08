# Report Reference — Open Redirect → Session Leakage (CWE-601 / CWE-598)

- **Severity:** High (open redirect combined with an SSO ticket in the URL = account takeover).
- **Root cause:** Unvalidated `next` parameter; session identifier appended to outbound redirect URL.
- **Impact:** Takeover of any signed-in user, including staff, via a single click on a trusted-domain link.
- **Fix:** Redirect allowlist, opaque short-lived exchange tickets, no secrets in URLs, referrer policy.
