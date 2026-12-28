# TEST RESULTS — SHIFTRELAY AI v1.0

**Environment:** Windows · Node `v24.15.0` · npm `11.12.1` · Python `3.12.3` · Chromium (Playwright) · Lighthouse `13.9.1` (desktop preset)  
**Build ID:** `shiftrelay-1.0.0`  
**Date:** 2026-12-28

## 1. Lint & Type Checking (`npm run lint`, `npm run typecheck`)
- Commands: `eslint src --max-warnings 0` · `tsc --noEmit`
- Result: **PASS** (exit code 0, **0 errors, 0 warnings**)

## 2. Automated Unit & Integration Tests (`npm test`)
- Command: `vitest run`
- Result: **PASS** — **4 test files passed, 42 / 42 tests passed**
  - `tests/unit/simulation-engine.test.ts` (21 tests): Flagship `50 / 100 / 85`, Path D unknown reservation (no fabrication), Overbooked Hotel (`§5.1`), Midnight Noise (`§6.3`), all 9 extended scenarios (`EP 04–12`), graph validator across all 12 graphs, 100-pt rubric sums, card-number safety trap, ambiguous free text.
  - `tests/unit/hardening-and-realtime.test.ts` (10 tests): sliding-window rate limiter, CSRF cross-origin blocking (`verifyRequestOrigin`), recursive log redaction, real-time handoff pub/sub + unsubscribe cleanup, Agora RTC unauthorized rejection + honest SSE fallback + **official `agora-token` AccessToken2 (`007...`) signing**, **Stripe sandbox fallback**, real JSZip DOCX XML extraction + **magic-byte spoof rejection** (PDF/DOCX/EXE/shell) + 5 MB size rejection, Vietnamese composed diacritics matching.
  - `tests/unit/security-and-policy.test.ts` (8 tests): `scrypt` hashing, AES-256-GCM MFA encryption, RFC 6238 TOTP, CSV formula escaping, policy extraction & prompt-injection detection, unsupported file rejection, AI adapter fallback contracts.
  - `tests/integration/db-and-replay.test.ts` (3 tests): clean temp DB migration + idempotent double seed (`12` scenarios, `13` policies), 2-org tenant isolation (Palm House `§4.2` vs Saigon Harbor `§2.1`), immutable `50 → 100 → 85` replay tree with mid-session Policy v99 publish pinning verification, `clientActionId` idempotency, stale revision 409 check.

## 3. Production Build (`npm run build`)
- Result: **PASS** — **53 route entries compiled cleanly** (`15` UI pages, `3` meta routes `/_not-found` `/icon.svg` `/sitemap.xml`, `35` API route handlers; `43/43` static generation workers completed, `First Load JS shared: 103 kB`).

## 4. Playwright E2E, Responsive, New-Feature Smoke & Offline QA
- `python tests/e2e/run_e2e.py`: **PASS** — **13 / 13 browser checks passed**, **0 console errors**, **0 5xx responses**
- `python tests/e2e/smoke_new_features.py`: **PASS** — **6 / 6 checks passed** (branded HTTP `404` page, `/verify-email`, `/reset-password`, `/login?invite=`, registration → `email_outbox` → non-admin `403` → `409 LAST_OWNER` → invite revoke → Stripe `sandbox_local`, platform admin outbox token verify + replay `400` rejection, `/admin` & `/trainer` real DB `skillBreakdown` SVG chart)
- Measured local timings (`127.0.0.1:3000`):
  - Landing page full load (`networkidle` + fonts): `1575.3 ms`
  - Simulation turn round-trip (click → DB write → render): `180.9 ms`
- Responsive sweep (`scrollWidth <= innerWidth`, zero broken images): `320×680`, `360×800`, `390×844`, `768×1024`, `820×900`, `1024×768`, `1366×768`, `1430×620`, `1440×900`, `1918×826`, `1920×1080`, `2560×1440` — **ALL PASS**
- All 12 playable scenarios (`EP 01–12`) verified in Chromium with **12 unique bespoke After Hours portraits**, zero overflow, zero broken images.
- Mobile header & register row visual polish verified at `360×800` and `320×680`: `v4-trainer-mobile.png` & `v4-admin-mobile.png` show zero header clipping (`r: 342 <= 360`, `HOME_320 r: 316 <= 320`), `/simulate` mobile `Handbook` button visible, and clean stacked mobile cards for `Evidence review register`, `Members`, and `All tenant organizations`.
- Two-context live supervisor handoff (`an@palmhouse.demo` ↔ `linh@palmhouse.demo`): **PASS**
- Cross-tenant API isolation (`owner@saigonharbor.demo` sees `§2.1` only): **PASS**
- Offline self-contained HTML backup (`demo/ShiftRelay-Offline-Demo.html`, `offline=True`): **PASS**

