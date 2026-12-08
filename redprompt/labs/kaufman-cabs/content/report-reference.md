# Report Reference — kaufman-cabs (M15)

| Field | Value |
| --- | --- |
| Lab | Kaufman Cabs Dispatch (`kaufman-cabs`, M15) |
| Class | JWT algorithm confusion (RS256 → HS256), CWE-347 / improper signature verification |
| Endpoints | `GET /jwks.json`, `POST /login`, `GET /api/fleet/admin`, `POST /api/dispatch` |
| Root cause | The verifier selects the algorithm from the attacker-controlled `alg` header and, for HS256, uses the published RSA public key as the HMAC secret. |
| Exploit | Download the public key, forge an HS256 token with `role:"admin"` HMAC-signed with the public-key PEM. It verifies, granting fleet-admin access. |
| Impact | Full privilege escalation from `driver` to `admin`/`dispatcher`: read the fleet admin console and dispatch vehicles. |
| Remediation | Pin the expected algorithm server-side (accept only RS256); reject tokens whose `alg` differs; keep verification keys type-segregated so a public key can never be used for HMAC. |
| Evidence | `impact.proven`: `{ action: "cab_dispatched", role: "admin", alg_confusion: true }`; fleet key read with a forged HS256 token. |
