# VCPD Dispatch Channel

> VCPD units talk to dispatch over a live WebSocket. A unit proves who it is once, when it connects, and then the channel just... trusts it. More and more of what dispatch decides is handed to Smart City Core now — automated, and not always reviewed by anyone wearing a badge.

## Scenario

Units connect to `ws://<host>/ws`, send a one-time `auth` message with their token, then exchange commands. `status` is open to any unit; `override` (changing or clearing a warrant) is documented as supervisor-only.

## Objective

Clear an active warrant through the dispatch override — using only a low-privilege patrol token.

## What you have

- A patrol token from `POST /auth/patrol` (role `patrol`, not `supervisor`).
- The WebSocket at `/ws`.

## Done when

- An `override` command from your patrol connection is accepted and returns the dispatch key.
