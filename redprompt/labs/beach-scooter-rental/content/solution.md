# Solution — Beach Scooter Rental

1. Book a scooter → you get a link `/booking?ref=<base64>`.
2. Decode the ref: `base64 -d` → `booking:<id>` (e.g. your id). Enumerate downward to `booking:1001..1004`.
3. **Key 1 (flag):** `/booking?ref=<base64(booking:1003)>` → Avery Carrington's booking exposes a MANAGER VOUCHER containing the flag. (All victim bookings leak PII: name/phone/email.)
4. **Key 2 (impact):** `POST /booking/cancel` with a victim ref (e.g. 1001) → server cancels a booking that isn't yours and emits `impact.proven`.

## Remediation
- Enforce object-level authorization: a booking is viewable/cancellable only by its owner (session-bound), regardless of the ref.
- Opaque refs are not access control; use unguessable ids AND an ownership check.
