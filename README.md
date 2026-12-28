# ShiftRelay AI — v1.0

**Policy-grounded hospitality workforce training, immutable decision replay, and live supervisor handoff.**

- **Live Demo:** https://shiftrelay-silk.vercel.app *(Vercel `sin1`, HTTPS, zero-login guest rehearsal; note ephemeral `/tmp` SQLite resets on cold starts — connect Turso `libsql://` for permanent multi-day persistence)*
- **GitHub:** https://github.com/MustafaMoin/ShiftRelay (`main`, CI green)

> **Notice:** All names, hotel properties (Palm House Hotel, Saigon Harbor Suites), guest profiles (Maya Chen, Minh Trần, Claire Moreau, and EP 04–12 guests), booking codes (`PH-214`, `PH-319`, `PH-407`, `PH-512`–`PH-1203`, `BG-44`), and policy texts (`§4.2`–`§15.1`, `§2.1`) are fictional training fixtures. Zero real reservations, payments, or external hotel mutations execute.

## Quick Start (Zero Paid Keys Required)

```powershell
# Windows PowerShell
cd ShiftRelay-AI
.\scripts\start.ps1
```

```bash
# macOS / Linux
cd ShiftRelay-AI
chmod +x scripts/start.sh && ./scripts/start.sh
```

Or manually:

```bash
cp .env.example .env.local
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Open **http://127.0.0.1:3000** — click **Begin shift** to enter *The Missing Booking* immediately with zero account creation.

### Offline Portable Backup

Open `demo/ShiftRelay-Offline-Demo.html` directly in any browser with zero server or internet connection. All fonts and lobby artwork are embedded inline.

## Synthetic Local Demo Accounts (`ENABLE_DEMO_CREDENTIALS=true` only)

| Role | Email | Password | Organization |
|---|---|---|---|
| Trainee | `an@palmhouse.demo` | `ShiftRelay!Demo2026` | Palm House Hotel |
| Supervisor / Trainer | `linh@palmhouse.demo` | `ShiftRelay!Demo2026` | Palm House Hotel |
| Organization Owner | `owner@palmhouse.demo` | `ShiftRelay!Demo2026` | Palm House Hotel |
| Owner (Tenant 2) | `owner@saigonharbor.demo` | `ShiftRelay!Demo2026` | Saigon Harbor Suites (`§2.1`) |
| Platform Admin | `admin@shiftrelay.demo` | `ShiftRelay!Demo2026` | Platform Ops |

> Shared demo accounts are automatically blocked when `ENABLE_DEMO_CREDENTIALS=false` in production.

## Verification & Quality Gates

```bash
npm run lint           # ESLint 9 flat config (0 errors, 0 warnings)
npm run typecheck      # Strict TypeScript check
npm run db:migrate     # Clean relational migration
npm run db:seed        # Idempotent synthetic seed
npm test               # Vitest unit & integration suites (42 tests across 4 files & 12 scenarios)
npm run build          # Production Next.js build (53 routes: 15 UI + 3 meta + 35 API)
npm run test:e2e       # Playwright 12-viewport E2E + screenshot capture
```

## Key Directories

- `src/app/` — Next.js App Router pages and API route handlers
- `src/components/` — After Hours design system UI components (`Brand`, `PolicyDialog`, `BookingDeskDialog`, `VoiceControls`, `HandoffDialog`, `EvidenceComparison`, `SimulationClient`)
- `src/modules/` — Deterministic scenario engine, replay service, evidence scoring, auth/MFA, policy document extractor, security/rate-limiting, i18n
- `src/integrations/` — Gemini/OpenAI-compatible/Scripted AI adapter, official `agora-token` AccessToken2 RTC adapter, Resend email adapter, Stripe Checkout sandbox adapter
- `database/` — SQLite/libSQL migration, PostgreSQL RLS migration, idempotent seed data
- `design-system/` — CSS tokens (`tokens.css`) matching After Hours palette & typography
- `tests/` — Unit, integration, and Python Playwright E2E suites
- `demo/` — Self-contained offline HTML backup & recorded demo video
- `presentation/` — Editable 8-slide PPTX & PDF pitch deck
- `business/` — Unit economics sensitivity model, pilot proposal, buyer interview guide
- `documentation/` — Complete engineering, security, privacy, API, and QA docs
- `submission/` — Competition submission copy, demo script, storyboard, captions, Q&A
- `reference/` — Immutable original `ShiftRelay-Cinema` prototype preserved verbatim
