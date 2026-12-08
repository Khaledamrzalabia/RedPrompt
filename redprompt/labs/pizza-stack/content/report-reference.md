# Report Reference — Business Logic Flaws (CWE-840 / CWE-20 / CWE-602 / CWE-799)

- **Severity:** High (direct financial loss; free goods).
- **Root cause:** Client-trusted `total`, incomplete input validation (negative quantities in mixed carts), non-idempotent/stackable coupons, auto-approval of zero-value payments.
- **Impact:** Unlimited free orders; potential negative totals (credits/refunds).
- **Fix:** Server-authoritative pricing, strict schema validation, coupon redemption ledger, fraud controls on zero/negative totals.
