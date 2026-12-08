# Report Reference — malibu-sso (M14)

| Field | Value |
| --- | --- |
| Lab | Malibu Club Single Sign-On (`malibu-sso`, M14) |
| Classes | OAuth 2.0 broken authorization (over-broad scope grant) + open `redirect_uri` (prefix validation) |
| Endpoints | `GET /oauth/authorize`, `POST /oauth/token`, `GET /api/casino/vault` |
| Root cause 1 | Authorization server grants the client-requested `scope` without checking the signed-in user's entitlement. |
| Root cause 2 | `redirect_uri` validated with `startsWith(registeredPrefix)` instead of exact match, so look-alike hosts (`casino.malibu-club.vc.<attacker>`) pass. |
| Exploit | Employee requests `scope=casino:vault`, exchanges the code, reads the vault (flag). Separately, requests a code to an unregistered host, which the server delivers. |
| Impact | Privilege escalation to vault access by a non-entitled account; authorization-code exfiltration to attacker-controlled redirect targets (account takeover primitive). |
| Remediation | Enforce scope entitlement server-side per principal; validate `redirect_uri` by exact match against a registered allow-list; bind `state` and verify it on callback. |
| Evidence | `impact.proven`: `{ action: "oauth_redirect_uri_bypass", host, registered }`; vault `floor_key` retrieved with a `casino:vault` token minted by an employee. |
