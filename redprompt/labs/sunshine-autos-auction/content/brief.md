# Sunshine Autos Auction

> The last stop on the mainland before you go after Core itself. Sunshine Autos runs the city's rare-car auction — and tonight's headline lot is a one-of-one. You are not a dealer, so you cannot bid on it. But the account page trusts you more than it should, and the claim button has a gap in it wide enough to drive a car through. Twice.

## Scenario

The auction house has a bidder account system and a dealer-only VIP auction. Two server-side flaws let a plain bidder walk away with the unique lot.

## Objective (two stages)

1. **Mass assignment (k1).** `PATCH /account` merges your whole request body into your account record with no field allow-list. Set `dealerVerified` yourself to unlock the VIP auction and read its reserve key.
2. **Race condition (k2).** `POST /auction/claim` checks the lot's stock, waits, then decrements it — a time-of-check/time-of-use gap. The Sunshine Special has stock 1. Fire your claims concurrently so the single unit is sold more than once.

## What you have

- `GET /account`, `PATCH /account` (JSON body).
- `GET /auction/vip` (dealers only), `POST /auction/claim` with `{"itemId":"sunshine-special"}`.

## Done when

- The one-of-one lot has been claimed by more than one concurrent request — oversold through the race.
