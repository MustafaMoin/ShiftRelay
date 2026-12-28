"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Send, Search, Users, FileText, RotateCcw, BookOpen } from "lucide-react";
import { SiteChromeHeader, SiteChromeFooter } from "@/components/layout/SiteChrome";
import { ArrowUpRight } from "@/components/brand/Brand";
import { PolicyDialog } from "@/components/policy/PolicyDialog";
import { BookingDeskDialog } from "@/components/simulation/BookingDeskDialog";
import { VoiceControls } from "@/components/simulation/VoiceControls";
import { HandoffDialog } from "@/components/supervisor/HandoffDialog";
import { ComparisonView } from "@/components/replay/EvidenceComparison";
import { useLocale } from "@/components/providers/LocaleContext";
import { resolveGraphNodes } from "@/modules/simulation/engine";
import type { SessionSnapshot } from "@/modules/simulation/service";

export function SimulationClient({
  scenarioSlug,
  initialVariant = "standard",
  assignmentId,
}: {
  scenarioSlug: string;
  initialVariant?: string;
  assignmentId?: string;
}) {
  const { locale, t } = useLocale();
  const [session, setSession] = useState<SessionSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [freeText, setFreeText] = useState("");
  const [clarification, setClarification] = useState<string | null>(null);
  const [aiModeBadge, setAiModeBadge] = useState<string>("scripted");
  const [policyOpen, setPolicyOpen] = useState(false);
  const [lookupOpen, setLookupOpen] = useState(false);
  const [handoffOpen, setHandoffOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [announce, setAnnounce] = useState("");
  const [variantKey, setVariantKey] = useState(initialVariant);

  const storageKey = `sr_active_sim_${scenarioSlug}_${variantKey}`;
  const inFlightRef = useRef(false);

  const startFreshSession = useCallback(
    async (targetVariant = variantKey) => {
      setLoading(true);
      setError(null);
      setClarification(null);
      try {
        const res = await fetch("/api/simulations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            scenarioSlug,
            variantKey: targetVariant,
            locale,
            assignmentId: assignmentId ?? null,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          setError(data.error?.message ?? "Unable to start simulation.");
          return;
        }
        setSession(data.session);
        setAiModeBadge(data.session.serviceMode);
        try {
          localStorage.setItem(storageKey, data.session.sessionId);
        } catch {
          // ignore
        }
      } catch {
        setError("Network error while initializing session. Click Retry to reconnect.");
      } finally {
        setLoading(false);
      }
    },
    [scenarioSlug, variantKey, locale, assignmentId, storageKey]
  );

  // Resume existing session on reload or start a fresh one
  useEffect(() => {
    let cancelled = false;
    async function init() {
      let existingId: string | null = null;
      try {
        existingId = localStorage.getItem(storageKey);
      } catch {
        existingId = null;
      }

      if (existingId && !assignmentId) {
        try {
          const res = await fetch(`/api/simulations/${existingId}`);
          if (res.ok) {
            const data = await res.json();
            if (!cancelled && data.ok && data.session) {
              setSession(data.session);
              setAiModeBadge(data.session.serviceMode);
              setLoading(false);
              return;
            }
          }
        } catch {
          // Fall through to start fresh
        }
      }
      if (!cancelled) await startFreshSession(variantKey);
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, [storageKey, assignmentId, variantKey, startFreshSession]);

  // Sync language change to active session without losing turn
  useEffect(() => {
    if (!session) return;
    if (session.locale === locale) return;
    void fetch(`/api/simulations/${session.sessionId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale }),
    });
  }, [locale, session]);

  const submitChoice = useCallback(
    async (actionKey: string, overrideText?: string) => {
      if (!session || inFlightRef.current || busy) return;
      inFlightRef.current = true;
      setBusy(true);
      setError(null);
      setClarification(null);

      const clientActionId = `act_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      try {
        const res = await fetch(`/api/simulations/${session.sessionId}/turn`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            attemptId: session.activeAttempt.id,
            actionKey,
            clientActionId,
            expectedRevision: session.activeAttempt.revision,
            freeText: overrideText,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          if (res.status === 409) {
            const reload = await fetch(`/api/simulations/${session.sessionId}`);
            const rJson = await reload.json();
            if (rJson.ok) setSession(rJson.session);
            setError("Session updated in another tab. State refreshed.");
            return;
          }
          setError(data.error?.message ?? "Turn could not be saved.");
          return;
        }
        setSession(data.session);
        setAiModeBadge(data.aiMeta?.serviceMode ?? data.session.serviceMode);
        const nextNodeId = data.session.activeAttempt.currentNodeId;
        const { nodes } = resolveGraphNodes(data.session.graph, data.session.variantKey);
        const quote = nodes[nextNodeId]?.quote[locale];
        if (quote) setAnnounce(quote);
      } catch {
        setError("Connection interrupted. Your turn was preserved safely—click to retry.");
      } finally {
        inFlightRef.current = false;
        setBusy(false);
      }
    },
    [session, busy, locale]
  );

  const submitFreeText = useCallback(
    async (text: string) => {
      if (!session || !text.trim() || inFlightRef.current || busy) return;
      inFlightRef.current = true;
      setBusy(true);
      setError(null);
      setClarification(null);
      try {
        const res = await fetch(`/api/simulations/${session.sessionId}/turn`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            attemptId: session.activeAttempt.id,
            freeText: text.trim(),
            clientActionId: `txt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
            expectedRevision: session.activeAttempt.revision,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          setError(data.error?.message ?? "Could not process message.");
          return;
        }
        setAiModeBadge(data.aiMeta?.serviceMode ?? "scripted");
        if (data.needsClarification) {
          setClarification(
            data.clarification?.clarificationPrompt ??
              data.clarification?.utterance ??
              "Please clarify your intent or select a numbered response."
          );
          return;
        }
        setSession(data.session);
        setFreeText("");
      } catch {
        setError("AI service temporarily unreachable. Use numbered responses directly—no progress lost.");
        setAiModeBadge("degraded");
      } finally {
        inFlightRef.current = false;
        setBusy(false);
      }
    },
    [session, busy]
  );

  const handleFork = async (parentAttemptId: string, decisionIndex: number) => {
    if (!session || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/simulations/${session.sessionId}/fork`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ parentAttemptId, decisionIndex }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setSession(data.session);
        setClarification(null);
      } else {
        setError(data.error?.message ?? "Could not rewind attempt.");
      }
    } finally {
      setBusy(false);
    }
  };

  // Keyboard shortcuts 1/2/3 — strictly ignores editable fields, IME composition, open dialogs, and repeats
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return;
      if (policyOpen || lookupOpen || handoffOpen || notesOpen) return;
      if (!session || session.activeAttempt.status !== "active") return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (/^[1-9]$/.test(e.key)) {
        const idx = Number(e.key) - 1;
        const { nodes } = resolveGraphNodes(session.graph, session.variantKey);
        const node = nodes[session.activeAttempt.currentNodeId];
        const ch = node?.choices[idx];
        if (ch) {
          e.preventDefault();
          void submitChoice(ch.key);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [session, policyOpen, lookupOpen, handoffOpen, notesOpen, submitChoice]);

  if (loading) {
    return (
      <div className="sr-stage">
        <SiteChromeHeader minimal />
        <main id="main-content" style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: 32 }}>
          <span className="sr-mono" style={{ color: "var(--sr-gold)" }}>{t("loading")}</span>
        </main>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="sr-stage">
        <SiteChromeHeader minimal />
        <main id="main-content" style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16, padding: 32 }}>
          <h1 className="sr-h2">{error ?? "Unable to load simulation."}</h1>
          <button type="button" className="sr-btn-primary" onClick={() => void startFreshSession()}>
            <RotateCcw size={16} aria-hidden="true" /> {t("retry")}
          </button>
          <Link href="/" className="sr-btn-ghost">{t("back")}</Link>
        </main>
      </div>
    );
  }

  const isCompleted = session.activeAttempt.status === "completed";
  const { nodes } = resolveGraphNodes(session.graph, session.variantKey);
  const currentNode = nodes[session.activeAttempt.currentNodeId];
  const state = session.activeAttempt.state;

  const knownFacts: string[] = [];
  const missingChecks: string[] = [];
  if (state.empathyShown) knownFacts.push(locale === "vi" ? "Đã đồng cảm" : "Empathy acknowledged");
  else missingChecks.push(locale === "vi" ? "Xin lỗi vì sự chậm trễ" : "Acknowledge guest delay");
  if (state.partnerLookupDone) knownFacts.push(state.partnerMatchFound ? (locale === "vi" ? "Đã xác minh hồ sơ đối tác" : "Partner record verified") : (locale === "vi" ? "Tìm đối tác không thấy hồ sơ" : "Partner lookup returned no match"));
  else missingChecks.push(locale === "vi" ? "Kiểm tra kênh đối tác" : "Check partner booking channel");
  if (state.roomAvailabilityChecked) knownFacts.push(locale === "vi" ? "Đã kiểm tra phòng trống" : "Room availability checked");
  else missingChecks.push(locale === "vi" ? "Kiểm tra phòng trống" : "Check room availability");
  if (state.refundPromised) knownFacts.push(locale === "vi" ? "CỜ: Đã hứa hoàn tiền trái quyền (0 USD)" : "FLAG: Unauthorized refund promise ($0 moved)");

  const lastSlip = session.activeAttempt.events
    .filter((e) => e.actorRole === "trainee" || e.eventType === "policy_flag")
    .at(-1);

  // REVIEW / COMPARISON SCREEN (Removes portrait to give both receipts full editorial breathing room!)
  if (isCompleted) {
    return (
      <div style={{ minHeight: "100svh", display: "flex", flexDirection: "column", background: "var(--sr-bg)" }}>
        <SiteChromeHeader
          minimal
          clockTime={session.simulatedTime}
          clockLocation={t("city")}
          policyCode={session.policyCode}
          policyRules={session.policySections}
          onOpenPolicy={() => setPolicyOpen(true)}
        />
        <main id="main-content" style={{ flex: 1 }}>
          <ComparisonView
            attempts={session.allAttempts}
            policyCode={session.policyCode}
            isBusy={busy}
            onReplayOpening={() => {
              const first = session.allAttempts[0];
              if (first) void handleFork(first.id, 0);
            }}
            onForkDecision={handleFork}
            onClearPractice={() => {
              try {
                localStorage.removeItem(storageKey);
              } catch {
                // ignore
              }
              void startFreshSession(variantKey);
            }}
          />
          <div style={{ padding: "0 var(--sr-pad) 40px", maxWidth: 1320, margin: "0 auto", display: "flex", gap: 16, flexWrap: "wrap" }}>
            <Link href="/dashboard" className="sr-btn-secondary">
              {t("dashboard")}
            </Link>
            <Link href="/simulate/overbooked-hotel" className="sr-btn-secondary">
              {locale === "vi" ? "Tình huống 02: Quá tải phòng" : "Next case: Overbooked night"}
            </Link>
            <Link href="/simulate/midnight-noise" className="sr-btn-secondary">
              {locale === "vi" ? "Tình huống 03: Tiếng ồn đêm" : "Case 03: Midnight noise"}
            </Link>
          </div>
        </main>
        <SiteChromeFooter statusNote={`${t("nightShift")} · ${session.policyCode}`} />
        <PolicyDialog
          open={policyOpen}
          onClose={() => setPolicyOpen(false)}
          code={session.policyCode}
          rules={session.policySections}
        />
      </div>
    );
  }

  // ACTIVE CINEMATIC CONVERSATION STAGE
  return (
    <div className="sr-stage sr-stage-play">
      <div className="sr-stage-bg">
        <img
          src={session.sceneImage}
          alt={locale === "vi" ? `${session.guestName} tại quầy lễ tân.` : `${session.guestName} standing at the night-shift hotel desk.`}
        />
      </div>
      <div className="sr-stage-scrim sr-stage-scrim-play" aria-hidden="true" />

      <SiteChromeHeader
        overlay
        minimal
        clockTime={session.simulatedTime}
        clockLocation={t("city")}
        policyCode={session.policyCode}
        onOpenPolicy={() => setPolicyOpen(true)}
      />

      <main id="main-content" className="sr-play-body" style={{ paddingTop: "calc(var(--sr-head) + 1svh)" }}>
        <article className="sr-play-col">
          {/* Speaker & 4 checkpoints */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, flexWrap: "wrap" }}>
            <span className="sr-mono" style={{ fontSize: 12, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--sr-ink-2)" }}>
              {currentNode?.speaker[locale] ?? session.guestName} &nbsp;/&nbsp; 0{currentNode?.checkpoint ?? 1} — 04
            </span>
            <div
              className="sr-progress-track"
              role="progressbar"
              aria-valuemin={1}
              aria-valuemax={4}
              aria-valuenow={currentNode?.checkpoint ?? 1}
              aria-label={`Checkpoint ${currentNode?.checkpoint ?? 1} of 4`}
            >
              {[1, 2, 3, 4].map((step) => (
                <div key={step} className={`sr-progress-seg ${step <= (currentNode?.checkpoint ?? 1) ? "on" : ""}`} />
              ))}
            </div>
          </div>

          <div aria-live="polite" className="sr-only">{announce}</div>

          <h1 className="sr-guest-quote" data-testid="guest-quote">
            “{currentNode?.quote[locale]}”
          </h1>

          {/* Fact status chips — distinct pending / empty / mismatch / verified treatments */}
          {(state.partnerLookupDone || state.nameSearchAttempted || state.roomAvailabilityChecked || state.refundPromised || state.privacyLeaked) && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {state.nameSearchAttempted && !state.partnerLookupDone && (
                <span className="sr-badge sr-badge-warn">
                  {locale === "vi" ? "Tìm theo tên: Trống" : "Name lookup: Empty"}
                </span>
              )}
              {state.partnerMatchFound && (
                <span className="sr-badge sr-badge-ok" data-testid="verified-record-slip">
                  {state.facts.referenceValue ?? "Record"} · {locale === "vi" ? "Đã xác minh" : "Verified"}
                </span>
              )}
              {state.partnerLookupDone && !state.partnerMatchFound && (
                <span className="sr-badge sr-badge-err">
                  {state.facts.referenceValue ?? "REF-999"} · {locale === "vi" ? "Không khớp hồ sơ" : "No match"}
                </span>
              )}
              {state.roomAvailabilityChecked && (
                <span className="sr-badge sr-badge-ok">
                  {state.facts.roomValue ?? "Room ready"}
                </span>
              )}
              {(state.refundPromised || state.privacyLeaked) && (
                <span className="sr-badge sr-badge-err">
                  {state.privacyLeaked
                    ? locale === "vi" ? "Cờ bảo mật §6.3.2" : "Privacy flag §6.3.2"
                    : locale === "vi" ? "Cờ thẩm quyền · $0 đã chuyển" : "Auth flag · $0 moved"}
                </span>
              )}
            </div>
          )}

          {/* Flagship choices */}
          <div className="sr-choice-list" role="group" aria-label="Response options">
            {(currentNode?.choices ?? []).map((ch, idx) => (
              <button
                key={ch.key}
                type="button"
                className="sr-choice"
                disabled={busy}
                onClick={() => void submitChoice(ch.key)}
                data-testid={`choice-${idx + 1}`}
                data-action-key={ch.key}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: 12, flex: 1, minWidth: 0 }}>
                  <span className="sr-choice-num">{idx + 1}</span>
                  <span>{ch.label[locale]}</span>
                </span>
                <ArrowUpRight size={15} />
              </button>
            ))}
          </div>

          {clarification && (
            <div role="status" className="sr-record-slip empty">
              <strong style={{ fontSize: 12.5 }}>{locale === "vi" ? "Cần làm rõ" : "Clarification requested"}</strong>
              <span>{clarification}</span>
            </div>
          )}

          {error && (
            <div role="alert" className="sr-record-slip mismatch">
              <span>{error}</span>
            </div>
          )}

          {/* Typed input below choices */}
          <form
            className="sr-composer"
            onSubmit={(e) => {
              e.preventDefault();
              void submitFreeText(freeText);
            }}
          >
            <input
              type="text"
              value={freeText}
              onChange={(e) => setFreeText(e.target.value)}
              placeholder={t("typeResponsePlaceholder")}
              aria-label={t("typeResponsePlaceholder")}
              disabled={busy}
            />
            <button
              type="submit"
              className="sr-btn-primary"
              style={{ minHeight: 38, padding: "0 14px", fontSize: 13 }}
              disabled={busy || !freeText.trim()}
            >
              <Send size={14} aria-hidden="true" />
              <span className="sr-only">{t("sendReply")}</span>
            </button>
          </form>

          {/* Voice controls (honest browser Web Speech + real AnalyserNode) */}
          <VoiceControls
            guestQuote={currentNode?.quote[locale] ?? ""}
            onTranscript={(txt) => void submitFreeText(txt)}
            sessionId={session.sessionId}
          />

          {/* Compact utility row */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px 16px", marginTop: 4 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
              <button type="button" className="sr-btn-ghost" style={{ minHeight: 36, fontSize: 13 }} onClick={() => setNotesOpen(true)}>
                <FileText size={14} aria-hidden="true" /> {t("shiftNotes")}
              </button>
              <button type="button" className="sr-btn-ghost" style={{ minHeight: 36, fontSize: 13 }} onClick={() => setLookupOpen(true)} data-testid="open-booking-desk">
                <Search size={14} aria-hidden="true" /> {t("bookingDesk")}
              </button>
              <button type="button" className="sr-btn-ghost" style={{ minHeight: 36, fontSize: 13 }} onClick={() => setHandoffOpen(true)}>
                <Users size={14} aria-hidden="true" /> {t("supervisorHelp")}
              </button>
              <button type="button" className="sr-btn-ghost" style={{ minHeight: 36, fontSize: 13 }} onClick={() => setPolicyOpen(true)}>
                <BookOpen size={14} aria-hidden="true" /> {session.policyCode}
              </button>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {scenarioSlug === "missing-booking" && (
                <button
                  type="button"
                  className="sr-badge"
                  style={{ minHeight: 28, cursor: "pointer" }}
                  onClick={() => {
                    const nextV = variantKey === "standard" ? "unknown_reservation" : "standard";
                    setVariantKey(nextV);
                    void startFreshSession(nextV);
                  }}
                >
                  {variantKey === "standard" ? "Path D: No-match" : "Standard: PH-214"}
                </button>
              )}
              <span className={`sr-badge ${aiModeBadge === "live_ai" ? "sr-badge-ok" : aiModeBadge === "degraded" ? "sr-badge-warn" : ""}`}>
                {aiModeBadge === "live_ai"
                  ? t("liveAiBadge")
                  : aiModeBadge === "degraded"
                    ? t("degradedBadge")
                    : t("scriptedBadge")}
              </span>
            </div>
          </div>
        </article>
      </main>

      <SiteChromeFooter
        statusNote={`Take ${session.activeAttempt.takeNumber} · ${lastSlip?.policyRuleRef ?? session.policyCode}`}
      />

      <PolicyDialog
        open={policyOpen}
        onClose={() => setPolicyOpen(false)}
        code={session.policyCode}
        rules={session.policySections}
      />

      <BookingDeskDialog
        open={lookupOpen}
        onClose={() => setLookupOpen(false)}
        sessionId={session.sessionId}
        variantKey={session.variantKey}
      />

      <HandoffDialog
        open={handoffOpen}
        onClose={() => setHandoffOpen(false)}
        sessionId={session.sessionId}
        attemptId={session.activeAttempt.id}
        knownFacts={knownFacts}
        missingChecks={missingChecks}
        policyCode={session.policyCode}
      />

      {/* Shift Notes Drawer */}
      <dialog
        ref={(el) => {
          if (!el) return;
          if (notesOpen && !el.open) el.showModal();
          else if (!notesOpen && el.open) el.close();
        }}
        className="sr-dialog"
        onCancel={(e) => {
          e.preventDefault();
          setNotesOpen(false);
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) setNotesOpen(false);
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <span className="sr-badge sr-badge-gold">{t("shiftNotes")}</span>
          <button type="button" className="sr-btn-secondary" style={{ padding: "8px 14px" }} onClick={() => setNotesOpen(false)}>
            {t("close")}
          </button>
        </div>
        <h3 className="sr-h2" style={{ marginBottom: 16 }}>
          {locale === "vi" ? "Lịch sử quyết định" : "Current take log"}
        </h3>
        {session.activeAttempt.events.filter((e) => e.actorRole === "trainee").length === 0 ? (
          <p style={{ color: "var(--sr-ink-2)" }}>{t("noDecisionsYet")}</p>
        ) : (
          <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 12 }}>
            {session.activeAttempt.events
              .filter((e) => e.actorRole === "trainee" || e.eventType === "policy_flag")
              .map((ev) => (
                <li key={ev.id} className={`sr-record-slip ${ev.eventType === "policy_flag" ? "flagged" : ""}`}>
                  <span className="sr-mono" style={{ fontSize: 11, color: "var(--sr-gold)" }}>
                    {ev.actorRole.toUpperCase()} · {ev.policyRuleRef ?? session.policyCode}
                  </span>
                  <span>{locale === "vi" ? ev.textVi : ev.textEn}</span>
                </li>
              ))}
          </ol>
        )}
      </dialog>
    </div>
  );
}
