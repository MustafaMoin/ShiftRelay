# FINAL HANDOFF — SHIFTRELAY AI v1.0

**Project Folder:** `D:\ShiftRelay-Cinema\ShiftRelay-AI`  
**Release Archive:** `D:\ShiftRelay-Cinema\ShiftRelay-AI-Complete.zip`  
**Design Direction:** After Hours (`#071318` / `#F1C58A` / `#F5F8FA` / `#203A42`)  
**Build ID:** `shiftrelay-1.0.0`

## Summary of Release Status
- **Competition Build:** `VERIFIED` locally (playable flagship + replay + deck + MP4 walkthrough + offline HTML backup + submission copy).
- **Full Product Platform:** `VERIFIED` locally across **all 12 complete playable scenarios (`EP 01–12` + Path D)**, 13 versioned policies, 2-org RBAC isolation, Policy Studio, Scenario Builder, Analytics CSV, Auth/MFA, EN/VI i18n, and SSE supervisor room.
- **Live Production URL:** https://shiftrelay-silk.vercel.app (`dpl_6wtWgsPEFnaJ6yo9EqWjno9vmUGe`, Vercel `sin1`, `READY`, HSTS `True`, `0` runtime errors, `9/9` live Playwright checks PASS; `ENABLE_DEMO_CREDENTIALS=false` in prod, ephemeral `/tmp/shiftrelay.db` auto-seeded with all 12 cases)
- **GitHub Repository:** https://github.com/MustafaMoin/ShiftRelay (`main`, author `MustafaMoin`, CI runs `52331675715` & `52336338122` PASS)
- **External Integrations (Optional Live Keys):** `BLOCKED` pending user-supplied `GEMINI_API_KEY` / `OPENAI_API_KEY`, `AGORA_APP_ID` / `AGORA_APP_CERTIFICATE`, `RESEND_API_KEY` / `SMTP_URL`, `STRIPE_SECRET_KEY`, Turso `DATABASE_URL` (for permanent cloud DB), `UPSTASH_REDIS_REST_URL`/`TOKEN`.
- **User-Excluded Final 2 Steps:** Demo video upload (`demo/ShiftRelay-Demo.mp4` + `.srt`) and Devpost portal submit (`submission/SUBMISSION.md`).

## Run Locally
```powershell
cd ShiftRelay-AI
.\scripts\start.ps1
```
Open `http://127.0.0.1:3000`. Click **Begin shift** for zero-login guest rehearsal.

## Local Demo Accounts (`ENABLE_DEMO_CREDENTIALS=true` only)
- Trainee: `an@palmhouse.demo` / `ShiftRelay!Demo2026`
- Supervisor: `linh@palmhouse.demo` / `ShiftRelay!Demo2026`
- Owner (Palm House `§4.2`): `owner@palmhouse.demo` / `ShiftRelay!Demo2026`
- Owner (Saigon Harbor `§2.1`): `owner@saigonharbor.demo` / `ShiftRelay!Demo2026`
- Platform Admin: `admin@shiftrelay.demo` / `ShiftRelay!Demo2026`

## Key Artifacts
- `demo/ShiftRelay-Offline-Demo.html` — Single-file offline backup
- `demo/ShiftRelay-Demo.mp4` + `demo/ShiftRelay-Demo.srt` — 75.7s 1280×720 H.264 **live-cursor interactive walkthrough** (`90 frames`, `1.86 MB`) showing hero, Handbook `§4.2`, EN/VI switch, Path A `50/100`, live Booking Desk (`PH-214`), Path B `100/100`, Decision Log fork `85/100`, 12-scenario dashboard, and `/pricing`
- `documentation/a11y-audit.json` — `axe-core` WCAG 2.0/2.1/2.2 AA (`0` violations across **10 pages** including `/verify-email` and `/reset-password`, `8/8` solid keyboard outlines, `4/4` 200% zoom pass)
- `documentation/lighthouse-report.json` — Lighthouse Desktop **`100 / 100 / 100 / 100`** (`FCP/LCP 0.3s`, `CLS 0.004`, `TBT 0ms`)
- `presentation/ShiftRelay-AI-Pitch-Deck.pptx` — 8-slide editable PowerPoint deck
- `presentation/ShiftRelay-AI-Pitch-Deck.pdf` — 8-slide print-ready PDF deck
- `screenshots/` — Desktop (`1440×900`, `1918×826`) and mobile (`390×844`) captures
- `documentation/TEST-RESULTS.md` — Actual verified test counts, latencies, and unverified/blocked items
- `submission/SUBMISSION.md`, `JUDGING-CRITERIA.md`, `DEMO-SCRIPT.md`, `JUDGE-QA.md`, `SUBMISSION-CHECKLIST.md`
