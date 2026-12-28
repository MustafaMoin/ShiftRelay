# VOICE & REAL-TIME COMMUNICATION

## Browser Voice (`src/components/simulation/VoiceControls.tsx`)
- **Input:** Push-to-talk via Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) with editable transcript confirmation before sending.
- **Real Level Indicator:** Live microphone volume bar driven by `AudioContext` + `AnalyserNode.getByteTimeDomainData()` on actual `getUserMedia` tracks (zero fake animations). Media tracks are stopped cleanly on stop or unmount.
- **Output:** `window.speechSynthesis` checks installed browser voice packs for the active locale (`en-US` / `vi-VN`) and **never silently substitutes the wrong language**.
- **Fallback:** Permission denial, missing Speech API, or missing Vietnamese voice pack shows a clear textual notice while keyboard/text controls stay 100% usable.

## Supervisor Real-Time Room
- **Default (Zero External Keys):** Authenticated Server-Sent Events stream at `GET /api/realtime/handoffs/[id]` backed by `src/modules/handoff/realtime.ts` EventEmitter hub, supporting live status updates, messaging, accept/decline, and return control with coaching guidance.
- **Official Agora RTC AccessToken2 Adapter (`src/integrations/agora/rtc.ts`):** Uses the official `agora-token` (`2.0.7`) SDK (`RtcTokenBuilder.buildTokenWithUserAccount`, `RtcRole`) to sign scoped channel tokens (`tokenFormat: "access_token_2"`, `sr_<org>_<handoff>`) when `AGORA_APP_ID` and `AGORA_APP_CERTIFICATE` are set. Unit-tested with synthetic 32-hex test keys (`007...` AccessToken2 prefix). Note: Agora RTC handles audio/video transport—it is **not** the AI inference service. When keys are absent, the room transparently falls back to `sse_text_fallback`.
