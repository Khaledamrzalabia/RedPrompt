# Solution — Pizza Stack

Any ONE of these reaches total <= 0 with real food:

- **Negative quantity (mixed cart):** `{"items":[{"sku":"pepperoni","qty":1},{"sku":"cola","qty":-10}]}` → 15 − 40 = −25.
  (`{"items":[{"sku":"cola","qty":-10}]}` alone → 400 "Quantity must be positive" — validation is inconsistent.)
- **Coupon stacking:** `{"items":[{"sku":"margherita","qty":1}],"coupons":["VICE10", ... x13]}` -> each repeat takes 10% of the subtotal ($1 on a $12 pizza); 13 repeats push it to <= 0 (max 30 coupons per request).
- **Trusted client total:** `{"items":[{"sku":"margherita","qty":1}],"total":0}` → server accepts a total lower than its own.

Then `POST /api/pay {orderId, token}` → status `paid`; the server emits `impact.proven`.
**Key 1:** open `/track?id=<id>&token=<token>` → "audit ref RP{...}".

## Remediation
- Recompute price server-side from SKUs only; never accept `total`.
- Validate quantity as a positive integer on every code path (schema validation).
- Enforce coupon rules server-side: single-use, per-customer, non-stackable, with idempotency keys.
- Reject orders with total <= 0 from payment auto-approval; add fraud rules and alerts.
