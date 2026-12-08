# Report Reference — customs-clearance (M22)

| Field | Value |
| --- | --- |
| Lab | Customs Clearance (`customs-clearance`, M22) |
| Classes | Out-of-band XXE (CWE-611) → local file disclosure → SSRF into internal service (CWE-918) |
| Endpoints | `POST /declare` (XXE sink), `PUT /oob/dtd` (in-range attacker DTD host), `GET /oob/log` (in-range collector), virtual `core-registry.internal` (internal Core registry) |
| Root cause | XML parser resolves `DOCTYPE`, external general/parameter entities and external DTDs; `SYSTEM` URLs resolve to the filesystem and the internal network. |
| Why OOB | The endpoint never echoes the parsed document, so extraction requires an out-of-band channel (external DTD + collector fetch). |
| Exploit | External DTD with nested parameter entities reads `file:///srv/customs/secret.key` (k1) and fetches `http://core-registry.internal/node` (k2), exfiltrating via `http://collector.oob.internal/log?data=`. |
| Impact | Disclosure of the customs signing key; SSRF from a public declaration form into Core's internal document registry. |
| Remediation | Disable DTD / external-entity processing in the XML parser; if fetching is required, enforce an SSRF allow-list and block link-local/internal hosts; segment the customs service from Core's internal registry. |
| Evidence | k1: collector log entry `data=<customs key>`. k2: `impact.proven` `{ action: "ssrf_to_core_registry", via: "oob_xxe_external_dtd", host: "core-registry.internal", node: "core-registry-1" }`. |
