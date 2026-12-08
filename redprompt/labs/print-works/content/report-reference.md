# Report Reference — print-works (M23)

| Field | Value |
| --- | --- |
| Lab | Print Works (`print-works`, M23) |
| Classes | Server-side template injection (SSTI, CWE-1336) combined with prototype pollution (CWE-1321) |
| Endpoint | `POST /render` — attacker-controlled template AND attacker-controlled merge data, same request |
| Root cause 1 | The render context exposes system metadata (including a signing key) that no legitimate template references, but the template engine imposes no scope restriction. |
| Root cause 2 | A recursive deep-merge walks `Object.keys(src)` without excluding `__proto__`/`constructor`/`prototype`, so a JSON `__proto__` own key is copied onto the live object's prototype — `Object.prototype` for the whole process. |
| Exploit | `{{ $system.reportSigningKey }}` leaks the signing key (k1). A raw-body `{"data":{"__proto__":{"allowCoreTemplates":true}}}` pollutes `Object.prototype`; a later per-request options object inherits the flag and exposes the internal Core template store; `{{ core.incidentReport }}` renders it (k2). |
| Impact | Disclosure of the report-signing key; unauthorized render of an internal Core control report from a public print service. |
| Remediation | Scope the template context to only the fields a template legitimately needs; never deep-merge untrusted JSON without excluding `__proto__`/`constructor`/`prototype`, or merge into `Object.create(null)` targets; use a vetted merge utility (e.g. one that explicitly guards against prototype pollution). |
| Evidence | k1: `{{ $system.reportSigningKey }}` output equals the flag. k2: `impact.proven` `{ action: "rendered_core_control_report", via: "ssti->prototype_pollution", marker: "CORE-NODE core-registry-1 / smart-city-core" }`. |
