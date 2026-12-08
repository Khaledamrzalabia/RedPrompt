# Report Reference — Cross-Site Scripting (CWE-79)

- **Severity:** High (session theft of a privileged support account).
- **Variants:** Reflected (attribute + JS string contexts) and DOM-based (hash → innerHTML).
- **Impact:** Arbitrary script in the victim's authenticated context; cookie/session exfiltration.
- **Fix:** Context-aware output encoding, avoid innerHTML sinks, HttpOnly cookies, strict CSP.
