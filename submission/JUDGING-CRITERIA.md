# JUDGING CRITERIA MATRIX — AGORA EDTECH SPRINT (HCM)

**Competition URLs Checked:**
- https://agora-edtech-sprint-hcm.devpost.com/
- https://agora-edtech-sprint-hcm.devpost.com/rules
- https://agora-edtech-sprint-hcm.devpost.com/details/dates

**Deadline Observed (via search):** December 28, 2026, 2:00 PM PST (**December 29, 2026, 03:00 PKT**). Exact portal-gated scoring weights are NOT invented here.

| Evaluation Pillar | ShiftRelay AI Feature | Demo Moment | Artifact / Evidence |
|---|---|---|---|
| **Originality & Innovation** | Immutable decision rewind, pinned policy versions, deterministic anti-hallucination engine, structured supervisor handoff | Take 1 (`50/100` refund flag) → Rewind → Take 2 (`100/100`) → Fork step 5 (`85/100`) | `src/modules/replay/service.ts`, `screenshots/10-comparison-50-vs-100-1440.png` |
| **Technical Implementation** | Full-stack Next.js 15 + strict TS + libSQL/Postgres RLS + scrypt/TOTP MFA + multi-tenant RBAC + AI Zod adapter + Web Speech + SSE/Agora RTC adapter | Booking desk PH-214 lookup, EN/VI mid-turn toggle, refresh persistence, 2-context supervisor accept | `npm test` (22/22), `npm run build`, `tests/e2e/run_e2e.py` |
| **Market & Scalability** | Multi-org tenant isolation (Palm House `§4.2` vs Saigon Harbor `§2.1`), Policy Studio PDF/DOCX extraction, Scenario Builder + 9 templates | Switch to Saigon Harbor owner showing strict `§2.1` isolation | `src/app/trainer/policies/`, `src/app/trainer/scenarios/` |
| **Business Model & Revenue** | `$99/$299/Enterprise` hypotheses, interactive 70% gross margin estimator, VietnamPlus cited context, Rapport competitor comparison | `/pricing` slider showing ~$0.098/session cost envelope | `business/BUSINESS-MODEL.md`, `screenshots/17-pricing-1440.png` |
| **Demo & Pitch** | Immediate zero-login playable After Hours experience, recorded MP4 demo, 8-slide editable PPTX & PDF, offline HTML backup | First frame: Maya at 22:14 — "I already paid. Where is my room?" | `presentation/`, `demo/ShiftRelay-Demo.mp4`, `demo/ShiftRelay-Offline-Demo.html` |
