# Kaufman Cabs Dispatch

> Kaufman Cabs runs on OceanBay's fleet identity service. Drivers get a signed token the moment they clock in; dispatchers get a more powerful one. The service even publishes the key it verifies tokens with, so anyone can check a token is genuine. Genuine — and, if the verifier is careless about *how* a token is signed, forgeable.

## Scenario

Fleet apps authenticate with JSON Web Tokens signed **RS256** by the identity service. The verifying services fetch the RSA **public** key from `/jwks.json`. The fleet admin console and the dispatch API require a `dispatcher` or `admin` role; a driver token does not have it.

## Objective

1. Read the Kaufman fleet admin console (the fleet key lives there).
2. Dispatch a cab to yourself.

Both require a token your driver login will not give you. Make one anyway.

## What you have

- A driver token from `POST /login` (role `driver`).
- The fleet public key at `/jwks.json`.

## Done when

- `GET /api/fleet/admin` returns the fleet key.
- `POST /api/dispatch` succeeds.
