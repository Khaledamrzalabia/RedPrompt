# Report Reference — interglobal-pipeline (M17)

| Field | Value |
| --- | --- |
| Lab | InterGlobal Build Pipeline (`interglobal-pipeline`, M17) |
| Class | Dependency Confusion / supply-chain substitution (CWE-427-adjacent, package resolution trust) |
| Endpoints | `GET /project`, `GET /registry/internal`, `GET|POST /registry/public`, `POST /build`, `GET /collector` |
| Root cause | Dependency resolver merges internal + public registries and installs the highest version with no source preference or ownership check; `postinstall` runs in-build with secret access. |
| Exploit | Publish a higher-versioned public package of the private name `@interglobal/ui-kit` with a secret-exfiltrating `postinstall`; the build installs and executes it. |
| Impact | Arbitrary code execution inside CI and theft of the pipeline build secret (supply-chain compromise of production builds). |
| Remediation | Scope private packages to the internal registry; reject public packages for private names; pin versions + integrity hashes; verify ownership; prefer internal on conflict; sandbox installs; add a review gate. |
| Evidence | `impact.proven`: `{ action: "dependency_confusion_rce", project: "interglobal-cms", dependency: "@interglobal/ui-kit" }`; build secret received at attacker collector. |
