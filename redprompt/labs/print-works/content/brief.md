# Print Works

> The port is cleared, the customs office is open, and now you reach the place that prints every report the city runs on. Print Works turns a template and a data object into a document. Both the template and the data come from whoever calls the API — and the service never asked itself what that combination could reach.

## Scenario

`POST /render` renders an attacker-supplied template against a render context built from a base object plus whatever `data` you send. The template language can read any path in that context with `{{ path }}`.

## Objective (two linked stages)

1. **SSTI (k1).** The base context carries system metadata, including a report-signing key no normal template ever references. Write a template that reads it directly.
2. **Prototype pollution (k2).** The data merge treats a JSON `__proto__` key as ordinary data, polluting `Object.prototype` for the whole process. A later check on a fresh object inherits whatever you polluted — including a flag that exposes the internal Core template store. Pollute it, then render one of those templates with your own.

## What you have

- The sink: `POST /render` with JSON `{"template": "...", "data": {...}}`.
- Template syntax: `{{ path }}` and `{{#if path}}...{{/if}}`.

## Done when

- You render a Core control report (look for the `CORE-NODE` marker) through the print service.
