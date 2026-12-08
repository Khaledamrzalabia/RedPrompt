# Report reference — VCPD Records Portal

**Findings**
1. **SQL Injection in officer login (Critical).** `POST /api/login` concatenates `badgeId` and `pin` into SQL and returns raw SQLite errors. Authentication bypass with `' OR '1'='1' --`.
2. **Boolean-based blind SQL Injection in case lookup (High).** `GET /api/records/search` concatenates `case`. Although it returns only found/not-found and hides errors, the true/false difference lets an unauthenticated attacker read any table, including sealed incident records.
3. **Verbose error messages (Medium).** Internal SQL error text is returned to the client on the login endpoint.

**Impact:** an outsider can sign in as a watch commander, read sealed case files, and clear active warrants.

**Remediation:** parameterized queries everywhere; generic error responses; separate read-only DB access for the public lookup; rate limiting and alerting on lookup bursts (blind extraction needs hundreds of requests).
