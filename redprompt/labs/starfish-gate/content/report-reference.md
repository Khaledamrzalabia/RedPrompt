# Report Reference — starfish-gate (M12)

| Field | Value |
| --- | --- |
| Lab | Starfish Island Bridge Control (`starfish-gate`, M12) |
| Class | Broken Function-Level Authorization (OWASP API Security Top 10 — API5:2023) |
| Affected function | `POST /api/bridge/override` |
| Root cause | Function performs an authentication check (valid session) but no authorization check (admin role). The admin restriction is enforced only by hiding the control in the UI (`<button disabled>`). |
| Exploit | Authenticate as a low-privilege `operator`, then call the override endpoint directly with the operator session cookie. The UI never sends this request, but the server honours it. |
| Impact | Unauthorized manual opening of the Starfish Island drawbridge (safety-critical civic control) by a non-admin account. |
| Correct contrast | `GET /api/bridge/status` is read-only and intentionally available to any operator — no privileged state change depends on a hidden control. |
| Remediation | Enforce role-based authorization on every state-changing function server-side (e.g. `if (session.role !== "admin") return 403`). Treat UI hiding as cosmetic, never as an access control. Log and alert on override attempts by non-admin roles. |
| Evidence | `impact.proven` event: `{ action: "bridge_override", role: "operator", authorized_role: "admin", bridge: "open" }`. |
