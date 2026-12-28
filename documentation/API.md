# API CONTRACT

All endpoints return JSON with `{ ok: true, ... }` or `{ ok: false, error: { code, message }, requestId }`. Mutating endpoints enforce `verifyRequestOrigin` (CSRF defense), Zod validation, and server-side RBAC.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `GET` | `/api/health` | Public | Liveness & DB readiness (no secrets) |
| `GET` | `/api/capabilities` | Public | Honest AI mode (`live_ai` vs `scripted`), Agora RTC status, build ID |
| `POST` | `/api/auth/register` | Public | Creates user + isolated org + pilot sandbox subscription + email verify token (`sendEmail()` via Resend or local outbox) |
| `POST` | `/api/auth/verify-email` | Public | Consumes one-time email verification token and marks `email_verified_at` |
| `POST` | `/api/auth/login` | Public | Verifies scrypt hash + optional TOTP MFA; sets HttpOnly `sr_session` cookie |
| `POST` | `/api/auth/logout` | Session | Revokes server session & clears cookie |
| `GET/PATCH/DELETE` | `/api/auth/me` | Session | Inspect profile, edit alias/locale, or anonymize & delete account |
| `POST` | `/api/auth/password-reset` | Public | Request / confirm expiring password reset token (revokes old sessions) |
| `POST` | `/api/auth/mfa` | Session | TOTP setup, enable, or disable (AES-256-GCM secret storage) |
| `POST` | `/api/auth/switch-org` | Session | Switch active tenant (validates active membership) |
| `GET` | `/api/auth/export` | Session | Personal data export JSON download |
| `GET/POST` | `/api/simulations` | Optional* | List saved sessions / Start simulation (guest demo gets scoped `sr_demo_*` cookie) |
| `GET/PATCH` | `/api/simulations/[id]` | Scoped | Reload snapshot or update active locale/status |
| `POST` | `/api/simulations/[id]/turn` | Scoped | Submit choice or free text with `clientActionId` idempotency + `expectedRevision` check |
| `POST` | `/api/simulations/[id]/lookup` | Scoped | Stateful simulated booking lookup (`local_pms` vs `partner_ota`) |
| `POST` | `/api/simulations/[id]/fork` | Scoped | Fork attempt strictly before `decisionIndex` |
| `GET/POST` | `/api/handoffs` | Scoped | List org/own handoffs / Create structured supervisor escalation |
| `GET/POST` | `/api/handoffs/[id]` | Scoped | Fetch room + optional Agora RTC grant / accept, decline, message, return control |
| `GET` | `/api/realtime/handoffs/[id]` | Scoped | Authenticated SSE real-time event stream |
| `GET/POST` | `/api/scenarios` | Public read / Trainer write | List org scenarios + templates / Author & validate scenario |
| `GET/POST` | `/api/scenarios/[id]` | Trainer/Owner | Validate, publish, archive, or duplicate scenario |
| `GET/POST` | `/api/policies` | Scoped / Trainer | List policies & versions / Upload TXT, MD, PDF, DOCX or pasted text draft |
| `POST` | `/api/policies/[id]/publish` | Trainer/Owner | Approve draft immutably (preserves pinned versions) |
| `GET/POST` | `/api/assignments` | Auth / Trainer | View or create scenario assignments with notifications |
| `POST` | `/api/evaluations/[attemptId]` | Trainer/Owner | Approve, add coaching note, or perform reasoned audited score override |
| `GET` | `/api/analytics` | Trainer/Owner | Persisted DB metrics + formula-safe CSV export (`?format=csv`) |
| `GET/PATCH/POST` | `/api/org` | Auth / Owner | Org settings, retention, sandbox/Stripe Checkout plan change (`startCheckout`), staff invitations (`sendEmail()`) |
| `PATCH` | `/api/org/members/[id]` | Owner | Update member role/department or revoke access (blocks `LAST_OWNER`, invalidates active sessions on revoke) |
| `DELETE` | `/api/org/invitations/[id]` | Owner | Revoke pending organization invitation |
| `POST` | `/api/org/invite/accept` | Session | Accept valid unexpired invite token |
| `GET` | `/api/admin/outbox` | Platform Admin | View locally queued verification, reset, and invite emails when `RESEND_API_KEY` is unset |
| `POST` | `/api/pilot` | Public | Consent-gated pilot request stored locally |
| `GET/PATCH` | `/api/notifications` | Session | Read or mark notifications read |
| `POST` | `/api/consent` | Optional | Persist microphone, recording, or AI consent record |
| `GET` | `/api/admin/overview` | Platform Admin | Cross-org summary, pilot requests, usage, recent audit logs |
