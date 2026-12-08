# Report Reference — vcpd-dispatch (M18)

| Field | Value |
| --- | --- |
| Lab | VCPD Dispatch Channel (`vcpd-dispatch`, M18) |
| Class | Missing per-message authorization on a WebSocket + replayable session token (CWE-285 / CWE-294) |
| Transport | WebSocket `/ws`; HTTP `POST /auth/patrol` issues tokens |
| Root cause | Authorization is validated only at the one-time `auth` handshake; the `override` command trusts any authenticated connection regardless of role. The token carries no nonce/expiry and is replayable. |
| Exploit | Authenticate with a `patrol` token, then send the supervisor-only `override` command; it is accepted. The same token replays on new connections. |
| Impact | A low-privilege unit clears/alters active warrants (police-dispatch tampering). |
| Remediation | Re-check authorization on every message against the connection's role; use short-lived single-use session tokens bound to the connection; enforce least privilege per command; log privileged actions. |
| Evidence | `impact.proven`: `{ action: "dispatch_override", warrantId: "VCPD-1986", by_role: "patrol", authorized_role: "supervisor" }`. |
