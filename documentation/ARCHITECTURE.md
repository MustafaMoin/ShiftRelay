# ARCHITECTURE

ShiftRelay AI uses a modular, single-repository TypeScript full-stack architecture optimized for clarity, auditability, and multi-tenant SaaS scale without premature microservices.

```mermaid
flowchart TB
  Browser["Browser (EN/VI · After Hours UI · Web Speech)"]
  AppRouter["Next.js 15 App Router (SSR + Client)"]
  API["Validated Route Handlers (Zod + CSRF + Rate Limit)"]
  Auth["Auth / RBAC / TOTP MFA / Tenant Guard"]
  SimEngine["Deterministic Scenario State Machine"]
  Scoring["Evidence-Based Rubric Evaluator"]
  Replay["Immutable Attempt Fork Service"]
  AIAdapter["AI Adapter (Gemini / OpenAI / Scripted)"]
  PolicyExt["Safe Policy Extractor (TXT/MD/PDF/DOCX)"]
  Realtime["SSE Handoff Hub + Agora RTC Token Adapter"]
  DB["libSQL / SQLite (Local) · PostgreSQL 16 RLS (Prod)"]

  Browser --> AppRouter
  Browser --> API
  API --> Auth
  Auth --> SimEngine
  Auth --> Replay
  Auth --> PolicyExt
  Auth --> Realtime
  SimEngine --> AIAdapter
  SimEngine --> Scoring
  SimEngine --> DB
  Replay --> DB
  PolicyExt --> DB
  Realtime --> DB
```

## Architectural Boundaries
1. **Presentation Layer (`src/app/`, `src/components/`)**: Renders After Hours UI strictly from server-returned state snapshots. Zero business logic or hardcoded path scores in UI components.
2. **Domain Modules (`src/modules/`)**:
   - `simulation/` — Pure state machine, scenario graph definitions, graph validator, atomic turn commit.
   - `replay/` — Strict pre-decision fork algorithm ensuring zero future data leakage and immutable parent attempts.
   - `scoring/` — Pure evidence-based rubric evaluation (`15 + 25 + 25 + 20 + 15 = 100`).
   - `policy/` — Bounded document parser with untrusted-data prompt-injection scanning.
   - `auth/` — `scrypt` password hashing, AES-256-GCM encrypted TOTP secrets, hashed opaque cookie sessions, RBAC, audit logging.
   - `security/` — Sliding-window rate limiter, CSRF Origin/Host verifier, redacted structured logging.
3. **External Provider Adapters (`src/integrations/`)**:
   - `ai/adapter.ts` — Gemini, OpenAI-compatible, or Scripted interpreter validated against strict Zod output schema.
   - `agora/rtc.ts` — Server-side Agora RTC room grant adapter (clearly separated from AI inference; falls back cleanly to authenticated SSE text rooms without keys).
