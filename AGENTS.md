# Architecture Rules

- Scope exam-cache reads and writes to each exam's creator; shared exam links must fetch one validated exam through an authenticated edge function so sharing does not grant broad table access.
- All AI-backed edge endpoints authenticate signed-in users with a shared JWT-claims helper before provider calls, preventing anonymous use of metered services.
- Keep answer keys server-side until submission, then grade and persist from stored questions so clients cannot learn answers early or post scores.
- Build printable documents with DOM text nodes rather than interpolated HTML, keeping generated content inert in the browser.
- Use a currently listed production model ID for Groq scheme generation and fail fast on provider 404s; unsupported models cannot recover through retries.
- Retry Groq 429 responses only after provider reset guidance, with bounded retries and waits, so transient TPM limits can recover without unbounded function execution.
- Scheme generation tries GEMINI_API_KEY, then GEMINI_API_KEY_2, then Groq through the shared provider adapter, keeping routing independently testable so separate Gemini quotas can fail over safely.
- Use a shared saved-scheme identity matcher for owner- and scope-aware reuse, preventing duplicate term or weekly schemes across generation and library flows.
- Keep generated-resource license attribution in one shared constant so previews, saved resources, and exports remain consistent.