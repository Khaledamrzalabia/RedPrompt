# Report Reference — cherry-popper-freight (M20, Midpoint)

| Field | Value |
| --- | --- |
| Lab | Cherry Popper Freight (`cherry-popper-freight`, M20) |
| Classes | HTTP request smuggling (CL.TE desync, CWE-444) → web cache poisoning (unkeyed input, CWE-524/349) → stored XSS (CWE-79) |
| Endpoints | `POST /proxy` (front), `POST /internal/cache/set` (internal), `GET /track`, `POST /ops/tick` (automated monitor) |
| Root cause 1 | Front and backend disagree on message framing (CL vs chunked), so a smuggled request bypasses the front's block on `/internal/*` and is trusted as internal. |
| Root cause 2 | Cache keyed on path only; an internally-set entry is served to every visitor. |
| Root cause 3 | Poisoned content is rendered/executed by an automated consumer with no output encoding or CSP. |
| Exploit | Smuggle `POST /internal/cache/set` to poison `/track?id=CP-1986` with a lock-script; the automated monitor renders it and locks Whistler's account. |
| Impact | Internal-control-plane access from the public edge; cache poisoning of a public page; automated, unauthorised account lock (Midpoint). |
| Remediation | Reject ambiguous CL+TE framing / normalise at the edge; key caches on all influencing inputs; output-encode + strict CSP on rendered content; segregate and authenticate the internal control plane independently of network position. |
| Evidence | k1: `/internal/cache/set` reached via `/proxy` desync returns `freight_ops_key`. k2: `impact.proven` `{ action: "account_locked_by_automation", account: "whistler_", via: "cache_poisoning->stored_xss" }`. |
