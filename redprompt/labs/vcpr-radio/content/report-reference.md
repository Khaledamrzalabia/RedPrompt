# Report Reference — vcpr-radio (M16)

| Field | Value |
| --- | --- |
| Lab | VCPR Radio Listener API (`vcpr-radio`, M16) |
| Class | Rate-limit bypass via GraphQL query batching / field aliasing (improper resource throttling, CWE-770) |
| Endpoint | `POST /graphql` (accepts a single operation or an array of operations) |
| Root cause | The limiter increments once per HTTP request; a request may contain thousands of `checkPin` resolver calls, so the 5-req/min limit does not bound brute force. |
| Exploit | One request carrying 10,000 batched/aliased `checkPin(pin:"NNNN")` operations enumerates the entire 4-digit keyspace; one returns the sealed record. |
| Impact | Disclosure of a PIN-sealed call recording (the intended protection fully bypassed). |
| Remediation | Count and limit resolver invocations / query cost per request; cap batch size, query depth and aliased-field count; add a per-secret lockout independent of request shape; disable batching if not required. |
| Evidence | `impact.proven`: `{ action: "sealed_call_disclosed", callId: "VCPR-1986-W", technique: "batching" }`. |
