# Report Reference — Broken Access Control (CWE-862 / CWE-639 / CWE-425)

- **Severity:** High.
- **Root cause:** Management routes lack server-side authorization; reservation listing trusts a client-supplied `role` parameter.
- **Impact:** Disclosure of all members' PII and reservations, disclosure of internal secrets, and unauthorized financial actions (house credit issuance).
- **Fix:** Central authorization middleware, role from the server-side session only, deny-by-default routing, audit and alert on admin actions.
