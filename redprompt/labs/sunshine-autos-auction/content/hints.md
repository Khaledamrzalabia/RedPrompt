# Hints

1. (cost 30) `GET /account` shows your record; `PATCH /account` edits it with a JSON body. The UI only offers name/email, but the server does not restrict which fields the body may set. What field distinguishes a dealer from a bidder?

2. (cost 60) Mass assignment: `PATCH /account` with `{"dealerVerified":true}`. The server merges your whole body into the account, so you become a verified dealer with no checks. Now `GET /auction/vip` returns the reserve key (k1).

3. (cost 90) `POST /auction/claim {"itemId":"sunshine-special"}` checks stock, waits, then decrements — a time-of-check/time-of-use gap. The lot has stock 1. Send ~20 claims **concurrently** (all in flight at once, not sequentially): every one passes the stock check before any of them decrements, so the one-of-one is sold many times. That oversell emits the impact (k2).
