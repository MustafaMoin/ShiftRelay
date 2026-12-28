"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Download, CheckCircle2, FileText, Layers, Users, AlertTriangle } from "lucide-react";
import { SiteChromeHeader, SiteChromeFooter } from "@/components/layout/SiteChrome";
import { useLocale } from "@/components/providers/LocaleContext";

interface AnalyticsData {
  metrics: {
    completedAttempts: number;
    uniqueTrainees: number;
    assignmentsTotal: number;
    assignmentsCompleted: number;
    completionRatePct: number | null;
    averageScore: number | null;
    firstAttemptAvg: number | null;
    retryAvg: number | null;
    retryImprovementDelta: number | null;
    firstAttemptViolationPct: number | null;
    avgDurationSec: number | null;
    usageTurns: number;
    estimatedAiCostUsd: number;
  };
  definitions: Record<string, string>;
  skillBreakdown?: Array<{
    categoryKey: string;
    labelEn: string;
    labelVi: string;
    avgEarned: number;
    avgMax: number;
    pct: number;
    samples: number;
    flaggedCount: number;
  }>;
  rows: Array<{
    id: string;
    trainee_alias: string;
    title_en: string;
    take_number: number;
    total_score: number;
    max_score: number;
    review_required: number;
    outcome_code: string | null;
    version_number: number | null;
    is_demo_session: number;
  }>;
}

interface HandoffRow {
  id: string;
  trainee_alias: string;
  guest_name: string;
  title_en: string;
  status: string;
  mode: string;
  applicable_rule_code: string;
  next_update_time: string | null;
  trainee_request_note: string;
}

