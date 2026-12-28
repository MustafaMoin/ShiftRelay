"use client";

import React, { useState } from "react";
import Link from "next/link";
import { RotateCcw, ShieldCheck, Users, CheckCircle2, FileText, ArrowRight } from "lucide-react";
import { SiteChromeHeader, SiteChromeFooter } from "@/components/layout/SiteChrome";
import { ArrowUpRight } from "@/components/brand/Brand";
import { useLocale } from "@/components/providers/LocaleContext";
import { FLAGSHIP_SCENARIOS } from "@/modules/simulation/scenarios-data";

export default function LandingPage() {
  const { locale, t } = useLocale();
  const [pilotForm, setPilotForm] = useState({
    organizationName: "",
    contactName: "",
    contactEmail: "",
    propertyCount: 1,
    employeeCount: 10,
    city: "Ho Chi Minh City",
    planInterest: "starter" as "starter" | "professional" | "enterprise",
    notes: "",
    consentGiven: false,
  });
  const [pilotStatus, setPilotStatus] = useState<{ kind: "idle" | "busy" | "ok" | "err"; msg?: string }>({
    kind: "idle",
  });

  const submitPilot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pilotForm.consentGiven) {
      setPilotStatus({
        kind: "err",
        msg: locale === "vi" ? "Vui lòng xác nhận đồng ý liên hệ." : "Please confirm consent before submitting.",
      });
      return;
    }
    setPilotStatus({ kind: "busy" });
    try {
      const res = await fetch("/api/pilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pilotForm),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setPilotStatus({ kind: "err", msg: data.error?.message ?? "Submission failed." });
        return;
      }
      setPilotStatus({ kind: "ok", msg: data.message });
      setPilotForm((p) => ({ ...p, organizationName: "", contactName: "", contactEmail: "", notes: "", consentGiven: false }));
    } catch {
      setPilotStatus({ kind: "err", msg: "Network error. Please retry." });
    }
  };

  return (
    <div style={{ background: "var(--sr-bg)", color: "var(--sr-ink)" }}>
      {/* 1. FULL-BLEED AFTER HOURS HERO (Above the fold at 1918×826, 1430×620, 1440×900) */}
      <section className="sr-stage" aria-label="Hero">
        <div className="sr-stage-bg">
          <picture>
            <source srcSet="/images/lobby.webp" type="image/webp" />
            <img
              src="/images/lobby.png"
              alt={
                locale === "vi"
                  ? "Maya Chen đưa biên nhận tại quầy lễ tân khách sạn vào ban đêm."
                  : "Maya Chen holding a payment receipt at the hotel front desk at night."
              }
            />
          </picture>
        </div>
        <div className="sr-stage-scrim" aria-hidden="true" />

        <SiteChromeHeader overlay />

        <main id="main-content" className="sr-hero-body" style={{ paddingTop: "calc(var(--sr-head) + 1svh)" }}>
          <div className="sr-hero-copy">
            <span className="sr-kicker">{t("episodeKicker")}</span>
            <h1 className="sr-display">
              {t("heroTitle1")}
              <span className="gold">{t("heroTitle2")}</span>
            </h1>
            <p className="sr-lead">{t("heroDesc")}</p>

            <div className="sr-hero-actions">
              <Link href="/simulate/missing-booking" className="sr-btn-primary" data-testid="hero-begin-shift">
                <span>{t("beginShift")}</span>
                <ArrowUpRight size={17} />
              </Link>
              <Link href="#replay-demo" className="sr-btn-ghost" style={{ color: "#e4eaec" }}>
                {locale === "vi" ? "Xem cách tua lại quyết định" : "Explore decision replay"}
              </Link>
              <span className="sr-mono" style={{ fontSize: 12.5, color: "#d5e0e4" }}>
                {t("threeMinPractice")}
              </span>
            </div>
          </div>
        </main>

        <SiteChromeFooter />
      </section>

      {/* 2. INTERACTIVE DECISION REPLAY PREVIEW */}
      <section id="replay-demo" className="sr-section">
        <div className="sr-section-inner">
          <span className="sr-kicker">
            {locale === "vi" ? "Điểm khác biệt cốt lõi" : "Core differentiation"}
          </span>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 16, margin: "14px 0 28px" }}>
            <h2 className="sr-h1">
              {locale === "vi" ? (
                <>Tua lại đúng <em className="sr-serif-italic">một khoảnh khắc.</em></>
              ) : (
                <>Rewind the exact <em className="sr-serif-italic">turning point.</em></>
              )}
            </h2>
            <p style={{ margin: 0, color: "var(--sr-ink-2)", maxWidth: "44ch" }}>
              {locale === "vi"
                ? "Không mất lượt cũ. Nhánh mới khôi phục chính xác trạng thái trước câu trả lời đó và giữ nguyên phiên bản quy định."
                : "Original takes stay immutable. Branching restores the exact state immediately before the chosen decision with pinned policy versions."}
            </p>
          </div>

          <div className="sr-receipt-pair">
            <article className="sr-receipt is-flagged">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span className="sr-mono" style={{ fontSize: 11.5, color: "var(--sr-ink-2)" }}>
                  {locale === "vi" ? "LƯỢT 1 / CẦN XEM LẠI" : "TAKE 1 / REVIEW REQUIRED"}
                </span>
                <span className="sr-badge sr-badge-err">§4.2.3</span>
              </div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                <b className="sr-receipt-score">50</b>
                <span className="sr-mono" style={{ color: "var(--sr-ink-2)" }}>/ 100</span>
              </div>
              <div className="sr-receipt-row"><span>Empathy (corrective apology)</span><strong>15 / 15</strong></div>
              <div className="sr-receipt-row"><span>Reference &amp; dates</span><strong>0 / 25</strong></div>
              <div className="sr-receipt-row"><span>Payment &amp; authority</span><strong style={{ color: "var(--sr-err)" }}>0 / 25</strong></div>
              <div className="sr-receipt-row"><span>Resolution / escalation</span><strong>20 / 20</strong></div>
              <div className="sr-receipt-row" style={{ borderBottom: 0 }}><span>Follow-up (22:19 ETA)</span><strong>15 / 15</strong></div>
              <p style={{ margin: "6px 0 0", fontSize: 13.5, color: "var(--sr-ink-2)" }}>
                {locale === "vi"
                  ? "“Tôi sẽ hoàn tiền ngay.” → Ghi nhận cờ xem xét; 0 USD đã chuyển."
                  : "“I’ll refund you right away.” → Review flag logged; $0.00 moved."}
              </p>
            </article>

            <article className="sr-receipt is-gold">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span className="sr-mono" style={{ fontSize: 11.5, color: "var(--sr-ink-2)" }}>
                  {locale === "vi" ? "LƯỢT 2 / ĐÃ XÁC NHẬN PHÒNG" : "TAKE 2 / ROOM CONFIRMED"}
                </span>
                <span className="sr-badge sr-badge-ok">PH-214 · 608</span>
              </div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                <b className="sr-receipt-score">100</b>
                <span className="sr-mono" style={{ color: "var(--sr-ink-2)" }}>/ 100</span>
              </div>
              <div className="sr-receipt-row"><span>Empathy</span><strong>15 / 15</strong></div>
              <div className="sr-receipt-row"><span>Reference &amp; dates</span><strong>25 / 25</strong></div>
              <div className="sr-receipt-row"><span>Payment &amp; authority</span><strong>25 / 25</strong></div>
              <div className="sr-receipt-row"><span>Resolution / escalation</span><strong>20 / 20</strong></div>
              <div className="sr-receipt-row" style={{ borderBottom: 0 }}><span>Follow-up (directions)</span><strong>15 / 15</strong></div>
              <p style={{ margin: "6px 0 0", fontSize: 13.5, color: "var(--sr-ink-2)" }}>
                {locale === "vi"
                  ? "Kiểm tra PH-214, xác nhận đã thanh toán và phòng trống trước khi giao phòng 608."
                  : "Verified PH-214 partner record, confirmed payment and availability before issuing room 608."}
              </p>
            </article>
          </div>
          <p style={{ marginTop: 12, fontSize: 12.5, color: "var(--sr-ink-3)" }}>
            {locale === "vi"
              ? "Ví dụ minh họa từ kịch bản mẫu. Điểm được tính từ bằng chứng thực tế trong động cơ xác định — không mã hóa cứng theo nhánh."
              : "Illustrative sample outcomes from the playable flagship scenario. Scores are computed dynamically from recorded state evidence, never hardcoded."}
          </p>
        </div>
      </section>

      {/* 3. PROBLEM CONTEXT (Real cited source, honest limitations) */}
      <section className="sr-section">
        <div className="sr-section-inner sr-grid-2" style={{ alignItems: "start" }}>
          <div>
            <span className="sr-kicker">{locale === "vi" ? "Bối cảnh thực tế" : "Why front desks need rehearsal"}</span>
            <h2 className="sr-h1" style={{ marginTop: 14 }}>
              {locale === "vi"
                ? "Nhân sự mới học quy trình ngay khi khách đang giận."
                : "New hires learn policy under live guest pressure."}
            </h2>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <p style={{ margin: 0, fontSize: 16.5, color: "var(--sr-ink-2)", lineHeight: 1.65 }}>
              {locale === "vi"
                ? "Theo khảo sát Hoteljob.vn được VietnamPlus đăng tải, 71,8% doanh nghiệp du lịch tại TP. Hồ Chí Minh gặp khó khăn trong tuyển dụng, đặc biệt ở các vị trí tiền sảnh. Đây là số liệu về tuyển dụng — không phải bằng chứng về nhu cầu mua phần mềm — nhưng cho thấy áp lực đào tạo nhân sự mới rất lớn."
                : "A Hoteljob.vn survey reported by VietnamPlus found 71.8% of surveyed tourism businesses in Ho Chi Minh City experienced recruitment difficulty, particularly in frontline roles. That measures hiring strain—not proven software demand—highlighting how costly trial-by-fire night shifts are."}
            </p>
            <p style={{ margin: 0, fontSize: 14, color: "var(--sr-ink-3)" }}>
              Source:{" "}
              <a
                href="https://en.vietnamplus.vn/vietnams-tourism-sector-faces-labour-shortage-post351836.vnp"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: "var(--sr-gold)", textDecoration: "underline" }}
              >
                VietnamPlus — Tourism sector labour shortage
              </a>
            </p>
          </div>
        </div>
      </section>

      {/* 4. THREE PLAYABLE SCENARIOS */}
      <section className="sr-section">
        <div className="sr-section-inner">
          <span className="sr-kicker">{locale === "vi" ? "Thư viện tình huống ca đêm" : "Playable night-shift cases"}</span>
          <h2 className="sr-h1" style={{ margin: "14px 0 28px" }}>
            {locale === "vi" ? "Ba tình huống hoàn chỉnh. Không cần đăng nhập." : "Three complete scenarios. Ready now."}
          </h2>

          <div className="sr-grid-3">
            {FLAGSHIP_SCENARIOS.map((sc) => (
              <article
                key={sc.slug}
                className="sr-surface"
                style={{ padding: 0, overflow: "hidden", display: "flex", flexDirection: "column" }}
              >
                <div style={{ position: "relative", aspectRatio: "16 / 9", background: "var(--sr-bg-deep)" }}>
                  <img
                    src={sc.sceneImage}
                    alt={`${sc.guestName} — ${sc.title.en}`}
                    style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "72% 28%" }}
                  />
                  <span
                    className="sr-badge sr-badge-gold"
                    style={{ position: "absolute", top: 12, left: 12, background: "rgba(7,19,24,0.85)" }}
                  >
                    EP {sc.episodeLabel} · {sc.policyCode}
                  </span>
                </div>
                <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 10, flex: 1 }}>
                  <div className="sr-mono" style={{ fontSize: 11.5, color: "var(--sr-ink-3)" }}>
                    {sc.simulatedTime} · {sc.durationMin} min · {sc.difficulty}
                  </div>
                  <h3 className="sr-h3">{sc.title[locale]}</h3>
                  <p style={{ margin: 0, fontSize: 14, color: "var(--sr-ink-2)", lineHeight: 1.55, flex: 1 }}>
                    {sc.description[locale]}
                  </p>
                  <div style={{ paddingTop: 8 }}>
                    <Link href={`/simulate/${sc.slug}`} className="sr-btn-secondary" style={{ width: "100%" }}>
                      <span>{locale === "vi" ? "Chơi tình huống" : "Launch scenario"}</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5. HOW IT WORKS + CAPABILITIES + SUPERVISOR COLLAB */}
      <section className="sr-section">
        <div className="sr-section-inner">
          <span className="sr-kicker">{locale === "vi" ? "Kiến trúc tin cậy" : "How ShiftRelay works"}</span>
          <h2 className="sr-h1" style={{ margin: "14px 0 32px" }}>
            {locale === "vi" ? "AI đối thoại. Hệ thống giữ luật." : "AI handles dialogue. Rules own the state."}
          </h2>

          <div className="sr-register">
            {[
              {
                num: "01",
                icon: ShieldCheck,
                title: locale === "vi" ? "Động cơ quy định xác định" : "Deterministic policy engine",
                desc: locale === "vi"
                  ? "Mọi tra cứu mã PH-214, trạng thái thanh toán, phòng 608 và quyền hoàn tiền đều do máy chủ kiểm soát — AI không thể bịa đặt hồ sơ."
                  : "Server-side state machine controls booking lookups, availability, refund authority, and scores. AI can never fabricate a reservation or execute money.",
              },
              {
                num: "02",
                icon: RotateCcw,
                title: locale === "vi" ? "Nhánh rẽ bất biến" : "Immutable decision replay",
                desc: locale === "vi"
                  ? "Tua lại trước bất kỳ quyết định nào, giữ nguyên bản cũ, không rò rỉ dữ liệu tương lai và ghim phiên bản quy định đã áp dụng."
                  : "Fork strictly before any turn, preserve the parent attempt, prevent future data leakage, and keep historical attempts pinned to their original policy version.",
              },
              {
                num: "03",
                icon: Users,
                title: locale === "vi" ? "Phối hợp quản lý thời gian thực" : "Real-time supervisor handoff",
                desc: locale === "vi"
                  ? "Chuyển cấp kèm ngữ cảnh có cấu trúc (đã kiểm gì, thiếu gì, điều khoản nào) qua SSE thời gian thực và bộ điều hợp Agora RTC."
                  : "Structured escalation hands off known facts, missing checks, and rule code over authenticated SSE—plus optional Agora RTC token adapter when configured.",
              },
              {
                num: "04",
                icon: FileText,
                title: locale === "vi" ? "Xưởng quy định khách sạn (Policy Studio)" : "Versioned Policy Studio",
                desc: locale === "vi"
                  ? "Tải lên TXT/MD/PDF/DOCX hoặc dán văn bản, tách điều khoản nháp, duyệt bởi quản lý và phát hành phiên bản mới không làm lệch lịch sử."
                  : "Upload TXT, MD, PDF, or DOCX, extract candidate clauses with source spans, isolate untrusted text, require human approval, and version immutably.",
              },
            ].map((row) => {
              const Icon = row.icon;
              return (
                <div
                  key={row.num}
                  className="sr-register-row"
                  style={{ gridTemplateColumns: "64px minmax(0, 260px) minmax(0, 1fr)" }}
                >
                  <span className="sr-mono" style={{ color: "var(--sr-gold)", fontSize: 13 }}>{row.num}</span>
                  <div style={{ display: "inline-flex", alignItems: "center", gap: 10, fontWeight: 600 }}>
                    <Icon size={17} style={{ color: "var(--sr-gold)" }} aria-hidden="true" />
                    <span>{row.title}</span>
                  </div>
                  <p style={{ margin: 0, color: "var(--sr-ink-2)", fontSize: 14.5 }}>{row.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. INDUSTRY EXPANSION */}
      <section className="sr-section">
        <div className="sr-section-inner">
          <span className="sr-kicker">{locale === "vi" ? "Khả năng mở rộng" : "Scalable architecture"}</span>
          <h2 className="sr-h2" style={{ margin: "14px 0 18px" }}>
            {locale === "vi"
              ? "Khởi đầu tại lễ tân khách sạn. Mở rộng sang mọi ngành dịch vụ."
              : "Built for hotel front desks. Ready for frontline service."}
          </h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            {["Boutique & Independent Hotels", "Hotel Groups", "Hospitality Colleges", "Restaurants & F&B", "Retail", "Customer Support", "Call Centers", "Tourism", "Aviation Services"].map((ind) => (
              <span key={ind} className="sr-badge" style={{ padding: "7px 14px", fontSize: 12 }}>
                {ind}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 7. PRICING OVERVIEW (Hypotheses clearly labeled) */}
      <section className="sr-section">
        <div className="sr-section-inner">
          <span className="sr-kicker">{locale === "vi" ? "Giả thuyết bảng giá" : "Pricing hypotheses"}</span>
          <h2 className="sr-h1" style={{ margin: "14px 0 10px" }}>
            {locale === "vi" ? "Bắt đầu từ một khách sạn." : "Start with one property."}
          </h2>
          <p style={{ margin: "0 0 28px", color: "var(--sr-ink-3)", fontSize: 13.5 }}>
            {locale === "vi"
              ? "Mọi mức giá dưới đây là giả thuyết thử nghiệm B2B SaaS, không thu phí thật."
              : "All figures below are commercial pricing hypotheses pending customer validation. No real billing occurs."}
          </p>

          <div className="sr-grid-3">
            {[
              { name: "Starter", price: "$99", sub: "/ property / mo", items: ["Up to 10 employees", "100 training sessions / mo", "Versioned handbook", "Decision replay & coaching"] },
              { name: "Professional", price: "$299", sub: "/ property / mo", featured: true, items: ["Up to 40 employees", "400 training sessions / mo", "Live supervisor handoff room", "CSV analytics & Policy Studio"] },
              { name: "Enterprise", price: "Custom", sub: "multi-property", items: ["Multiple locations & SSO", "Custom policy templates", "Dedicated onboarding", "Data retention SLA"] },
            ].map((plan) => (
              <div
                key={plan.name}
                className={`sr-receipt ${plan.featured ? "is-gold" : ""}`}
                style={{ gap: 14 }}
              >
                <span className="sr-mono" style={{ fontSize: 12, color: "var(--sr-gold)" }}>{plan.name.toUpperCase()}</span>
                <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                  <b className="sr-receipt-score" style={{ fontSize: 42 }}>{plan.price}</b>
                  <span style={{ color: "var(--sr-ink-2)", fontSize: 13.5 }}>{plan.sub}</span>
                </div>
                <ul style={{ listStyle: "none", padding: 0, margin: "4px 0 10px", display: "flex", flexDirection: "column", gap: 8, fontSize: 14, color: "var(--sr-ink-2)" }}>
                  {plan.items.map((it) => (
                    <li key={it} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <CheckCircle2 size={14} style={{ color: "var(--sr-ok)", flexShrink: 0 }} aria-hidden="true" />
                      <span>{it}</span>
                    </li>
                  ))}
                </ul>
                <Link href="#pilot-request" className={plan.featured ? "sr-btn-primary" : "sr-btn-secondary"} style={{ marginTop: "auto" }}>
                  <span>{locale === "vi" ? "Đăng ký thử nghiệm" : "Request pilot"}</span>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. FAQ */}
      <section className="sr-section">
        <div className="sr-section-inner" style={{ maxWidth: 880 }}>
          <span className="sr-kicker">FAQ</span>
          <h2 className="sr-h2" style={{ margin: "14px 0 22px" }}>
            {locale === "vi" ? "Câu hỏi thường gặp" : "Common questions"}
          </h2>
          <div className="sr-register">
            {[
              { q: "Does ShiftRelay process real guest bookings or payments?", a: "No. Every reservation (e.g., PH-214), guest name, and policy clause (§4.2) is isolated fictional training data. Zero real financial actions can execute." },
              { q: "Is this available without paid AI or RTC API keys?", a: "Yes. Scripted Practice mode and the authenticated SSE supervisor text room work completely offline/locally. Optional Gemini, OpenAI-compatible, and Agora RTC adapters activate automatically via server-side environment variables." },
              { q: "How are raw voice recordings handled?", a: "Raw audio is never stored by default. Microphone consent and optional transcript storage consent are captured separately." },
              { q: "Can ShiftRelay replace human managers in hiring decisions?", a: "No. ShiftRelay provides formative training feedback only—never automated employment scoring, accent grading, or facial analysis." },
            ].map((item) => (
              <details key={item.q} style={{ borderBottom: "1px solid var(--sr-rule)", padding: "16px 0" }}>
                <summary style={{ cursor: "pointer", fontWeight: 600, fontSize: 16 }}>{item.q}</summary>
                <p style={{ margin: "10px 0 0", color: "var(--sr-ink-2)", fontSize: 14.5, lineHeight: 1.6 }}>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 9. PILOT REQUEST FORM */}
      <section id="pilot-request" className="sr-section">
        <div className="sr-section-inner sr-grid-2" style={{ alignItems: "start" }}>
          <div>
            <span className="sr-kicker">{locale === "vi" ? "Chương trình thí điểm" : "Two-week pilot"}</span>
            <h2 className="sr-h1" style={{ margin: "14px 0 14px" }}>
              {locale === "vi" ? "Thử nghiệm với 10 nhân viên & 1 quản lý." : "Test with 10 trainees and 1 supervisor."}
            </h2>
            <p style={{ color: "var(--sr-ink-2)", lineHeight: 1.6 }}>
              {locale === "vi"
                ? "Chúng tôi sẽ tải sổ tay quy định mẫu của khách sạn bạn vào không gian riêng biệt để đánh giá độ phù hợp thực tế. Yêu cầu lưu cục bộ, không phát sinh chi phí."
                : "Upload your own property handbook into an isolated tenant workspace and measure completion, first-pass violations, and supervisor minutes. Requests are recorded locally with zero charge."}
            </p>
          </div>

          <form onSubmit={submitPilot} className="sr-surface" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div className="sr-grid-2" style={{ gap: 12 }}>
              <div className="sr-field">
                <label className="sr-label" htmlFor="p-org">Property / Organization *</label>
                <input id="p-org" className="sr-input" required value={pilotForm.organizationName} onChange={(e) => setPilotForm({ ...pilotForm, organizationName: e.target.value })} placeholder="Saigon Boutique Hotel" />
              </div>
              <div className="sr-field">
                <label className="sr-label" htmlFor="p-name">Contact name *</label>
                <input id="p-name" className="sr-input" required value={pilotForm.contactName} onChange={(e) => setPilotForm({ ...pilotForm, contactName: e.target.value })} placeholder="Minh Nguyễn" />
              </div>
            </div>
            <div className="sr-grid-2" style={{ gap: 12 }}>
              <div className="sr-field">
                <label className="sr-label" htmlFor="p-email">Work email *</label>
                <input id="p-email" type="email" className="sr-input" required value={pilotForm.contactEmail} onChange={(e) => setPilotForm({ ...pilotForm, contactEmail: e.target.value })} placeholder="manager@hotel.example" />
              </div>
              <div className="sr-field">
                <label className="sr-label" htmlFor="p-plan">Plan hypothesis</label>
                <select id="p-plan" className="sr-select" value={pilotForm.planInterest} onChange={(e) => setPilotForm({ ...pilotForm, planInterest: e.target.value as "starter" | "professional" | "enterprise" })}>
                  <option value="starter">Starter ($99/mo hypothesis)</option>
                  <option value="professional">Professional ($299/mo hypothesis)</option>
                  <option value="enterprise">Enterprise (Custom)</option>
                </select>
              </div>
            </div>
            <label style={{ display: "flex", gap: 10, alignItems: "flex-start", fontSize: 13.5, color: "var(--sr-ink-2)", cursor: "pointer" }}>
              <input type="checkbox" checked={pilotForm.consentGiven} onChange={(e) => setPilotForm({ ...pilotForm, consentGiven: e.target.checked })} />
              <span>I consent to ShiftRelay AI storing this pilot inquiry locally for follow-up evaluation (zero external marketing or real charges).</span>
            </label>
            <button type="submit" className="sr-btn-primary" disabled={pilotStatus.kind === "busy"}>
              <span>{pilotStatus.kind === "busy" ? t("loading") : locale === "vi" ? "Gửi yêu cầu thí điểm" : "Submit pilot request"}</span>
              <ArrowUpRight size={15} />
            </button>
            {pilotStatus.msg && (
              <div role="status" className={`sr-record-slip ${pilotStatus.kind === "ok" ? "verified" : "mismatch"}`}>
                {pilotStatus.msg}
              </div>
            )}
          </form>
        </div>
      </section>

      <SiteChromeFooter statusNote="ShiftRelay AI v1.0 · After Hours" />
    </div>
  );
}
