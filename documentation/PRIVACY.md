# PRIVACY & CONSENT

- **Separate Consents:** Microphone access, optional transcript storage for coaching, external AI processing, and pilot inquiry contact are tracked independently in `consent_records`.
- **Zero Raw Audio Persistence:** Raw microphone audio streams stay strictly inside browser memory for Web Speech / `AnalyserNode` metering and are stopped on leave. Nothing is uploaded or stored on disk by default.
- **Data Minimization:** External AI providers receive only minimal fictional scenario context and the current trainee utterance—never full property handbooks wholesale.
- **Retention, Export & Deletion:** Owners configure `data_retention_days` (default 90 days) in `/admin`. Authenticated users can download all personal records via `GET /api/auth/export` and permanently anonymize their account via `DELETE /api/auth/me` (revoking all sessions).
- **Formative Use Only:** ShiftRelay never scores facial appearance, accent, voice timbre, or protected characteristics, and prohibits automated employment decisions.