export default function TrainerDeskPage() {
  const { locale, t } = useLocale();
  const [authUser, setAuthUser] = useState<{ activeOrgName: string | null; activeRole: string | null; isPlatformAdmin: boolean } | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [handoffs, setHandoffs] = useState<HandoffRow[]>([]);
  const [excludeSynthetic, setExcludeSynthetic] = useState(false);
  const [overrideTarget, setOverrideTarget] = useState<string | null>(null);
  const [overrideScore, setOverrideScore] = useState(75);
  const [overrideReason, setOverrideReason] = useState("");
  const [guidanceInput, setGuidanceInput] = useState<Record<string, string>>({});
  const [assignForm, setAssignForm] = useState({ scenarioSlug: "missing-booking", userId: "usr_palm_trainee", isTransferCase: false });
  const [members, setMembers] = useState<Array<{ user_id: string; display_alias: string; role: string }>>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const meRes = await fetch("/api/auth/me");
      const meJson = await meRes.json();
      if (!meJson.authenticated) {
        setAuthUser(null);
        setLoading(false);
        return;
      }
      setAuthUser(meJson.user);
      const role = meJson.user.activeRole;
      if (role !== "owner" && role !== "trainer" && !meJson.user.isPlatformAdmin) {
        setError("Trainer or Organization Owner permission required.");
        setLoading(false);
        return;
      }
      const [anRes, hRes, orgRes] = await Promise.all([
        fetch(`/api/analytics${excludeSynthetic ? "?excludeSynthetic=1" : ""}`),
        fetch("/api/handoffs"),
        fetch("/api/org"),
      ]);
      const an = await anRes.json();
      const hn = await hRes.json();
      const og = await orgRes.json();
      if (an.ok) setAnalytics(an);
      if (hn.ok) setHandoffs(hn.handoffs ?? []);
      if (og.ok) setMembers(og.members ?? []);
    } finally {
      setLoading(false);
    }
  }, [excludeSynthetic]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleHandoffAction = async (id: string, action: "accept" | "return_control") => {
    const body =
      action === "accept"
        ? { action: "accept" }
        : { action: "return_control", guidance: guidanceInput[id]?.trim() || "Verify PH-214 and confirm ETA before closing." };
    const res = await fetch(`/api/handoffs/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      setMsg(action === "accept" ? "Handoff accepted — you own the active turn." : "Control returned to trainee with coaching note.");
      void loadData();
    }
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/assignments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scenarioId: assignForm.scenarioSlug,
        assignedToUserId: assignForm.userId,
        isTransferCase: assignForm.isTransferCase,
      }),
    });
    const d = await res.json();
    if (res.ok && d.ok) {
      setMsg("Assignment created and trainee notified.");
      void loadData();
    } else {
      setError(d.error?.message ?? "Failed to create assignment.");
    }
  };

  const submitOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideTarget) return;
    const res = await fetch(`/api/evaluations/${overrideTarget}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "override",
        newScore: Number(overrideScore),
        reason: overrideReason,
        body: overrideReason,
      }),
    });
    const d = await res.json();
    if (res.ok && d.ok) {
      setMsg("Score override recorded with audit log entry.");
      setOverrideTarget(null);
      setOverrideReason("");
      void loadData();
    } else {
      setError(d.error?.message ?? "Override failed.");
    }
  };

  return (
    <div style={{ minHeight: "100svh", display: "flex", flexDirection: "column" }}>
      <SiteChromeHeader />
      <main id="main-content" style={{ flex: 1, padding: "clamp(28px,4svh,48px) var(--sr-pad)", maxWidth: 1380, width: "100%", margin: "0 auto", display: "flex", flexDirection: "column", gap: 32 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 16 }}>
          <div>
            <span className="sr-kicker">
              {authUser?.activeOrgName ?? "Trainer Desk"} · {locale === "vi" ? "Sổ quản lý" : "Ruled register"}
            </span>
            <h1 className="sr-h1" style={{ marginTop: 10 }}>
              {locale === "vi" ? (
                <>Huấn luyện &amp; <em className="sr-serif-italic">giám sát ca.</em></>
              ) : (
                <>Trainer &amp; <em className="sr-serif-italic">supervisor desk.</em></>
              )}
            </h1>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Link href="/trainer/policies" className="sr-btn-secondary">
              <FileText size={15} aria-hidden="true" /> Policy Studio
            </Link>
            <Link href="/trainer/scenarios" className="sr-btn-secondary">
              <Layers size={15} aria-hidden="true" /> Scenario Builder
            </Link>
            {analytics && (
              <a href={`/api/analytics?format=csv${excludeSynthetic ? "&excludeSynthetic=1" : ""}`} className="sr-btn-primary">
                <Download size={15} aria-hidden="true" /> Export CSV
              </a>
            )}
          </div>
        </div>

        {!authUser && !loading && (
          <div className="sr-surface" style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 560 }}>
            <h2 className="sr-h3">Sign in as a Supervisor or Owner</h2>
            <p style={{ margin: 0, color: "var(--sr-ink-2)", fontSize: 14 }}>
              Access to team handoffs, policy publishing, scenario authoring, and organization analytics requires server-side trainer or owner authorization.
            </p>
            <Link href="/login" className="sr-btn-primary" style={{ alignSelf: "flex-start" }}>{t("signIn")}</Link>
          </div>
        )}

        {error && <div role="alert" className="sr-record-slip mismatch">{error}</div>}
        {msg && <div role="status" className="sr-record-slip verified">{msg}</div>}

        {analytics && (
          <>
            {/* Persisted Metric Strip */}
            <section>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 14 }}>
                <span className="sr-mono" style={{ fontSize: 11.5, color: "var(--sr-ink-3)" }}>
                  LIVE DATABASE METRICS · SYNTHETIC DEMO ROWS FLAGGED
                </span>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, cursor: "pointer" }}>
                  <input type="checkbox" checked={excludeSynthetic} onChange={(e) => setExcludeSynthetic(e.target.checked)} />
                  Exclude synthetic demo runs
                </label>
              </div>
              <div className="sr-grid-4">
                <div className="sr-surface">
                  <div className="sr-mono" style={{ fontSize: 11, color: "var(--sr-ink-3)" }}>COMPLETED RUNS</div>
                  <div className="sr-receipt-score" style={{ fontSize: 38, marginTop: 6 }}>{analytics.metrics.completedAttempts}</div>
                  <div style={{ fontSize: 12.5, color: "var(--sr-ink-2)" }}>{analytics.metrics.uniqueTrainees} unique trainee(s)</div>
                </div>
                <div className="sr-surface">
                  <div className="sr-mono" style={{ fontSize: 11, color: "var(--sr-ink-3)" }}>AVG SCORE</div>
                  <div className="sr-receipt-score" style={{ fontSize: 38, marginTop: 6 }}>
                    {analytics.metrics.averageScore !== null ? `${analytics.metrics.averageScore}` : "—"}
                  </div>
                  <div style={{ fontSize: 12.5, color: "var(--sr-ink-2)" }}>
                    Take 1 avg: {analytics.metrics.firstAttemptAvg ?? "—"} · Retry Δ: {analytics.metrics.retryImprovementDelta ?? "—"}
                  </div>
                </div>
                <div className="sr-surface">
                  <div className="sr-mono" style={{ fontSize: 11, color: "var(--sr-ink-3)" }}>TAKE 1 VIOLATIONS</div>
                  <div className="sr-receipt-score" style={{ fontSize: 38, marginTop: 6, color: analytics.metrics.firstAttemptViolationPct ? "var(--sr-err)" : "var(--sr-ok)" }}>
                    {analytics.metrics.firstAttemptViolationPct !== null ? `${analytics.metrics.firstAttemptViolationPct}%` : "—"}
                  </div>
                  <div style={{ fontSize: 12.5, color: "var(--sr-ink-2)" }}>Per eligible Take 1 run</div>
                </div>
                <div className="sr-surface">
                  <div className="sr-mono" style={{ fontSize: 11, color: "var(--sr-ink-3)" }}>AI USAGE COST</div>
                  <div className="sr-receipt-score" style={{ fontSize: 38, marginTop: 6 }}>${analytics.metrics.estimatedAiCostUsd.toFixed(4)}</div>
                  <div style={{ fontSize: 12.5, color: "var(--sr-ink-2)" }}>{analytics.metrics.usageTurns} metered turns</div>
                </div>
              </div>
              <p style={{ marginTop: 10, fontSize: 12, color: "var(--sr-ink-3)" }}>
                {analytics.definitions.practiceVsTransfer} {analytics.definitions.completionRate}
              </p>
            </section>

            {/* Skill Breakdown SVG Chart (Persisted Evaluation Categories) */}
            {analytics.skillBreakdown && analytics.skillBreakdown.length > 0 && (
              <section className="sr-surface" aria-labelledby="skill-gap-heading">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
                  <h2 id="skill-gap-heading" className="sr-h3">
                    {locale === "vi" ? "Phân tích kỹ năng theo bằng chứng" : "Evidence-based skill breakdown"}
                  </h2>
                  <span className="sr-mono" style={{ fontSize: 11.5, color: "var(--sr-ink-3)" }}>
                    AVG EARNED / MAX POINTS · DB-PERSISTED
                  </span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {analytics.skillBreakdown.map((cat) => {
                    const barColor = cat.pct >= 80 ? "var(--sr-ok)" : cat.pct >= 55 ? "var(--sr-warn)" : "var(--sr-err)";
                    const label = locale === "vi" ? cat.labelVi : cat.labelEn;
                    return (
                      <div key={cat.categoryKey} className="sr-skill-row">
                        <span style={{ fontSize: 13.5, color: "var(--sr-ink-1)" }}>
                          {label}
                          {cat.flaggedCount > 0 && (
                            <span className="sr-mono" style={{ marginLeft: 8, fontSize: 11, color: "var(--sr-err)" }}>
                              ({cat.flaggedCount} flag)
                            </span>
                          )}
                        </span>
                        <svg width="100%" height="14" viewBox="0 0 100 14" preserveAspectRatio="none" role="img" aria-label={`${label}: ${cat.pct}% (${cat.avgEarned} of ${cat.avgMax} points)`}>
                          <rect x="0" y="2" width="100" height="10" rx="5" fill="rgba(255,255,255,0.08)" />
                          <rect x="0" y="2" width={Math.max(2, cat.pct)} height="10" rx="5" fill={barColor} />
                        </svg>
                        <span className="sr-mono" style={{ fontSize: 12.5, textAlign: "right", color: "var(--sr-ink-2)", whiteSpace: "nowrap" }}>
                          {cat.avgEarned}/{cat.avgMax} ({cat.pct}%)
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Supervisor Handoff Queue */}
            <section>
              <h2 className="sr-h2" style={{ marginBottom: 12, display: "flex", alignItems: "center", gap: 10 }}>
                <Users size={20} style={{ color: "var(--sr-gold)" }} aria-hidden="true" /> Supervisor handoff queue ({handoffs.length})
              </h2>
              {handoffs.length === 0 ? (
                <div className="sr-surface" style={{ color: "var(--sr-ink-2)", fontSize: 14 }}>
                  No active escalations. When a trainee clicks Supervisor inside a simulation, the structured handoff appears here in real time.
                </div>
              ) : (
                <div className="sr-register">
                  {handoffs.map((h) => (
                    <div key={h.id} className="sr-register-row" style={{ gridTemplateColumns: "1fr auto" }}>
                      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                          <strong>{h.trainee_alias}</strong>
                          <span className="sr-badge sr-badge-gold">{h.applicable_rule_code}</span>
                          <span className={`sr-badge ${h.status === "pending" ? "sr-badge-warn" : h.status === "accepted" ? "sr-badge-ok" : ""}`}>
                            {h.status}
                          </span>
                          <span className="sr-badge">{h.mode}</span>
                        </div>
                        <span style={{ fontSize: 13.5, color: "var(--sr-ink-2)" }}>{h.trainee_request_note}</span>
                        {h.status === "accepted" && (
                          <div style={{ display: "flex", gap: 8, marginTop: 6, maxWidth: 520 }}>
                            <input
                              className="sr-input"
                              style={{ minHeight: 38, fontSize: 13 }}
                              placeholder="Coaching guidance to return control…"
                              value={guidanceInput[h.id] ?? ""}
                              onChange={(e) => setGuidanceInput({ ...guidanceInput, [h.id]: e.target.value })}
                            />
                            <button type="button" className="sr-btn-primary" style={{ minHeight: 38, padding: "6px 14px", fontSize: 12.5 }} onClick={() => void handleHandoffAction(h.id, "return_control")}>
                              Return control
                            </button>
                          </div>
                        )}
                      </div>
                      {h.status === "pending" && (
                        <button type="button" className="sr-btn-primary" style={{ minHeight: 40 }} onClick={() => void handleHandoffAction(h.id, "accept")}>
                          Accept &amp; join
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Ruled Attempt Review Register */}
            <section>
              <h2 className="sr-h2" style={{ marginBottom: 12 }}>Evidence review register</h2>
              <div className="sr-register">
                {analytics.rows.map((r) => (
                  <div key={r.id} className="sr-register-row sr-attempt-row">
                    <div>
                      <div style={{ fontWeight: 600 }}>{r.trainee_alias} · {r.title_en}</div>
                      <span className="sr-mono" style={{ fontSize: 11.5, color: "var(--sr-ink-3)" }}>
                        Take {r.take_number} · Policy v{r.version_number ?? 1} {r.is_demo_session ? "· synthetic" : ""}
                      </span>
                    </div>
                    <span className="sr-mono" style={{ fontSize: 14 }}>{r.total_score}/{r.max_score}</span>
                    <span>
                      {r.review_required ? (
                        <span className="sr-badge sr-badge-err"><AlertTriangle size={11} aria-hidden="true" /> Flag</span>
                      ) : (
                        <span className="sr-badge sr-badge-ok"><CheckCircle2 size={11} aria-hidden="true" /> OK</span>
                      )}
                    </span>
                    <span className="sr-mono" style={{ fontSize: 11.5, color: "var(--sr-ink-2)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={r.outcome_code ?? "done"}>
                      {r.outcome_code ?? "done"}
                    </span>
                    <button
                      type="button"
                      className="sr-btn-ghost"
                      style={{ minHeight: 36, fontSize: 13 }}
                      onClick={() => {
                        setOverrideTarget(r.id);
                        setOverrideScore(r.total_score);
                      }}
                    >
                      Override
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* Assign Training Form */}
            <section className="sr-surface" style={{ maxWidth: 720 }}>
              <h2 className="sr-h3" style={{ marginBottom: 14 }}>Assign scenario</h2>
              <form onSubmit={handleAssign} style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "flex-end" }}>
                <div className="sr-field" style={{ flex: "1 1 200px" }}>
                  <label className="sr-label" htmlFor="asg-sc">Scenario</label>
                  <select id="asg-sc" className="sr-select" value={assignForm.scenarioSlug} onChange={(e) => setAssignForm({ ...assignForm, scenarioSlug: e.target.value })}>
                    <option value="missing-booking">01 · The Missing Booking (§4.2)</option>
                    <option value="overbooked-hotel">02 · The Overbooked Night (§5.1)</option>
                    <option value="midnight-noise">03 · The Midnight Noise (§6.3)</option>
                    <option value="delayed-check-in">04 · Delayed Check-In (§7.1)</option>
                    <option value="incorrect-billing">05 · Incorrect Billing (§8.2)</option>
                    <option value="lost-luggage">06 · Lost Luggage (§9.1)</option>
                    <option value="cleanliness-complaint">07 · Room Cleanliness (§10.1)</option>
                    <option value="language-barrier">08 · Language Barrier (§11.1)</option>
                    <option value="late-checkout">09 · Late Checkout Request (§12.1)</option>
                    <option value="vip-complaint">10 · VIP Guest Complaint (§13.1)</option>
                    <option value="wrong-room-allocation">11 · Incorrect Room Type (§14.1)</option>
                    <option value="accessibility-request">12 · Accessibility Need (§15.1)</option>
                  </select>
                </div>
                <div className="sr-field" style={{ flex: "1 1 200px" }}>
                  <label className="sr-label" htmlFor="asg-usr">Trainee</label>
                  <select id="asg-usr" className="sr-select" value={assignForm.userId} onChange={(e) => setAssignForm({ ...assignForm, userId: e.target.value })}>
                    {members.map((m) => (
                      <option key={m.user_id} value={m.user_id}>{m.display_alias} ({m.role})</option>
                    ))}
                  </select>
                </div>
                <button type="submit" className="sr-btn-primary">Assign</button>
              </form>
            </section>
          </>
        )}

        {overrideTarget && (
          <div role="dialog" aria-modal="true" style={{ position: "fixed", inset: 0, zIndex: 80, background: "rgba(2,10,14,0.78)", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
            <form onSubmit={submitOverride} className="sr-surface" style={{ maxWidth: 460, width: "100%", display: "flex", flexDirection: "column", gap: 14 }}>
              <h3 className="sr-h3">Reasoned score override (audited)</h3>
              <div className="sr-field">
                <label className="sr-label" htmlFor="ov-score">New score (0–100)</label>
                <input id="ov-score" type="number" min={0} max={100} className="sr-input sr-mono" value={overrideScore} onChange={(e) => setOverrideScore(Number(e.target.value))} />
              </div>
              <div className="sr-field">
                <label className="sr-label" htmlFor="ov-reason">Mandatory reason (stored in audit log)</label>
                <textarea id="ov-reason" required minLength={5} className="sr-textarea" value={overrideReason} onChange={(e) => setOverrideReason(e.target.value)} placeholder="Trainee demonstrated verbal empathy during live observation." />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button type="button" className="sr-btn-secondary" onClick={() => setOverrideTarget(null)}>Cancel</button>
                <button type="submit" className="sr-btn-primary">Save override</button>
              </div>
            </form>
          </div>
        )}
      </main>
      <SiteChromeFooter />
    </div>
  );
}
