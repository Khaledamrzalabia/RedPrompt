# Report Reference — Directory Listing / Sensitive File Exposure (CWE-548 / CWE-538 / CWE-200)

- **Severity:** High (exposed DB dump with secrets → access to an internal evidence-sync API).
- **Root cause:** `autoindex on` on a directory without an index; nightly export script writes dumps into the web root; metadata not stripped.
- **Impact:** Disclosure of the archive admin token, internal hostnames and a working API key for the VCPD evidence sync.
- **Fix:** Disable autoindex, move exports out of the web root, strip metadata, rotate secrets, authenticate internal APIs.