## 5. Accessibility (`axe-core` WCAG 2.0 / 2.1 / 2.2 AA), Keyboard & 200% Zoom (`tests/e2e/audit_a11y_and_zoom.py`)
- Initial scan caught `label-content-name-mismatch` (`ShiftRelay AI` link & `VI`/`EN` button), `aria-prohibited-attr` (`.sr-progress-track` lacking `role="progressbar"`), and `outline: none` on `.sr-composer input`.
- **All 4 issues fixed**, rebuilt, and re-audited:
  - **Total violations across all 10 pages:** **`0`** (Landing `0`, Simulation Active `0`, Pricing `0`, Login `0`, Register `0`, Verify Email `0`, Reset Password `0`, Dashboard `0`, Privacy `0`, Terms `0`)
  - **Keyboard Tab focus outlines:** **`8 / 8 solid`**
  - **200% Zoom reflow (`720px @ DPR 2`):** **`4 / 4 PASS`** (`scrollWidth: 720 === innerWidth: 720`)
- Raw report saved at `documentation/a11y-audit.json`.

## 6. Lighthouse Desktop Audit (`documentation/lighthouse-report.json`)
Target URL: `http://127.0.0.1:3000/` (`--preset=desktop`, headless Chrome on local Windows loopback):
- **Performance:** **`100`**
- **Accessibility:** **`100`**
- **Best Practices:** **`100`**
- **SEO:** **`100`**
- **FCP:** `0.3 s` · **LCP:** `0.3 s` · **CLS:** `0.004` · **TBT:** `0 ms` · **Speed Index:** `0.3 s`

*(Note: measured locally on desktop preset over loopback; real mobile 4G production hosting will vary.)*

## 7. Security Headers Verified Live (`curl.exe -sI http://127.0.0.1:3000/`)
- `Content-Security-Policy`: `script-src 'self' 'unsafe-inline'` (zero `'unsafe-eval'`), `object-src 'none'`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`
- `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), geolocation=(), microphone=(self)`, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin`, `X-Permitted-Cross-Domain-Policies: none`

## 8. Live-Cursor Demo Video (`scripts/record_live_demo.py`)
- Output: `demo/ShiftRelay-Demo.mp4` (`1,863,792 bytes`, `90 live frames`, `75.708 s`, `1280×720` H.264 `yuv420p`) + synchronized captions `demo/ShiftRelay-Demo.srt`.

## 9. Live Vercel Production Verification (`https://shiftrelay-silk.vercel.app`)
- **Deployment:** `dpl_6wtWgsPEFnaJ6yo9EqWjno9vmUGe` · Region: `sin1` · Status: **`READY`**
- **HTTP & Headers:** `200` on `/`, `/api/health` (`databaseMode: sqlite_ephemeral_tmp`, `demoCredentialsEnabled: false`), `/api/capabilities`, `/api/scenarios` (`12` auto-seeded), `/pricing`, `/dashboard`, `/login`, `/robots.txt`, `/sitemap.xml`; `404` on invalid route. `HSTS: True`, zero `'unsafe-eval'`, `XFO: DENY`, `XCTO: nosniff`, `COOP: same-origin`.
- **Live Playwright Suite (`9/9 PASS`, `0` console errors, `0` 5xx, `0` runtime error logs):** landing hero (`4` images, zero overflow), Booking Desk name-only empty + partner `PH-214` Room `608`, mid-session EN/VI switch, Path A `50/100`, Replay + reload survival + `[50, 100]` comparison, Fork Take 3 `85/100`, mobile `390×844` `/dashboard` (`12` portraits, zero overflow), production demo login locked (`403`), `/pricing`.
- **Live Screenshots Inspected:** `screenshots/live-vercel-home.png`, `screenshots/live-vercel-compare-50-100.png`.

## 10. Remaining External / Human-Dependent Items
- **Live Gemini / OpenAI API smoke test:** `BLOCKED` (no API keys supplied).
- **Live Agora RTC multi-peer audio:** `BLOCKED` (no Agora credentials supplied; authenticated SSE room verified).
- **Outbound SMTP email / public HTTPS cloud hosting / GitHub push / Devpost portal submit:** `BLOCKED` (requires user accounts/authorization).
- **Physical mobile devices / Safari / Firefox / NVDA screen reader / native Vietnamese proofreading / real hotel pilot interviews:** `IMPLEMENTED BUT UNVERIFIED`.
