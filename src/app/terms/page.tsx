import React from "react";
import { SiteChromeHeader, SiteChromeFooter } from "@/components/layout/SiteChrome";

export default function TermsPage() {
  return (
    <div style={{ minHeight: "100svh", display: "flex", flexDirection: "column" }}>
      <SiteChromeHeader />
      <main id="main-content" style={{ flex: 1, padding: "48px var(--sr-pad)", maxWidth: 820, margin: "0 auto", display: "flex", flexDirection: "column", gap: 18 }}>
        <span className="sr-kicker">Terms of use</span>
        <h1 className="sr-h1">Terms &amp; Formative Training Notice</h1>
        <p style={{ color: "var(--sr-ink-2)", lineHeight: 1.7 }}>
          ShiftRelay AI is a formative hospitality training simulator. It is <strong>not</strong> an automated employment decision system and must not be used solely to hire, fire, promote, or discipline employees.
        </p>
        <h2 className="sr-h3">No real hotel or payment execution</h2>
        <p style={{ color: "var(--sr-ink-2)", lineHeight: 1.7 }}>
          Simulated booking desk lookups, refund promises, and subscription plans in v1.0 run strictly in sandbox mode with zero real financial transactions or external PMS mutations.
        </p>
        <h2 className="sr-h3">What is never scored</h2>
        <p style={{ color: "var(--sr-ink-2)", lineHeight: 1.7 }}>
          Scores evaluate only recorded procedural decisions and textual/chosen evidence against versioned property rules. ShiftRelay never scores facial appearance, accent, voice timbre, protected personal characteristics, or inferred private emotions.
        </p>
      </main>
      <SiteChromeFooter />
    </div>
  );
}
