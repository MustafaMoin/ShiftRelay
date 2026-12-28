# DEVPOST SUBMISSION COPY — SHIFTRELAY AI v1.0

## Tagline
Rewind the shift. Master the policy. Hospitality training with immutable decision replay and live supervisor handoff.

## Short Description
ShiftRelay AI lets hotel front-desk staff practice high-stakes guest complaints, rewind a single critical decision under versioned property policies, compare exact outcomes side-by-side, and escalate seamlessly to a supervisor.

## Problem
In Ho Chi Minh City, a Hoteljob.vn survey cited by VietnamPlus found 71.8% of surveyed tourism businesses experienced recruitment difficulty—putting intense pressure on frontline onboarding. When a tired guest arrives at 22:14 with a paid receipt missing from the local PMS, untrained staff risk promising unauthorized refunds or leaking guest privacy. Manual shadowing doesn't scale, and generic AI role-play chatbots hallucinate reservations, approvals, and policies.

## What We Built
- **After Hours Simulation Stage:** Zero-login flagship case (*The Missing Booking*, Maya Chen, `PH-214`, Room `608`, Policy `§4.2`) plus **11 additional complete playable branching scenarios (`EP 02–12`)** covering overbooking (`§5.1`), midnight noise (`§6.3`), delayed check-in (`§7.1`), incorrect billing (`§8.2`), lost luggage (`§9.1`), cleanliness (`§10.1`), language barrier (`§11.1`), late checkout (`§12.1`), VIP complaint (`§13.1`), wrong room type (`§14.1`), and accessibility (`§15.1`).
- **Deterministic Anti-Hallucination Engine:** Server-side state machine owns booking lookups, availability, refund authority, transitions, and evidence-based scoring (`15+25+25+20+15=100`). AI never invents records or executes money.
- **Immutable Decision Replay:** Rewind strictly before any decision, restore the exact prior state with zero future leakage, preserve original takes, and pin historical policy versions (`50/100` vs `100/100` vs `85/100`).
- **Real-Time Supervisor Handoff & Policy Studio:** Authenticated SSE escalation room (plus optional Agora RTC token adapter), safe TXT/MD/PDF/DOCX policy extraction with prompt-injection flagging, human approval versioning, and no-code Scenario Builder with graph validation.
- **EN / VI Bilingual & Privacy-First Voice:** Instant mid-session switching, Be Vietnam Pro + Fraunces typography, Web Speech PTT with real `AnalyserNode` metering, separate consents, and zero raw audio persistence by default.

## Built With
Next.js 15, React 19, TypeScript, libSQL/SQLite, PostgreSQL 16 (RLS migration), Zod, Web Speech API, Server-Sent Events, Agora RTC token adapter, Gemini / OpenAI-compatible AI adapter, Playwright, Vitest, Docker, PptxGenJS.

## Honest Disclosure
- All hotel records (`PH-214`, Palm House Hotel, Saigon Harbor Suites, `§4.2`) are fictional training fixtures. Zero real financial transactions occur.
- No live external Gemini/OpenAI or Agora RTC credentials were provisioned in this local environment; the platform transparently reports **Scripted practice** and uses authenticated SSE text rooms by default.
- Pricing (`$99/$299/mo`) and unit economics (~`$0.098/session` est.) are hypotheses awaiting pilot validation. No real customers or revenue are claimed.
- **Live Production Demo:** https://shiftrelay-silk.vercel.app *(Vercel `sin1`, zero-login guest simulation across all 12 cases; shared demo logins disabled in prod)*
- **GitHub Repository:** https://github.com/MustafaMoin/ShiftRelay (`main`, CI green)
- **External submission status:** NOT SUBMITTED automatically (demo video upload and Devpost submission left for user per request).
