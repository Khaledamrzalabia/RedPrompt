# Cherry Popper Freight

> This is the middle of the story. You have read Whistler's trips, calls and records; now you reach the freight network that quietly carries OceanBay's "operations." Whistler's own freight account is still here — and about to be locked, not by a clerk, but by an automated system that does whatever a cached page tells it to. If you can decide what that page says, you decide what the machine does.

## Scenario

Cherry Popper Freight serves its tracking pages through a **caching front proxy** in front of a backend. The backend also hosts an internal control plane under `/internal/*` that the front blocks from the public. An automated freight-ops **monitor** (no human in the loop) polls a review shipment's page and acts on what it renders.

## Objective (a three-stage cascade)

1. **Smuggle** a request past the front proxy to reach the internal control plane.
2. **Poison the cache** for a public tracking page so everyone — including the monitor — is served your content.
3. Let the **automated monitor** render your payload and lock Whistler's account. (The script is only the delivery; the real bugs are the desync and the unkeyed cache.)

## What you have

- Public pages: `GET /track?id=...` (cached; watch `X-Cache`).
- The front: `POST /proxy` (forwards a raw request stream to the origin).
- The monitor poll: `POST /ops/tick`.

## Done when

- The monitor marks Whistler's freight account `LOCKED`.
