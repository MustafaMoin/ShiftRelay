import React from "react";
import { SiteChromeHeader, SiteChromeFooter } from "@/components/layout/SiteChrome";

export default function PrivacyPage() {
  return (
    <div style={{ minHeight: "100svh", display: "flex", flexDirection: "column" }}>
      <SiteChromeHeader />
      <main id="main-content" style={{ flex: 1, padding: "48px var(--sr-pad)", maxWidth: 820, margin: "0 auto", display: "flex", flexDirection: "column", gap: 18 }}>
        <span className="sr-kicker">Privacy &amp; voice disclosure</span>
        <h1 className="sr-h1">Privacy Policy</h1>
        <p style={{ color: "var(--sr-ink-2)", lineHeight: 1.7 }}>
          ShiftRelay AI v1.0 is built with data minimization and tenant isolation. All bundled scenarios (Palm House Hotel, Maya Chen, PH-214, §4.2) use strictly fictional training data.
        </p>
        <h2 className="sr-h3">1. Microphone &amp; voice data</h2>
        <p style={{ color: "var(--sr-ink-2)", lineHeight: 1.7 }}>
          Microphone access requires explicit user consent before starting push-to-talk. Optional transcript saving for supervisor coaching is captured under a separate consent toggle. Raw audio recordings are <strong>never persisted on ShiftRelay servers by default</strong>.
        </p>
        <h2 className="sr-h3">2. External AI processing</h2>
        <p style={{ color: "var(--sr-ink-2)", lineHeight: 1.7 }}>
          When running in Scripted Practice mode, zero data leaves the server. When an organization administrator configures an external provider (e.g., Gemini or an OpenAI-compatible API), only minimal fictional scenario context and the current trainee utterance are transmitted. Uploaded handbooks are never sent to external models wholesale.
        </p>
        <h2 className="sr-h3">3. Retention, export &amp; deletion</h2>
        <p style={{ color: "var(--sr-ink-2)", lineHeight: 1.7 }}>
          Organization owners configure retention windows (default 90 days) in Organization Settings. Signed-in users can export all personal records as JSON or request immediate account anonymization and session revocation from Settings.
        </p>
      </main>
      <SiteChromeFooter />
    </div>
  );
}
