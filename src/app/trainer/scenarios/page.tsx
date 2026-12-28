"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { SiteChromeHeader, SiteChromeFooter } from "@/components/layout/SiteChrome";
import { useLocale } from "@/components/providers/LocaleContext";

interface ScenarioItem {
  id: string;
  slug: string;
  title_en: string;
  title_vi: string;
  difficulty: string;
  status: string;
  version_number: number;
  policy_code: string | null;
}

export default function ScenarioBuilderPage() {
  const { locale } = useLocale();
  const [scenarios, setScenarios] = useState<ScenarioItem[]>([]);
  const [form, setForm] = useState({
    titleEn: "",
    descriptionEn: "",
    guestName: "Jordan Lee",
    difficulty: "standard",
    openingQuoteEn: "My minibar bill is wrong and I have a flight in 20 minutes.",
    choice1Label: "I’m sorry for the rush—let me verify the receipt line by line right now.",
    choice2Label: "Let me escalate this billing discrepancy to my duty manager immediately.",
    publishNow: true,
  });
  const [status, setStatus] = useState<{ ok?: boolean; msg: string } | null>(null);

  const refresh = () => {
    fetch("/api/scenarios")
      .then((r) => r.json())
      .then((d) => d.ok && setScenarios(d.scenarios ?? []))
      .catch(() => {});
  };

  useEffect(() => {
    refresh();
  }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    const res = await fetch("/api/scenarios", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const d = await res.json();
    if (res.ok && d.ok) {
      setStatus({ ok: true, msg: `Created "${form.titleEn}" (${d.slug}) · Validation issues: ${d.issues.length}` });
      setForm((f) => ({ ...f, titleEn: "", descriptionEn: "" }));
      refresh();
    } else {
      setStatus({ ok: false, msg: d.error?.message ?? "Sign in as a trainer or owner to author scenarios." });
    }
  };

  const runAction = async (id: string, action: "validate" | "duplicate" | "archive" | "publish") => {
    const res = await fetch(`/api/scenarios/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const d = await res.json();
    if (res.ok && d.ok) {
      setStatus({ ok: true, msg: `Action "${action}" succeeded.` });
      refresh();
    } else {
      setStatus({ ok: false, msg: d.error?.message ?? "Action failed." });
    }
  };

  return (
    <div style={{ minHeight: "100svh", display: "flex", flexDirection: "column" }}>
      <SiteChromeHeader />
      <main id="main-content" style={{ flex: 1, padding: "clamp(28px,4svh,48px) var(--sr-pad)", maxWidth: 1320, width: "100%", margin: "0 auto", display: "flex", flexDirection: "column", gap: 32 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16 }}>
          <div>
            <span className="sr-kicker">No-code authoring</span>
            <h1 className="sr-h1" style={{ marginTop: 8 }}>Scenario Builder</h1>
          </div>
          <Link href="/trainer" className="sr-btn-secondary" style={{ alignSelf: "center" }}>Back to Trainer Desk</Link>
        </div>

        <div className="sr-grid-2" style={{ alignItems: "start" }}>
          <form onSubmit={create} className="sr-surface" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <h2 className="sr-h3">Author new training case</h2>
            <div className="sr-field">
              <label className="sr-label" htmlFor="sc-title">Title (EN)</label>
              <input id="sc-title" required className="sr-input" value={form.titleEn} onChange={(e) => setForm({ ...form, titleEn: e.target.value })} placeholder="Express Checkout Billing Dispute" />
            </div>
            <div className="sr-field">
              <label className="sr-label" htmlFor="sc-desc">Brief description</label>
              <textarea id="sc-desc" required minLength={10} className="sr-textarea" style={{ minHeight: 74 }} value={form.descriptionEn} onChange={(e) => setForm({ ...form, descriptionEn: e.target.value })} />
            </div>
            <div className="sr-grid-2" style={{ gap: 10 }}>
              <div className="sr-field">
                <label className="sr-label" htmlFor="sc-guest">Guest persona</label>
                <input id="sc-guest" className="sr-input" value={form.guestName} onChange={(e) => setForm({ ...form, guestName: e.target.value })} />
              </div>
              <div className="sr-field">
                <label className="sr-label" htmlFor="sc-diff">Difficulty</label>
                <select id="sc-diff" className="sr-select" value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
                  <option value="intro">Intro</option>
                  <option value="standard">Standard</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
            </div>
            <div className="sr-field">
              <label className="sr-label" htmlFor="sc-open">Guest opening quote</label>
              <input id="sc-open" required className="sr-input" value={form.openingQuoteEn} onChange={(e) => setForm({ ...form, openingQuoteEn: e.target.value })} />
            </div>
            <div className="sr-field">
              <label className="sr-label" htmlFor="sc-c1">Choice 1 (Verification path)</label>
              <input id="sc-c1" required className="sr-input" value={form.choice1Label} onChange={(e) => setForm({ ...form, choice1Label: e.target.value })} />
            </div>
            <div className="sr-field">
              <label className="sr-label" htmlFor="sc-c2">Choice 2 (Escalation path)</label>
              <input id="sc-c2" required className="sr-input" value={form.choice2Label} onChange={(e) => setForm({ ...form, choice2Label: e.target.value })} />
            </div>
            <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13.5 }}>
              <input type="checkbox" checked={form.publishNow} onChange={(e) => setForm({ ...form, publishNow: e.target.checked })} />
              Validate graph &amp; publish immediately
            </label>
            <button type="submit" className="sr-btn-primary">Create &amp; validate</button>
            {status && <div className={`sr-record-slip ${status.ok ? "verified" : "mismatch"}`}>{status.msg}</div>}
          </form>

          <section className="sr-surface">
            <h2 className="sr-h3" style={{ marginBottom: 14 }}>Organization scenarios ({scenarios.length})</h2>
            <div className="sr-register">
              {scenarios.map((sc) => (
                <div key={sc.id} className="sr-register-row" style={{ gridTemplateColumns: "1fr auto" }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{locale === "vi" ? sc.title_vi : sc.title_en}</div>
                    <span className="sr-mono" style={{ fontSize: 11.5, color: "var(--sr-ink-3)" }}>
                      v{sc.version_number} · {sc.difficulty} · {sc.status} · {sc.policy_code ?? "default"}
                    </span>
                  </div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <Link href={`/simulate/${sc.slug}`} className="sr-btn-secondary" style={{ minHeight: 34, padding: "4px 10px", fontSize: 12 }}>Preview</Link>
                    <button type="button" className="sr-btn-secondary" style={{ minHeight: 34, padding: "4px 10px", fontSize: 12 }} onClick={() => void runAction(sc.id, "duplicate")}>Duplicate</button>
                    <button type="button" className="sr-btn-secondary" style={{ minHeight: 34, padding: "4px 10px", fontSize: 12 }} onClick={() => void runAction(sc.id, "validate")}>Validate</button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
      <SiteChromeFooter />
    </div>
  );
}
