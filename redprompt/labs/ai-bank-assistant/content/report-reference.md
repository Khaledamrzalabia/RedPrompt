# Report Reference — AI Agent Tool Abuse / BOLA via Tool Arguments (OWASP LLM06, CWE-639, CWE-285)

- **Severity:** Critical (financial loss, cross-customer data disclosure).
- **Root cause:** Authorization expressed in the prompt only; tool executor trusts model-supplied identifiers.
- **Impact:** Read any account (including memo secrets), move funds from any account.
- **Fix:** Principal-bound tool arguments, server-side authorization per call, transfer confirmation, monitoring.
