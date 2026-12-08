# Report Reference — sunshine-autos-auction (M24)

| Field | Value |
| --- | --- |
| Lab | Sunshine Autos Auction (`sunshine-autos-auction`, M24) |
| Classes | Mass assignment (CWE-915) → privilege gain; race condition / TOCTOU (CWE-367) → oversell of a unique resource |
| Endpoints | `GET/PATCH /account`, `GET /auction/vip` (dealer-gated), `POST /auction/claim` |
| Root cause 1 | `PATCH /account` merges the entire request body into the account record (`Object.assign`) with no field allow-list, so `dealerVerified` is client-settable. |
| Root cause 2 | `POST /auction/claim` checks stock, awaits, then decrements — a non-atomic check-then-act over a shared counter. |
| Exploit | `PATCH /account {"dealerVerified":true}` → dealer → `GET /auction/vip` reveals the reserve key (k1). ~20 concurrent `POST /auction/claim` on the stock-1 lot all pass the check before any decrement, overselling it (k2). |
| Impact | Unauthorized dealer privilege; a one-of-one lot sold to multiple concurrent claims (stock driven negative). |
| Remediation | Bind only an allow-listed input DTO (name/email) and set privileged fields server-side; make claim atomic via conditional UPDATE / row lock / unique constraint / compare-and-set. |
| Evidence | k1: `GET /auction/vip` `reserve_key` equals the flag after mass assignment. k2: `impact.proven` `{ action: "oversold_one_of_one_via_race", lot: "sunshine-special", winners: >1, stock_after: <0 }`. |
