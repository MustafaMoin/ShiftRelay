# SECURITY

## Implemented Controls
1. **Server-side RBAC & Tenant Isolation:** Every API route resolves `activeOrgId` strictly from the authenticated session (never client fields) and filters all queries by `org_id`. Cross-tenant tests verify Palm House (`§4.2`) vs. Saigon Harbor (`§2.1`).
2. **CSRF / Origin Protection:** Mutating endpoints invoke `verifyRequestOrigin(req)` checking `Origin` against `Host`/`APP_URL`.
3. **Security Headers (`next.config.ts`):** `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), geolocation=(), microphone=(self)`.
4. **Rate Limiting:** Sliding-window per-IP-hash buckets protect `/api/auth/*`, `/api/simulations/*/turn`, and `/api/pilot`.
5. **Upload Safety (`src/modules/policy/extractor.ts`):** 5 MB hard cap, strict extension + **magic-byte signature checks** (`%PDF-` for PDF, `PK\x03\x04` for DOCX, rejects `MZ` PE executables, `\x7fELF`, `#!/` shell scripts, and binary null bytes inside TXT/MD), PDF 25-page ceiling, encrypted/scanned PDF rejection, XML tag stripping without macro execution, and prompt-injection pattern warnings.
6. **AI Safety:** Strict Zod JSON schema validation, allow-listed `candidateIntent`, untrusted-input separation, zero direct DB/money/score mutation by models.
7. **CSV Formula Injection Defense (`src/lib/utils.ts`):** Cells beginning with `=`, `+`, `-`, `@`, tab, or CR are prefixed with `'`.
8. **Log Redaction:** `redactForLog()` strips `password`, `secret`, `token`, `apiKey`, `cookie`, and `mfa` keys.

## Residual Risks & Production Hardening Needed
- Replace in-memory rate limiter default with configured `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` across multi-instance deployments (REST adapter included in `src/modules/security/redis-store.ts`).
- Tighten CSP to nonce-based `script-src` removing `'unsafe-inline'`/`'unsafe-eval'` before enterprise launch.
- Conduct independent penetration test and enable TLS + managed PostgreSQL RLS session context variables in production.
- Add malware scanning (e.g., ClamAV) on uploaded PDFs/DOCX when accepting public tenant files.
