# Report Reference — Information Disclosure (CWE-538 / CWE-527)

- **Severity:** High (secret + privileged path disclosure → unauthorized access).
- **Root cause:** Backup artifacts and `.git/` served from the web root; privileged console gated by a static leaked key.
- **Impact:** Full read of app config (DB creds) and access to the staff operations console.
- **Fix:** Block dotfiles/backups at the web server; remove VCS metadata from deploys; enforce authenticated, role-based access; rotate exposed secrets.
