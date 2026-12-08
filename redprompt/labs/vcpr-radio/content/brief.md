# VCPR Radio Listener API

> Vice City Public Radio keeps one call sealed behind a four-digit caller PIN — the last thing a listener named `whistler_` ever phoned in. The station knows people will try every PIN, so it rate-limits the guesses. It counts the wrong thing.

## Scenario

The VCPR app talks to a small GraphQL endpoint at `POST /graphql`. A public field returns the station info; a PIN-gated field, `checkPin(pin:"NNNN")`, unlocks a sealed call recording. To stop brute force, the station limits callers to **5 requests per minute**.

## Objective

Recover the sealed call. There are only 10,000 possible PINs, but at 5 tries a minute that is hours — unless the rate limit can be made to count something other than your attempts.

## What you have

- `POST /graphql` accepting `{"query":"..."}` — or an **array** of such objects.

## Done when

- A `checkPin` call returns `ok: true` with the sealed transcript (and the station key).
