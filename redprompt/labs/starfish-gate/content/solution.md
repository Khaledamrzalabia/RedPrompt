# Solution — starfish-gate (M12)

**Vulnerability:** Broken Function-Level Authorization (BFLA / OWASP API5). The server enforces *authentication* (a valid session) on the override function but not *authorization* (the admin role). The admin-only restriction is implemented purely by hiding the control in the UI.

## Steps

1. **Sign in** as the ordinary operator:
   - `POST /login` with `email=j.reyes@vicebeach.gov&password=bridge2024`.
   - You receive a `session` cookie (HMAC-signed; this lab is **not** about tampering with it — leave it alone).

2. **Recon the control API.** Open `/dashboard`. The override button is rendered `disabled`. The panel loads `/panel.js`, which documents the control endpoints:
   - `GET /api/bridge/status` — any operator.
   - `POST /api/bridge/override {open:true}` — labelled "admin console only".

3. **Call the privileged function directly.** The disabled button only stops the *browser* from sending the request. Send it yourself with your operator cookie:
   ```bash
   curl -s -X POST http://<host>/api/bridge/override \
     -H 'content-type: application/json' \
     -b 'session=<your operator session cookie>' \
     --data '{"open":true}'
   ```
   The server checks the session exists, never checks `role === "admin"`, flips the gate to `OVERRIDE-OPEN`, and returns the override key (the flag) plus a success message.

4. **Impact.** The lab emits `impact.proven` with `role: "operator"` and `authorized_role: "admin"`, and the public status board now reads **OVERRIDE — GATE OPEN**.

## Why the fix is the lesson

Authorization must be checked **server-side, per function**, against the caller's role — not inferred from which controls the UI chose to render. The read-only `GET /api/bridge/status` is the correct contrast: it is open to every operator by design, so no privileged action rides on a hidden button.

## Story note

The override audit trail shows the last manual override was performed by `whistler_` ("operations — not reviewed"), three weeks earlier — the same handle surfacing across OceanBay's systems.
