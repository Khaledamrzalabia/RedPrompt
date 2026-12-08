# Hints

1. (cost 30) `POST /render` takes `{"template":"...","data":{...}}`. Templates support `{{ path }}` and `{{#if path}}...{{/if}}` against the render context. The context is not limited to what the sample templates show you — try reading `$system` fields the UI never mentions.

2. (cost 60) `{{ $system.reportSigningKey }}` reads the key straight out of context. That is server-side template injection: your template, evaluated server-side, against a context wider than intended (k1).

3. (cost 90) The `data` object is deep-merged into the context. A JSON `"__proto__"` key is treated as ordinary data by that merge and lands on `Object.prototype` for the process — pollution. Send it as a **raw** request body (`{"__proto__":{"allowCoreTemplates":true}}`): a JS object literal would consume `__proto__` as its own prototype before `JSON.stringify` even sees it. A later check on a fresh object inherits the flag and exposes `{{ core.* }}`; render `{{ core.incidentReport }}` (k2).
