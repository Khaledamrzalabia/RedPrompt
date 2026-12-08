# Hints

1. (cost 25) `POST /graphql` with `{ "query": "{ checkPin(pin:\"0000\"){ ok transcript } }" }`. Try a handful of wrong PINs; after 5 in a minute you get HTTP 429. One PIN per request will never finish 10,000 guesses in time.

2. (cost 50) Read the limit again: it counts **requests**, not the PIN checks inside them. A single request can carry many operations. Send a JSON **array** of `{query}` objects (batching), or one query with many **aliased** `checkPin` fields (aliasing).

3. (cost 75) Build one POST body — a 10,000-element array, each element `{"query":"{ r: checkPin(pin:\"NNNN\"){ ok transcript station_key } }"}` for `NNNN` = `0000`..`9999`. The whole sweep is one request. Scan the response array for the element whose `r.ok` is `true`.
