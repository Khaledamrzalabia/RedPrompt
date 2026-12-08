# Solution — sunshine-autos-auction (M24)

**Chain:** mass assignment (CWE-915) → privilege gain (verified dealer) → race condition / TOCTOU (CWE-367) → oversell of a unique resource.

## Stage 1 — mass assignment to a verified dealer (k1)

`PATCH /account` does `Object.assign(account, body)` with no allow-list, so any field in the body is written to the account:
```
PATCH /account
{"name":"Tommy","dealerVerified":true}
```
`dealerVerified` was never an editable field — but the server does not know that. You are now a verified dealer. `GET /auction/vip` returns the dealer-only reserve key, which is the flag.

## Stage 2 — race the one-of-one claim (k2)

`POST /auction/claim` is a textbook time-of-check/time-of-use bug:
```
if (stock > 0) {          // time-of-check
    await <db round-trip>; // the window
    stock -= 1;            // time-of-use
    winners.push(...)
}
```
The Sunshine Special has `stock: 1`. A single claim wins it legitimately. But firing many claims **concurrently** means they all evaluate `stock > 0` (all see 1) before any of them reaches the decrement. Every one proceeds, so the single unit is "sold" to many winners and stock goes negative:
```
for i in 1..20: POST /auction/claim {"itemId":"sunshine-special"}   # all at once
```
Multiple `claimed:true` responses come back; the lab emits `impact.proven` on the oversell. The one-of-one you were never allowed to bid on is yours — more than once.

## Why the fix is the lesson

- **Mass assignment:** never bind request bodies straight onto a model. Use an explicit allow-list (only `name`, `email`), or a separate input DTO; privileged fields (`dealerVerified`, `tier`, `role`) are set only by trusted server logic.
- **Race condition:** make check-and-decrement atomic. Use a single conditional update (`UPDATE lots SET stock = stock - 1 WHERE id = ? AND stock > 0`), a row lock / `SELECT ... FOR UPDATE`, a unique constraint, or an atomic compare-and-set. Never check a shared resource, yield, then mutate it.

## Story note

Sunshine Autos hands a non-dealer a car that only existed once, in a window it left open. The mainland's institutions are not malicious here — they are just sloppy, and sloppy is enough. Next stop: Core.
