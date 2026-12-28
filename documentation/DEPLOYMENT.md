# DEPLOYMENT & ROLLBACK

## Containerized Production (Recommended)
1. Copy `.env.example` → `.env` and set strong random values for `SESSION_SECRET` and `MFA_ENCRYPTION_KEY` (≥32 chars).
2. Set `ENABLE_DEMO_CREDENTIALS=false`, `COOKIE_SECURE=true` (behind TLS reverse proxy), and configure `APP_URL=https://your-domain`.
3. Optionally configure `GEMINI_API_KEY` or `OPENAI_API_KEY` and `AGORA_APP_ID` / `AGORA_APP_CERTIFICATE`.
4. Run `docker compose up --build -d`.
5. Verify `GET /api/health` returns `{"ok":true,"status":"healthy","database":"connected"}`.

## Rollback Procedure
- Preserve previous container image tag (`shiftrelay-ai:prev`).
- Before schema migrations, back up `/app/database/shiftrelay.db` (or `pg_dump "$POSTGRES_URL"` for Postgres).
- To roll back: `docker tag shiftrelay-ai:prev shiftrelay-ai:latest && docker compose up -d`.
- Schema migrations are strictly additive (`0001_init.sql`); historical `attempts` retain pinned policy versions.

## Monitoring Checklist
- Scrape `/api/health` every 30s.
- Ship JSON stdout logs (secrets automatically redacted by `redactForLog()`).
- Track `usage_records.estimated_cost_usd` daily against `AI_MONTHLY_COST_CAP_USD`.
