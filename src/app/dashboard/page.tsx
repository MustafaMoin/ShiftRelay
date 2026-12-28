"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, PlayCircle, RotateCcw } from "lucide-react";
import { SiteChromeHeader, SiteChromeFooter } from "@/components/layout/SiteChrome";
import { ArrowUpRight } from "@/components/brand/Brand";
import { useLocale } from "@/components/providers/LocaleContext";

interface ScenarioRow {
  id: string;
  slug: string;
  difficulty: string;
  guest_name: string;
  scene_image: string;
  simulated_time: string;
  title_en: string;
  title_vi: string;
  description_en: string;
  description_vi: string;
  duration_min: number;
  policy_code: string | null;
}

interface SessionRow {
  id: string;
  scenario_slug: string;
  title_en: string;
  title_vi: string;
  status: string;
  take_count: number;
  best_score: number | null;
  latest_review_flag: number | null;
  is_demo_session: number;
}

interface AssignmentRow {
  id: string;
  scenario_slug: string;
  title_en: string;
  title_vi: string;
  status: string;
  is_transfer_case: number;
  due_at: string;
}

export default function TraineeDashboardPage() {
  const { locale, t } = useLocale();
  const [user, setUser] = useState<{ displayAlias: string; activeOrgName: string | null; activeRole: string | null } | null>(null);
  const [scenarios, setScenarios] = useState<ScenarioRow[]>([]);
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [assignments, setAssignments] = useState<AssignmentRow[]>([]);
  const [notifications, setNotifications] = useState<Array<{ id: string; title_en: string; title_vi: string; body_en: string; body_vi: string; read_at: string | null }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [meRes, scRes] = await Promise.all([fetch("/api/auth/me"), fetch("/api/scenarios")]);
        const meJson = await meRes.json();
        const scJson = await scRes.json();
        if (scJson.ok) setScenarios(scJson.scenarios ?? []);
        if (meJson.authenticated && meJson.user) {
          setUser(meJson.user);
          const [ssRes, asRes, nRes] = await Promise.all([
            fetch("/api/simulations"),
            fetch("/api/assignments"),
            fetch("/api/notifications"),
          ]);
          const ss = await ssRes.json();
          const as = await asRes.json();
          const nf = await nRes.json();
          if (ss.ok) setSessions(ss.sessions ?? []);
          if (as.ok) setAssignments(as.assignments ?? []);
          if (nf.ok) setNotifications(nf.notifications ?? []);
        }
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  return (
    <div style={{ minHeight: "100svh", display: "flex", flexDirection: "column" }}>
      <SiteChromeHeader />
      <main id="main-content" style={{ flex: 1, padding: "clamp(28px, 4svh, 52px) var(--sr-pad)", maxWidth: 1360, width: "100%", margin: "0 auto", display: "flex", flexDirection: "column", gap: 36 }}>
        {/* Next useful training action header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 18 }}>
          <div>
            <span className="sr-kicker">
              {user ? `${user.activeOrgName ?? "Workspace"} · ${user.activeRole ?? "trainee"}` : locale === "vi" ? "Chế độ khách" : "Guest preview workspace"}
            </span>
            <h1 className="sr-h1" style={{ marginTop: 10 }}>
              {user
                ? locale === "vi" ? `Chào ${user.displayAlias}.` : `Ready for shift, ${user.displayAlias}.`
                : locale === "vi" ? "Thư viện tình huống ca đêm." : "Night-shift practice desk."}
            </h1>
          </div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Link href="/simulate/missing-booking" className="sr-btn-primary">
              <PlayCircle size={17} aria-hidden="true" />
              <span>{t("beginShift")}</span>
            </Link>
            {!user && (
              <Link href="/login" className="sr-btn-secondary">
                {t("signIn")}
              </Link>
            )}
            <Link href="/settings" className="sr-btn-secondary">
              {t("settings")}
            </Link>
          </div>
        </div>

        {/* Assigned Training & Notifications (authenticated) */}
        {user && (assignments.length > 0 || notifications.length > 0) && (
          <div className="sr-grid-2">
            <section className="sr-surface" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <span className="sr-mono" style={{ fontSize: 11.5, color: "var(--sr-gold)" }}>
                {locale === "vi" ? "BÀI ĐƯỢC GIAO" : "ASSIGNED TRAINING"}
              </span>
              {assignments.length === 0 ? (
                <p style={{ color: "var(--sr-ink-2)", margin: 0 }}>No pending assignments.</p>
              ) : (
                <div className="sr-register">
                  {assignments.map((a) => (
                    <div key={a.id} className="sr-register-row" style={{ gridTemplateColumns: "1fr auto" }}>
                      <div>
                        <div style={{ fontWeight: 600 }}>{locale === "vi" ? a.title_vi : a.title_en}</div>
                        <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
                          <span className={`sr-badge ${a.status === "completed" ? "sr-badge-ok" : "sr-badge-gold"}`}>{a.status}</span>
                          {a.is_transfer_case === 1 && <span className="sr-badge sr-badge-info">Transfer case</span>}
                        </div>
                      </div>
                      <Link href={`/simulate/${a.scenario_slug}?assignment=${a.id}`} className="sr-btn-secondary" style={{ minHeight: 38, padding: "6px 14px" }}>
                        {locale === "vi" ? "Bắt đầu" : "Start"} <ArrowUpRight size={13} />
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="sr-surface" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <span className="sr-mono" style={{ fontSize: 11.5, color: "var(--sr-gold)", display: "inline-flex", alignItems: "center", gap: 6 }}>
                <Bell size={13} aria-hidden="true" /> {locale === "vi" ? "THÔNG BÁO" : "NOTIFICATIONS"}
              </span>
              {notifications.length === 0 ? (
                <p style={{ color: "var(--sr-ink-2)", margin: 0 }}>All caught up.</p>
              ) : (
                notifications.map((n) => (
                  <div key={n.id} className="sr-record-slip">
                    <strong>{locale === "vi" ? n.title_vi : n.title_en}</strong>
                    <span style={{ color: "var(--sr-ink-2)", fontSize: 13 }}>{locale === "vi" ? n.body_vi : n.body_en}</span>
                  </div>
                ))
              )}
            </section>
          </div>
        )}

        {/* Recent Saved Sessions */}
        {user && sessions.length > 0 && (
          <section>
            <h2 className="sr-h2" style={{ marginBottom: 14 }}>
              {locale === "vi" ? "Lịch sử luyện tập & tua lại" : "Recent sessions & replays"}
            </h2>
            <div className="sr-register">
              {sessions.map((ss) => (
                <div key={ss.id} className="sr-register-row" style={{ gridTemplateColumns: "1fr auto auto auto" }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{locale === "vi" ? ss.title_vi : ss.title_en}</div>
                    <span className="sr-mono" style={{ fontSize: 11.5, color: "var(--sr-ink-3)" }}>
                      {ss.take_count} {ss.take_count === 1 ? "take" : "takes"} {ss.is_demo_session ? "· synthetic sample" : ""}
                    </span>
                  </div>
                  <span className={`sr-badge ${ss.latest_review_flag ? "sr-badge-err" : ss.status === "completed" ? "sr-badge-ok" : "sr-badge-info"}`}>
                    {ss.latest_review_flag ? "Review flag" : ss.status}
                  </span>
                  <span className="sr-mono" style={{ fontSize: 14, minWidth: 64, textAlign: "right" }}>
                    {ss.best_score !== null ? `${ss.best_score}/100` : "—"}
                  </span>
                  <Link href={`/simulate/${ss.scenario_slug}`} className="sr-btn-ghost" style={{ minHeight: 36 }}>
                    <RotateCcw size={14} aria-hidden="true" /> Open
                  </Link>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Playable Scenario Library (All 12 scenarios live!) */}
        <section>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 8, marginBottom: 18 }}>
            <h2 className="sr-h2">
              {locale === "vi" ? `Tình huống đang mở (${scenarios.length})` : `Playable scenarios (${scenarios.length})`}
            </h2>
            <span className="sr-mono" style={{ fontSize: 12, color: "var(--sr-gold)" }}>
              {locale === "vi" ? "TẤT CẢ ĐÃ SẴN SÀNG THỰC HÀNH" : "ALL BRANCHING GRAPHS LIVE"}
            </span>
          </div>
          {loading ? (
            <p className="sr-mono">{t("loading")}</p>
          ) : (
            <div className="sr-grid-3">
              {scenarios.map((sc) => (
                <article key={sc.id} className="sr-surface" style={{ padding: 0, overflow: "hidden", display: "flex", flexDirection: "column" }}>
                  <div style={{ position: "relative", aspectRatio: "16/9" }}>
                    <img src={sc.scene_image} alt={sc.guest_name} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "72% 28%" }} />
                    <span className="sr-badge sr-badge-gold" style={{ position: "absolute", top: 10, left: 10, background: "rgba(7,19,24,0.85)" }}>
                      {sc.policy_code ?? "Custom"} · {sc.difficulty}
                    </span>
                  </div>
                  <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 8, flex: 1 }}>
                    <div className="sr-mono" style={{ fontSize: 11, color: "var(--sr-ink-3)" }}>
                      {sc.simulated_time} · {sc.duration_min} min · {sc.guest_name}
                    </div>
                    <h3 className="sr-h3">{locale === "vi" ? sc.title_vi : sc.title_en}</h3>
                    <p style={{ margin: 0, fontSize: 13.5, color: "var(--sr-ink-2)", flex: 1 }}>
                      {locale === "vi" ? sc.description_vi : sc.description_en}
                    </p>
                    <div style={{ display: "flex", gap: 8, paddingTop: 6 }}>
                      <Link href={`/simulate/${sc.slug}`} className="sr-btn-primary" style={{ minHeight: 40, padding: "8px 16px", fontSize: 13.5, flex: 1 }}>
                        {locale === "vi" ? "Luyện tập" : "Practice"}
                      </Link>
                      {sc.slug === "missing-booking" && (
                        <Link href={`/simulate/${sc.slug}?variant=unknown_reservation`} className="sr-btn-secondary" style={{ minHeight: 40, padding: "8px 12px", fontSize: 12 }}>
                          Path D
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
      <SiteChromeFooter />
    </div>
  );
}
