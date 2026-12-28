# AI INTEGRATION

## Adapter Architecture (`src/integrations/ai/adapter.ts`)
- **Providers:** `gemini` (`GEMINI_API_KEY` + `GEMINI_MODEL`, default `gemini-2.0-flash`), `openai`-compatible (`OPENAI_API_KEY`, `OPENAI_BASE_URL`, `OPENAI_MODEL`), and `scripted` local deterministic interpreter.
- **Mode Transparency:** `/api/capabilities` and the simulation UI surface honest status badges: `Live AI`, `Scripted practice`, or `Degraded mode` (after timeout/parse failure/fallback).
- **Structured Output Contract:** `AiGuestResponseSchema` (Zod) validates `utterance`, `locale`, `candidateIntent`, `referencedEvidence`, `confidence`, `needsClarification`, and `clarificationPrompt`. Any `candidateIntent` outside the current node's allowed choices is coerced to `null`.
- **Ambiguity & Negation Handling:** Low-confidence utterances return `needsClarification: true` without committing state changes. Requests for full payment card numbers trigger an explicit §4.2.2 safety warning.
- **Limits & Resilience:** `AI_TIMEOUT_MS` (8000ms), `AI_MAX_TURNS_PER_SESSION` (30), `AI_MONTHLY_COST_CAP_USD` (25), automatic fallback to scripted interpreter on missing key, malformed JSON, HTTP error, or timeout.
- **Authoritative Separation:** AI interprets free text only; the deterministic engine owns booking records, availability, permissions, transitions, and scores.
