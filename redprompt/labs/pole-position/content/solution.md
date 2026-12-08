# Solution — Pole Position

1. Log in as `guest@example.vc` / `guest1986`. View `/static/app.js`: admin link is only hidden client-side; comment lists `/admin`, `/admin/user/:id`, `POST /admin/user/:id/comp`.
2. `GET /reservations?role=admin` → every member's reservation, phone, and notes (Diaz: "Back entrance — no cameras").
3. **Key 1:** `GET /admin` (no session needed) → Manager notes → `Cash-office override code: RP{...}`.
4. **Key 2 (impact):** `POST /admin/user/5/comp` with `amount=5000` from the guest session (or no session) → credit added, audit row written, `impact.proven` emitted.

## Remediation
- Enforce authorization on the server for every route and action (deny by default, role check middleware).
- Never derive authorization from request parameters (`role=`, `debug=`, hidden fields).
- Hiding UI elements is not access control.
- Log and alert on privileged actions from non-privileged principals.
