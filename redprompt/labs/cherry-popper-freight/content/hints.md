# Hints

1. (cost 30) `/track` pages are cached by the front (see `X-Cache: HIT/MISS`). The backend's `/internal/*` control plane is blocked from the public — `POST /internal/cache/set` directly returns 403. But the front forwards a raw client request stream via `POST /proxy`.

2. (cost 60) Classic CL.TE desync: send `POST /proxy` a raw HTTP request stream (`Content-Type: application/octet-stream`) whose embedded request declares **both** `Content-Length` **and** `Transfer-Encoding: chunked`. The front frames by Content-Length; the backend honours chunked, ends the body at the `0\r\n\r\n` terminator, and treats the trailing bytes as a new request it trusts as internal.

3. (cost 90) After the chunked terminator, smuggle `POST /internal/cache/set` with JSON `{"path":"/track?id=CP-1986","content":"<script>lockAccount('whistler_')</script>..."}`. The cache key is the path only, so `/track?id=CP-1986` now serves your script. The monitor polls `POST /ops/tick`, renders the poisoned page, and executes the lock.
