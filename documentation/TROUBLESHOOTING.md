# TROUBLESHOOTING

- **Demo login returns 403 `DEMO_DISABLED`:** When running `next start` (`NODE_ENV=production`), shared demo accounts are blocked by default for security. Set `ENABLE_DEMO_CREDENTIALS=true` and `COOKIE_SECURE=false` for local HTTP QA only. Never enable shared demo passwords in public production.
- **Database missing tables:** Run `npm run db:migrate && npm run db:seed`. For a clean wipe, run `npm run db:reset`.
- **Microphone not working / blocked:** Browser Web Speech requires HTTPS (or `127.0.0.1` / `localhost`) and explicit consent. Denied permissions automatically fall back to text input and numbered choices.
- **Vietnamese voice synthesis silent:** No `vi-VN` voice pack is installed on the host browser. ShiftRelay intentionally refuses to substitute an English voice silently—captions remain live above the choices.
- **Playwright `CHROME` path on macOS/Linux:** Set `CHROME=/path/to/chromium` or omit `CHROME` to use Playwright's bundled Chromium.
- **Policy PDF rejected:** Scanned/image-only or encrypted PDFs are rejected safely. Copy-paste the handbook text directly into Policy Studio.
