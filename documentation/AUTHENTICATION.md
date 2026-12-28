# AUTHENTICATION & ACCESS CONTROL

- **Password Hashing:** Node `crypto.scryptSync` (`N=16384, r=8, p=1`, 16-byte random salt, 64-byte key) verified via `crypto.timingSafeEqual`.
- **Sessions:** Cryptographically random 32-byte opaque tokens (`base64url`), stored **HMAC-SHA256 hashed** in `auth_sessions`. `HttpOnly`, `SameSite=Lax`, `Secure` (production). Explicit server-side revocation on logout, password reset, and account deletion.
- **MFA (TOTP):** RFC 6238 6-digit TOTP with AES-256-GCM encrypted secrets stored in `users.mfa_secret_enc`. Users can enroll and disable from `/settings`.
- **Demo Credentials Guard:** Shared demo accounts (`*.demo`) carry `is_demo=1` and return `403 DEMO_DISABLED` when `ENABLE_DEMO_CREDENTIALS=false` (the default in production unless explicitly overridden for local QA).
- **Roles:**
  - `guest/demo` — isolated sample session via scoped `sr_demo_<sessionId>` HttpOnly cookie
  - `trainee` — assigned training, own sessions, personal export/deletion
  - `trainer` — assigned cohorts, scenario authoring, Policy Studio, live handoffs, analytics CSV, reasoned audited overrides
  - `owner` — full organization settings, invitations, retention, sandbox plan switching
  - `platform_admin` — cross-org operational overview & audit logs
- **Invitations & Password Reset:** Random tokens hashed with HMAC-SHA256, checked for expiration and single-use. Local dev queues links in `email_outbox`.
