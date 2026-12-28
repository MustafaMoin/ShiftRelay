"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { SiteChromeHeader, SiteChromeFooter } from "@/components/layout/SiteChrome";

export default function PricingPage() {
  const [sessions, setSessions] = useState(100);
  const [priceUsd, setPriceUsd] = useState(99);
  const aiCostPerSession = 0.018; // Measured/estimated LLM token cost @ ~20 turns Gemini Flash
  const voiceCostPerSession = 0.065; // Optional managed STT/TTS 3 min @ ~$0.022/min
  const infraStoragePerSession = 0.015;
  const totalUnitCost = aiCostPerSession + voiceCostPerSession + infraStoragePerSession;
  const monthlyVarCost = sessions * totalUnitCost;
  const grossProfit = priceUsd - monthlyVarCost;
  const grossMarginPct = priceUsd > 0 ? Math.round((grossProfit / priceUsd) * 100) : 0;

  return (
    <div style={{ minHeight: "100svh", display: "flex", flexDirection: "column" }}>
      <SiteChromeHeader />
      <main id="main-content" style={{ flex: 1, padding: "clamp(32px,5svh,64px) var(--sr-pad)", maxWidth: 1320, width: "100%", margin: "0 auto", display: "flex", flexDirection: "column", gap: 40 }}>
        <div>
          <span className="sr-kicker">B2B SaaS hypotheses</span>
          <h1 className="sr-h1" style={{ marginTop: 10 }}>
            Transparent pricing &amp; <em className="sr-serif-italic">unit economics.</em>
          </h1>
          <p style={{ color: "var(--sr-ink-2)", maxWidth: "60ch" }}>
            All prices are commercial hypotheses for pilot testing. No real charges or billing integrations are active in v1.0.
          </p>
        </div>

        <div className="sr-grid-3">
          {[
            { name: "Starter", price: 99, seats: "10 employees", sess: "100 sessions/mo", feats: ["Flagship + 2 core scenarios", "Decision replay & coaching", "EN/VI bilingual UI", "Versioned handbook §4.2"] },
            { name: "Professional", price: 299, seats: "40 employees", sess: "400 sessions/mo", featured: true, feats: ["Live supervisor SSE room", "Policy Studio (PDF/DOCX upload)", "No-code Scenario Builder", "CSV analytics & audit trail"] },
            { name: "Enterprise", price: 0, seats: "Multi-property", sess: "Custom volume", feats: ["Dedicated tenant SLA", "Custom retention & SSO", "On-site HCMC onboarding", "Agora RTC live audio option"] },
          ].map((p) => (
            <div key={p.name} className={`sr-receipt ${p.featured ? "is-gold" : ""}`}>
              <span className="sr-mono" style={{ fontSize: 12, color: "var(--sr-gold)" }}>{p.name.toUpperCase()}</span>
              <div className="sr-receipt-score" style={{ fontSize: 44 }}>{p.price ? `$${p.price}` : "Custom"}</div>
              <div className="sr-mono" style={{ fontSize: 12, color: "var(--sr-ink-3)" }}>{p.seats} · {p.sess}</div>
              <ul style={{ listStyle: "none", padding: 0, margin: "12px 0", display: "flex", flexDirection: "column", gap: 8, fontSize: 14, color: "var(--sr-ink-2)" }}>
                {p.feats.map((f) => (
                  <li key={f} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <CheckCircle2 size={14} style={{ color: "var(--sr-ok)" }} aria-hidden="true" /> {f}
                  </li>
                ))}
              </ul>
              <Link href="/#pilot-request" className={p.featured ? "sr-btn-primary" : "sr-btn-secondary"} style={{ marginTop: "auto" }}>
                Request two-week pilot
              </Link>
            </div>
          ))}
        </div>

        {/* Interactive Cost Envelope Estimator */}
        <section className="sr-surface" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <span className="sr-kicker">Interactive unit-economics model (assumption)</span>
          <h2 className="sr-h2">Check the 70% gross margin envelope</h2>
          <div className="sr-grid-2" style={{ alignItems: "center" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <label className="sr-field">
                <span className="sr-label">Monthly plan price: ${priceUsd}</span>
                <input type="range" min={49} max={499} step={10} value={priceUsd} onChange={(e) => setPriceUsd(Number(e.target.value))} />
              </label>
              <label className="sr-field">
                <span className="sr-label">Completed sessions / month: {sessions}</span>
                <input type="range" min={50} max={1000} step={25} value={sessions} onChange={(e) => setSessions(Number(e.target.value))} />
              </label>
              <div style={{ fontSize: 13, color: "var(--sr-ink-3)" }}>
                Assumptions: LLM ~${aiCostPerSession}/session + optional managed voice ~${voiceCostPerSession}/session + storage/infra ~${infraStoragePerSession}/session = <strong>${totalUnitCost.toFixed(3)}/session</strong>.
                (Scripted practice &amp; browser Web Speech lower variable cost sharply.)
              </div>
            </div>
            <div className="sr-record-slip" style={{ gap: 10 }}>
              <div className="sr-receipt-row"><span>Monthly variable cost</span><strong>${monthlyVarCost.toFixed(2)}</strong></div>
              <div className="sr-receipt-row"><span>Gross profit (before support/CAC)</span><strong>${grossProfit.toFixed(2)}</strong></div>
              <div className="sr-receipt-row" style={{ borderBottom: 0 }}>
                <span>Estimated gross margin</span>
                <strong style={{ color: grossMarginPct >= 70 ? "var(--sr-ok)" : "var(--sr-warn)" }}>{grossMarginPct}%</strong>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteChromeFooter />
    </div>
  );
}
