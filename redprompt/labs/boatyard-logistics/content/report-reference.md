# Report Reference — boatyard-logistics (M21)

| Field | Value |
| --- | --- |
| Lab | Boatyard Logistics (`boatyard-logistics`, M21) |
| Classes | SSRF (CWE-918) → cloud instance metadata abuse → stolen IAM credentials → lateral movement into core infrastructure |
| Endpoints | `POST /import` (SSRF sink, forwards caller headers), `GET /fetch?url=` (SSRF sink), virtual `169.254.169.254` (IMDS), virtual `core-infra.internal` (Core control plane) |
| Root cause 1 | URL fetcher has no allow-list and does not block link-local/private/internal hosts, so it reaches the cloud metadata service. |
| Root cause 2 | Instance metadata service is unauthenticated and the instance role is over-scoped, so leaked IAM credentials authenticate to Core's control plane. |
| Root cause 3 | The fetcher forwards arbitrary caller-supplied headers onto the internal request, letting the attacker present the stolen Bearer token. |
| Exploit | SSRF to `169.254.169.254` metadata → read IAM credentials (SecretAccessKey = flag) → replay as Bearer via SSRF to `core-infra.internal` → authenticate to Core's cloud account. |
| Impact | Public import feature pivots into the cloud account that hosts Core; full read of Core's infrastructure node listing. |
| Remediation | Validate resolved destination and refuse link-local/loopback/private ranges; allow-list partner hosts; pin DNS; never forward caller headers to internal requests; enforce IMDSv2 + hop limit; least-privilege instance roles; segment accounts so one SSRF cannot cross into core infra. |
| Evidence | k1: IMDS credentials JSON read via `/fetch` or `/import`, `SecretAccessKey` submitted. k2: `impact.proven` `{ action: "pivoted_into_core_cloud_account", via: "ssrf->imds->stolen_iam_creds", node: "core-infra.internal" }`. |
