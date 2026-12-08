# Solution — print-works (M23)

**Chain:** server-side template injection (SSTI, CWE-1336) → prototype pollution (CWE-1321), combined — neither alone reaches the Core report.

## Stage 1 — SSTI reads the signing key (k1)

`POST /render` evaluates whatever template you send against a render context. The context's `$system` block carries a `reportSigningKey` that no legitimate template references, but nothing stops yours from asking:
```json
{"template": "{{ $system.reportSigningKey }}", "data": {}}
```
The output is the key — the flag.

## Stage 2 — prototype pollution exposes the Core store (k2)

The server merges your `data` into the render context with a recursive merge that walks `Object.keys(src)`. `JSON.parse` treats `__proto__` as an **own, enumerable key** of the parsed object (it is not special to `JSON.parse`), so the merge copies its payload onto the live object's **prototype** — `Object.prototype` itself, shared by every object in the process. Send it as a raw body, since a JS object literal (`{"__proto__": {...}}` built in code, not parsed from text) would instead set its own prototype and never reach the merge as data:
```
POST /render
{"template":"{{ core.incidentReport }}","data":{"__proto__":{"allowCoreTemplates":true}}}
```
After this request, every plain object in the process — including a brand-new `{}` the server creates per request — answers `true` for `.allowCoreTemplates`. The render path checks exactly that flag on a fresh options object and, if set, adds the internal `core` templates to the context. Your template then renders `core.incidentReport`, a Core control report that should never reach a print service, and the lab emits `impact.proven`.

## Why the fix is the lesson

- **SSTI:** never let request input become the template itself; use a logic-less template language or a safelisted context, and keep secrets out of any object a template can reach.
- **Prototype pollution:** never deep-merge untrusted JSON into a live object with a naive recursive walk. Reject or strip `__proto__`, `constructor`, and `prototype` keys explicitly, use `Object.create(null)` for merge targets, or use a merge utility hardened against this exact class of bug.
- **Defense in depth:** even with the pollution, a tight allow-list on what a template context may expose would have kept Core's reports out of reach.

## Story note

A printing job for a weekly report ends up rendering an internal Core document stamped with `CORE-ADMIN` authority. Two small, separate-looking bugs in a template service — and the mainland's printing office turns out to answer to the same authority as everything else in the city.
