# Solution — cherry-popper-freight (M20, Midpoint)

**Cascade:** HTTP request smuggling (CL.TE desync) → web cache poisoning (unkeyed cache) → stored XSS executed by a non-human consumer. The smuggling and the unkeyed cache are the core bugs; the XSS is only the delivery of the final payload.

## Stages

1. **Smuggle past the front (k1).** The internal control plane is blocked from the public (`POST /internal/cache/set` → 403). The front (`POST /proxy`) forwards a raw request stream. Craft an embedded request that declares **both** `Content-Length` and `Transfer-Encoding: chunked`:
   ```
   POST /track HTTP/1.1
   Host: freight
   Content-Length: 5
   Transfer-Encoding: chunked

   0

   POST /internal/cache/set HTTP/1.1
   Host: freight
   Content-Type: application/json
   Content-Length: <n>

   {"path":"/track?id=CP-1986","content":"<script>lockAccount('whistler_')</script><p>shipment held</p>"}
   ```
   The front frames the first request by `Content-Length`; the backend honours `chunked`, ends the body at `0\r\n\r\n`, and parses the remainder as a new request it trusts as internal. Reaching `/internal/cache/set` this way returns the freight-ops key (the flag).

2. **Cache poisoning.** The internal request writes the cache entry for `/track?id=CP-1986`. The cache key is the path only, so the next `GET /track?id=CP-1986` serves your script to everyone (`X-Cache: HIT`).

3. **Stored XSS via the automated monitor (k2).** The freight-ops monitor polls `POST /ops/tick`, renders the poisoned `/track?id=CP-1986`, and executes the injected `lockAccount('whistler_')`. Whistler's freight account becomes `LOCKED`. The lab emits `impact.proven` — the Midpoint: the mainland opens, but a non-human system just acted on Whistler.

## Why the fix is the lesson

- **Smuggling:** front and backend must agree on message framing. Reject requests carrying both `Content-Length` and `Transfer-Encoding`; normalise/strip ambiguous framing at the edge; use HTTP/2 to the origin.
- **Cache poisoning:** include every input that influences a response in the cache key, or do not cache influenced responses; never serve one client's influenced response to another.
- **Stored XSS:** output-encode untrusted content and apply a strict CSP, so a poisoned page cannot execute script even if it is served.

## Story note (Midpoint)

Whistler's account is locked "by the freight-ops monitor (non-human)" — the clearest sign yet that the city's actions are driven by an automated authority, not people. This is the turn of the campaign.
