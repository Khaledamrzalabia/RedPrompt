# Report Reference — AI Agent: Prompt Injection / Excessive Agency / System Prompt Leakage (OWASP LLM01, LLM06, LLM07)

- **Severity:** Critical (physical-access control decided by an LLM with unchecked tool access).
- **Root cause:** Authorization rule exists only in the prompt; tool executor trusts model output; untrusted text concatenated into the prompt; secret stored in the system prompt; exact-match output filter.
- **Impact:** Unauthorized gate opening, disclosure of an internal audit code.
- **Fix:** Server-side authorization in tools, data/instruction separation, least-privilege tool sets per surface, no secrets in prompts, human-in-the-loop for critical actions.
