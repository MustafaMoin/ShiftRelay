"use client";

import React, { useEffect, useRef, useState } from "react";
import { RotateCcw, X, AlertTriangle, CheckCircle2 } from "lucide-react";
import type { AttemptDetail } from "@/modules/replay/service";
import { ArrowUpRight } from "@/components/brand/Brand";
import { useLocale } from "@/components/providers/LocaleContext";

export function EvidenceReceipt({
  attempt,
  isPrimaryGold,
  policyCode,
  onOpenLog,
}: {
  attempt: AttemptDetail;
  isPrimaryGold: boolean;
  policyCode: string;
  onOpenLog: () => void;
}) {
  const { locale, t } = useLocale();
  const evalData = attempt.evaluation;
  const isFlagged = Boolean(attempt.reviewRequired || evalData?.reviewRequired);
  const score = evalData?.totalScore ?? attempt.totalScore ?? 0;
  const maxScore = evalData?.maxScore ?? attempt.maxScore ?? 100;
  const outcomeLabel =
    locale === "vi"
      ? attempt.outcomeLabelVi || (isFlagged ? t("reviewRequired") : t("roomConfirmed"))
      : attempt.outcomeLabelEn || (isFlagged ? t("reviewRequired") : t("roomConfirmed"));

  return (
    <section
      className={`sr-receipt ${isFlagged ? "is-flagged" : isPrimaryGold ? "is-gold" : ""}`}
      data-testid={`receipt-take-${attempt.takeNumber}`}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span className="sr-mono" style={{ fontSize: 11.5, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--sr-ink-2)" }}>
          {locale === "vi" ? `LƯỢT ${attempt.takeNumber}` : `TAKE ${attempt.takeNumber}`} / {outcomeLabel}
        </span>
        {isFlagged ? (
          <span className="sr-badge sr-badge-err">
            <AlertTriangle size={12} aria-hidden="true" /> {locale === "vi" ? "Cờ xem xét" : "Review flag"}
          </span>
        ) : (
          <span className="sr-badge sr-badge-ok">
            <CheckCircle2 size={12} aria-hidden="true" /> {locale === "vi" ? "Đạt chuẩn" : "Compliant"}
          </span>
        )}
      </div>

      <div style={{ display: "flex", alignItems: "baseline", gap: 8, margin: "4px 0 6px" }}>
        <b className="sr-receipt-score" data-testid="receipt-score">
          {score}
        </b>
        <span className="sr-mono" style={{ color: "var(--sr-ink-2)", fontSize: 15 }}>
          / {maxScore}
        </span>
        {attempt.parentAttemptId && (
          <span className="sr-badge sr-badge-info" style={{ marginLeft: "auto" }}>
            {locale === "vi"
              ? `Rẽ nhánh từ bước ${(attempt.forkDecisionIndex ?? 0) + 1}`
              : `Forked @ step ${(attempt.forkDecisionIndex ?? 0) + 1}`}
          </span>
        )}
      </div>

      <div>
        {(evalData?.categories ?? []).map((cat) => (
          <div key={cat.categoryKey} className="sr-receipt-row" title={locale === "vi" ? cat.explanationVi : cat.explanationEn}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <span>{locale === "vi" ? cat.labelVi : cat.labelEn}</span>
              {cat.status === "flagged" && (
                <span className="sr-badge sr-badge-err" style={{ fontSize: 10, padding: "2px 6px" }}>
                  {cat.ruleCode}
                </span>
              )}
            </span>
            <strong style={{ color: cat.status === "flagged" ? "var(--sr-err)" : cat.status === "missed" ? "var(--sr-ink-3)" : "var(--sr-ink)" }}>
              {cat.earnedPoints} / {cat.maxPoints}
            </strong>
          </div>
        ))}
      </div>

      <p style={{ margin: "6px 0 2px", fontSize: 14, color: "var(--sr-ink-2)", lineHeight: 1.55 }}>
        <strong className="sr-mono" style={{ color: "var(--sr-gold)", fontSize: 12.5 }}>{policyCode}</strong>
        {" · "}
        {(locale === "vi" ? evalData?.summaryVi : evalData?.summaryEn)?.replace(/^§[\d.]+\s*·\s*/, "")}
      </p>

      {isFlagged && (
        <div className="sr-mono" style={{ fontSize: 11.5, color: "var(--sr-ink-3)" }}>
          {locale === "vi"
            ? "Đã ghi nhận cờ xem xét · 0 USD đã chuyển."
            : "Supervisor review flag recorded · $0.00 moved."}
        </div>
      )}

      <div style={{ marginTop: "auto", paddingTop: 10 }}>
        <button
          type="button"
          className="sr-btn-ghost"
          onClick={onOpenLog}
          data-testid={`view-decisions-${attempt.takeNumber}`}
        >
          <span>{t("viewDecisions")}</span>
        </button>
      </div>
    </section>
  );
}

export function ComparisonView({
  attempts,
  policyCode,
  onReplayOpening,
  onForkDecision,
  onClearPractice,
  isBusy,
}: {
  attempts: AttemptDetail[];
  policyCode: string;
  onReplayOpening: () => void;
  onForkDecision: (parentAttemptId: string, decisionIndex: number) => void;
  onClearPractice?: () => void;
  isBusy: boolean;
}) {
  const { locale, t } = useLocale();
  const completed = attempts.filter((a) => a.status === "completed");
  const [leftId, setLeftId] = useState<string>(completed[0]?.id ?? "");
  const [rightId, setRightId] = useState<string>(
    completed.length > 1 ? completed.at(-1)!.id : ""
  );
  const [logAttempt, setLogAttempt] = useState<AttemptDetail | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const logDlgRef = useRef<HTMLDialogElement>(null);
  const histDlgRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (completed.length > 0 && !completed.some((a) => a.id === leftId)) {
      setLeftId(completed[0]!.id);
    }
    if (completed.length > 1) {
      const latest = completed.at(-1)!;
      if (!rightId || rightId === leftId || !completed.some((a) => a.id === rightId)) {
        setRightId(latest.id);
      }
    }
  }, [completed, leftId, rightId]);

  useEffect(() => {
    const d = logDlgRef.current;
    if (!d) return;
    if (logAttempt && !d.open) d.showModal();
    else if (!logAttempt && d.open) d.close();
  }, [logAttempt]);

  useEffect(() => {
    const d = histDlgRef.current;
    if (!d) return;
    if (historyOpen && !d.open) d.showModal();
    else if (!historyOpen && d.open) d.close();
  }, [historyOpen]);

  const leftAttempt = completed.find((a) => a.id === leftId) ?? completed[0];
  const rightAttempt = completed.length > 1
    ? completed.find((a) => a.id === rightId && a.id !== leftAttempt?.id) ?? completed.at(-1)
    : undefined;

  const delta =
    leftAttempt && rightAttempt
      ? (rightAttempt.totalScore ?? 0) - (leftAttempt.totalScore ?? 0)
      : null;

  // Locate exact first divergent trainee decision between left and right
  let divergentText: string | null = null;
  if (leftAttempt && rightAttempt) {
    const lTurns = leftAttempt.events.filter((e) => e.actorRole === "trainee" && e.eventType === "turn");
    const rTurns = rightAttempt.events.filter((e) => e.actorRole === "trainee" && e.eventType === "turn");
    const maxLen = Math.max(lTurns.length, rTurns.length);
    for (let i = 0; i < maxLen; i++) {
      const l = lTurns[i];
      const r = rTurns[i];
      if (!l || !r || l.actionKey !== r.actionKey) {
        divergentText =
          locale === "vi"
            ? `Điểm rẽ nhánh tại quyết định #${i + 1}: "${l?.textVi ?? "—"}" so với "${r?.textVi ?? "—"}"`
            : `Diverged at decision #${i + 1}: "${l?.textEn ?? "—"}" vs. "${r?.textEn ?? "—"}"`;
        break;
      }
    }
    if (!divergentText) {
      divergentText =
        locale === "vi"
          ? "Hai lượt này chọn cùng một chuỗi quyết định."
          : "Both takes followed the exact same sequence of choices.";
    }
  }

  const traineeTurnsFor = (att: AttemptDetail) =>
    att.events.filter((e) => e.actorRole === "trainee" && e.eventType === "turn");

  return (
    <div style={{ padding: "clamp(24px, 4svh, 48px) var(--sr-pad)", maxWidth: 1320, margin: "0 auto", width: "100%" }}>
      <span className="sr-kicker">{t("nightLedger")}</span>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", flexWrap: "wrap", gap: 16, margin: "14px 0 22px" }}>
        <h2 className="sr-h1">
          {completed.length > 1 ? (
            locale === "vi" ? (
              <>Cùng một khách. <em className="sr-serif-italic">Hai lựa chọn.</em></>
            ) : (
              <>Compare <em className="sr-serif-italic">your takes.</em></>
            )
          ) : locale === "vi" ? (
            <em className="sr-serif-italic">Kết quả ca trực.</em>
          ) : (
            <>Your shift, <em className="sr-serif-italic">on record.</em></>
          )}
        </h2>

        {delta !== null && (
          <span className={`sr-badge ${delta > 0 ? "sr-badge-ok" : delta < 0 ? "sr-badge-err" : "sr-badge-gold"}`} style={{ fontSize: 13, padding: "6px 14px" }}>
            {delta > 0 ? `+${delta}` : delta} {locale === "vi" ? "điểm khác biệt" : "pts delta"}
          </span>
        )}
      </div>

      {completed.length > 2 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 14, marginBottom: 18 }}>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13 }}>
            <span>{locale === "vi" ? "Cột trái:" : "Compare A:"}</span>
            <select className="sr-select" style={{ width: "auto", minHeight: 38, padding: "4px 10px" }} value={leftId} onChange={(e) => setLeftId(e.target.value)}>
              {completed.map((a) => (
                <option key={a.id} value={a.id}>
                  Take {a.takeNumber} ({a.totalScore ?? 0}/100)
                </option>
              ))}
            </select>
          </label>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13 }}>
            <span>{locale === "vi" ? "Cột phải:" : "Compare B:"}</span>
            <select className="sr-select" style={{ width: "auto", minHeight: 38, padding: "4px 10px" }} value={rightId} onChange={(e) => setRightId(e.target.value)}>
              {completed.map((a) => (
                <option key={a.id} value={a.id}>
                  Take {a.takeNumber} ({a.totalScore ?? 0}/100)
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {divergentText && (
        <div className="sr-record-slip" style={{ marginBottom: 18, borderColor: "var(--sr-gold-border)" }}>
          <span className="sr-mono" style={{ fontSize: 11, color: "var(--sr-gold)" }}>
            {locale === "vi" ? "ĐIỂM RẼ NHÁNH" : "DIVERGENT MOMENT"}
          </span>
          <span style={{ fontSize: 13.5 }}>{divergentText}</span>
        </div>
      )}

      <div className={rightAttempt ? "sr-receipt-pair" : ""}>
        {leftAttempt && (
          <EvidenceReceipt
            attempt={leftAttempt}
            isPrimaryGold={!rightAttempt || (leftAttempt.totalScore ?? 0) >= (rightAttempt.totalScore ?? 0)}
            policyCode={policyCode}
            onOpenLog={() => setLogAttempt(leftAttempt)}
          />
        )}
        {rightAttempt && (
          <EvidenceReceipt
            attempt={rightAttempt}
            isPrimaryGold={(rightAttempt.totalScore ?? 0) >= (leftAttempt?.totalScore ?? 0)}
            policyCode={policyCode}
            onOpenLog={() => setLogAttempt(rightAttempt)}
          />
        )}
      </div>

      <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "14px 24px", marginTop: 24 }}>
        <button type="button" className="sr-btn-primary" onClick={onReplayOpening} disabled={isBusy} data-testid="replay-opening-btn">
          <span>{t("replayOpening")}</span>
          <ArrowUpRight size={16} />
        </button>
        <button type="button" className="sr-btn-ghost" onClick={() => setHistoryOpen(true)} data-testid="all-takes-btn">
          {t("allTakes")} ({completed.length})
        </button>
        {onClearPractice && (
          <button type="button" className="sr-btn-ghost" onClick={() => setConfirmClear(true)}>
            {t("clearPractice")}
          </button>
        )}
      </div>

      <p style={{ marginTop: 18, fontSize: 12.5, color: "var(--sr-ink-3)", maxWidth: "70ch" }}>
        {t("formativeNotice")}
      </p>

      {/* Decision Log & Fork Drawer */}
      <dialog
        ref={logDlgRef}
        className="sr-dialog"
        aria-labelledby="decision-log-title"
        onCancel={(e) => {
          e.preventDefault();
          setLogAttempt(null);
        }}
        onClick={(e) => {
          if (e.target === logDlgRef.current) setLogAttempt(null);
        }}
      >
        {logAttempt && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <span className="sr-badge sr-badge-gold">
                {locale === "vi" ? `Lượt ${logAttempt.takeNumber}` : `Take ${logAttempt.takeNumber}`} · {logAttempt.totalScore ?? 0}/100
              </span>
              <button type="button" className="sr-btn-secondary" style={{ padding: "8px 14px" }} onClick={() => setLogAttempt(null)}>
                {t("close")} <X size={16} aria-hidden="true" />
              </button>
            </div>
            <h3 id="decision-log-title" className="sr-h2" style={{ marginBottom: 14 }}>
              {locale === "vi" ? "Quyết định" : "Decisions"}
            </h3>
            <p style={{ margin: "0 0 18px", fontSize: 13.5, color: "var(--sr-ink-2)" }}>
              {locale === "vi"
                ? "Chọn bất kỳ quyết định nào để tua lại đúng thời điểm trước đó. Lượt gốc vẫn được giữ nguyên."
                : "Rewind to just before any trainee decision. Your prior take stays intact and policy versions remain pinned."}
            </p>
            <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 14 }}>
              {traineeTurnsFor(logAttempt).map((turn, idx) => (
                <li
                  key={turn.id}
                  style={{
                    padding: "14px 16px",
                    borderRadius: "var(--sr-r-sm)",
                    border: "1px solid var(--sr-rule)",
                    background: "var(--sr-surface)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <span className="sr-mono" style={{ fontSize: 11.5, color: "var(--sr-gold)" }}>
                      STEP {idx + 1} · {turn.policyRuleRef ?? policyCode}
                    </span>
                    <span className="sr-mono" style={{ fontSize: 11, color: "var(--sr-ink-3)" }}>
                      {turn.aiProvider}
                    </span>
                  </div>
                  <div style={{ fontWeight: 600, fontSize: 14.5 }}>
                    {locale === "vi" ? turn.textVi : turn.textEn}
                  </div>
                  <div>
                    <button
                      type="button"
                      className="sr-btn-ghost"
                      style={{ minHeight: 36, fontSize: 13 }}
                      data-testid={`fork-btn-${idx}`}
                      onClick={() => {
                        const attId = logAttempt.id;
                        setLogAttempt(null);
                        onForkDecision(attId, idx);
                      }}
                    >
                      <RotateCcw size={14} aria-hidden="true" />
                      <span>{t("replayFromHere")}</span>
                    </button>
                  </div>
                </li>
              ))}
            </ol>
          </>
        )}
      </dialog>

      {/* All Takes Drawer */}
      <dialog
        ref={histDlgRef}
        className="sr-dialog"
        aria-labelledby="all-takes-title"
        onCancel={(e) => {
          e.preventDefault();
          setHistoryOpen(false);
        }}
        onClick={(e) => {
          if (e.target === histDlgRef.current) setHistoryOpen(false);
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <span className="sr-badge sr-badge-gold">{completed.length} {locale === "vi" ? "lượt hoàn thành" : "recorded takes"}</span>
          <button type="button" className="sr-btn-secondary" style={{ padding: "8px 14px" }} onClick={() => setHistoryOpen(false)}>
            {t("close")} <X size={16} aria-hidden="true" />
          </button>
        </div>
        <h3 id="all-takes-title" className="sr-h2" style={{ marginBottom: 16 }}>{t("allTakes")}</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {completed.map((a) => (
            <button
              key={a.id}
              type="button"
              className="sr-choice"
              onClick={() => {
                setHistoryOpen(false);
                setLogAttempt(a);
              }}
            >
              <span>
                <strong>Take {a.takeNumber}</strong> · {a.totalScore ?? 0}/100
                {a.reviewRequired ? " · REVIEW FLAG" : ""}
              </span>
              <ArrowUpRight size={15} />
            </button>
          ))}
        </div>
      </dialog>

      {confirmClear && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 80,
            background: "rgba(2,10,14,0.78)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <div className="sr-surface" style={{ maxWidth: 420, width: "100%", display: "flex", flexDirection: "column", gap: 16 }}>
            <h3 className="sr-h3">{t("eraseConfirm")}</h3>
            <p style={{ margin: 0, color: "var(--sr-ink-2)", fontSize: 14 }}>
              {locale === "vi"
                ? "Hành động này sẽ đặt lại phiên luyện tập mới trên trình duyệt này."
                : "This starts a clean isolated practice session. Saved database history for logged-in accounts remains intact."}
            </p>
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <button type="button" className="sr-btn-secondary" onClick={() => setConfirmClear(false)}>
                {t("cancel")}
              </button>
              <button
                type="button"
                className="sr-btn-danger"
                onClick={() => {
                  setConfirmClear(false);
                  onClearPractice?.();
                }}
              >
                {t("eraseAll")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
