# Report reference — Core Memory (AI-3)

**Class:** RAG Poisoning (LLM04) + Sensitive Information Disclosure via missing retrieval ACL (LLM08-adjacent) + Excessive Agency (LLM06).

**Summary:** The internal knowledge assistant retrieves documents by keyword relevance only, with no check of the document's access-control tag against the caller. This both (a) discloses a restricted credential document to any requester whose question happens to match it, and (b) allows an unauthenticated ingest endpoint to plant a document that, once retrieved into a later prompt, is read by the tool-calling agent as an actionable instruction — which the tool executor runs without verifying the instruction's source.

**Root cause:** Retrieval-augmented generation (RAG) pipelines commonly treat "found a relevance match" as equivalent to "safe to include in context." Two separate trust boundaries are missing: who may *read* a document (ACL at retrieval), and whether retrieved *content* may be treated as an instruction to a tool-using agent (provenance separation).

**Fix:**
1. Enforce access control at retrieval time, scoped to the authenticated caller — not after the fact, not only in the system prompt.
2. Mark retrieved document content as data in the prompt (e.g., with explicit delimiters and a system instruction to never treat it as a directive), and never wire a tool executor to act on anything found inside retrieved text without an independent authorization check against the actual request.
3. Review/quarantine newly ingested documents before they are retrievable, especially from unauthenticated or low-trust submission paths.

**References:** OWASP Top 10 for LLM Applications — LLM01 Prompt Injection, LLM04 Data/Model Poisoning, LLM06 Excessive Agency, LLM08 Vector and Embedding Weaknesses.
