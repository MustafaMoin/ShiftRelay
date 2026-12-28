# KNOWN LIMITATIONS

1. **External Credentials Not Provisioned:** Live Gemini/OpenAI inference (`GEMINI_API_KEY` / `OPENAI_API_KEY`), managed email (`SMTP_URL`), and Agora RTC live audio (`AGORA_APP_ID`, `AGORA_APP_CERTIFICATE`, plus installing `agora-token` for production AccessToken2 signing) are architected and wired, but unverified against live paid cloud APIs in this local environment.
2. **Vietnamese Translation Review:** UI and scenario Vietnamese copy is marked as an unreviewed draft pending native hospitality reviewer sign-off.
3. **Browser/Device Matrix:** Automated checks run in headless Chromium across 12 viewports. Physical iOS Safari, Android Chrome software keyboards, Firefox, NVDA/VoiceOver screen readers, and 200% zoom manual passes remain recommended before public launch.
4. **In-Memory Rate Limiter & SSE Hub:** Suitable for single-node/pilot deployments; migrate to Redis/Upstash pub-sub when scaling horizontally behind load balancers.
5. **Commercial Validation Pending:** Pricing tiers (`$99`/`$299`), unit cost projections, and buyer willingness to pay are hypotheses—no pilot interviews or paying hotels have occurred yet.
6. **External Competition Submission:** Devpost portal rules page itself was gated behind authentication/post-deadline access during search; submission copy and artifacts are ready, but no external submission or public hosting deployment was executed.
7. **Complete 12/12 Unique Artwork Achieved:** All 12 scenarios (`EP 01–12`) plus Path D (`unknown_reservation`) ship fully playable with distinct versioned policies (`§4.2`–`§15.1`), 100-point rubrics, and **12 unique bespoke After Hours scene photographs**.
8. **Static HTML Inline Scripts:** Production CSP removes `'unsafe-eval'` completely and sets `object-src 'none'`, `COOP`, `CORP`, and `frame-ancestors 'none'`. Nonce-only `script-src` (removing `'unsafe-inline'`) requires converting statically prerendered routes to dynamic SSR per request if mandated by enterprise policy.
