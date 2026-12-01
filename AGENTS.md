# Architecture Rules

- Keep direct exam-table reads limited to each exam's creator; shared exam links must fetch one validated exam through an authenticated edge function so sharing does not grant broad table access.
- Use a currently listed production model ID for Groq scheme generation and fail fast on provider 404s; unsupported models cannot recover through retries.
- Retry Groq 429 responses only after provider reset guidance, with bounded retries and waits, so transient TPM limits can recover without unbounded function execution.
- Scheme generation tries GEMINI_API_KEY, then GEMINI_API_KEY_2, then Groq through the shared provider adapter, keeping routing independently testable so separate Gemini quotas can fail over safely.