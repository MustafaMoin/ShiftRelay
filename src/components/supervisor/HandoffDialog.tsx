"use client";

import React, { useEffect, useRef, useState } from "react";
import { X, Send, Radio } from "lucide-react";
import { useLocale } from "@/components/providers/LocaleContext";

interface HandoffMsg {
  id?: string;
  seq: number;
  sender_role: string;
  body: string;
}

export function HandoffDialog({
  open,
  onClose,
  sessionId,
  attemptId,
  knownFacts,
  missingChecks,
  policyCode,
  onHandoffCreated,
}: {
  open: boolean;
  onClose: () => void;
  sessionId: string;
  attemptId: string;
  knownFacts: string[];
  missingChecks: string[];
  policyCode: string;
  onHandoffCreated?: (handoffId: string) => void;
}) {
  const { locale, t } = useLocale();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [handoffId, setHandoffId] = useState<string | null>(null);
  const [status, setStatus] = useState<string>("draft");
  const [note, setNote] = useState("");
  const [eta, setEta] = useState("22:19");
  const [mode, setMode] = useState<"scripted_solo" | "live_human">("scripted_solo");
  const [messages, setMessages] = useState<HandoffMsg[]>([]);
  const [replyText, setReplyText] = useState("");
  const [rtcNotice, setRtcNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) dlg.showModal();
    else if (!open && dlg.open) dlg.close();
  }, [open]);

  // Subscribe to SSE updates when a handoff room is open
  useEffect(() => {
    if (!handoffId || !open) return;
    const es = new EventSource(`/api/realtime/handoffs/${handoffId}`);
    es.onmessage = (ev) => {
      try {
        const data = JSON.parse(ev.data) as { type: string; payload?: { seq?: number; senderRole?: string; body?: string; status?: string } };
        if (data.type === "message" && data.payload?.body) {
          setMessages((prev) =>
            prev.some((m) => m.seq === data.payload?.seq)
              ? prev
              : [...prev, { seq: data.payload!.seq ?? prev.length + 1, sender_role: data.payload!.senderRole ?? "supervisor", body: data.payload!.body! }]
          );
        } else if (data.type === "status" && data.payload?.status) {
          setStatus(data.payload.status);
        } else if (data.type === "guidance" && data.payload?.status) {
          setStatus(data.payload.status);
        }
      } catch {
        // ignore keepalive
      }
    };
    return () => es.close();
  }, [handoffId, open]);

  const requestHandoff = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/handoffs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, attemptId, note, nextUpdateTime: eta, mode }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setHandoffId(data.handoffId);
        setStatus(data.status);
        onHandoffCreated?.(data.handoffId);
        const detail = await fetch(`/api/handoffs/${data.handoffId}?includeRtc=1`);
        const dJson = await detail.json();
        if (dJson.ok) {
          setMessages(dJson.messages ?? []);
          setRtcNotice(dJson.rtcGrant?.notice ?? null);
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const sendMsg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!handoffId || !replyText.trim()) return;
    const text = replyText.trim();
    setReplyText("");
    const res = await fetch(`/api/handoffs/${handoffId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "message", body: text }),
    });
    const data = await res.json();
    if (res.ok && data.ok) {
      setMessages((prev) =>
        prev.some((m) => m.seq === data.seq)
          ? prev
          : [...prev, { seq: data.seq, sender_role: "trainee", body: text }]
      );
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="sr-dialog"
      aria-labelledby="handoff-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
        <span className="sr-badge sr-badge-gold">
          {mode === "live_human"
            ? locale === "vi" ? "Quản lý trực tiếp" : "Live human room"
            : locale === "vi" ? "Quản lý mô phỏng" : "Scripted solo supervisor"}
        </span>
        <button type="button" className="sr-btn-secondary" style={{ padding: "8px 14px" }} onClick={onClose}>
          {t("close")} <X size={16} aria-hidden="true" />
        </button>
      </div>

      <h3 id="handoff-title" className="sr-h2" style={{ marginBottom: 12 }}>
        {locale === "vi" ? "Bàn giao cho quản lý" : "Supervisor handoff"}
      </h3>

      <div className="sr-record-slip" style={{ marginBottom: 16, gap: 8 }}>
        <div className="sr-mono" style={{ fontSize: 11.5, color: "var(--sr-gold)" }}>
          {policyCode} · {locale === "vi" ? "NGỮ CẢNH TỐI THIỂU" : "MINIMUM STRUCTURED CONTEXT"}
        </div>
        <div>
          <strong style={{ fontSize: 13 }}>{locale === "vi" ? "Đã kiểm tra:" : "Known facts:"}</strong>
          <ul style={{ margin: "4px 0 0", paddingLeft: 18, fontSize: 13, color: "var(--sr-ink-2)" }}>
            {knownFacts.length ? knownFacts.map((f, i) => <li key={i}>{f}</li>) : <li>{locale === "vi" ? "Chưa có dữ kiện" : "No checks completed yet"}</li>}
          </ul>
        </div>
        <div>
          <strong style={{ fontSize: 13 }}>{locale === "vi" ? "Còn thiếu:" : "Missing checks:"}</strong>
          <ul style={{ margin: "4px 0 0", paddingLeft: 18, fontSize: 13, color: "var(--sr-warn)" }}>
            {missingChecks.length ? missingChecks.map((f, i) => <li key={i}>{f}</li>) : <li>{locale === "vi" ? "Đầy đủ" : "All checks complete"}</li>}
          </ul>
        </div>
      </div>

      {!handoffId ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div className="sr-field">
            <label className="sr-label" htmlFor="handoff-mode">
              {locale === "vi" ? "Chế độ hỗ trợ" : "Collaboration mode"}
            </label>
            <select
              id="handoff-mode"
              className="sr-select"
              value={mode}
              onChange={(e) => setMode(e.target.value as "scripted_solo" | "live_human")}
            >
              <option value="scripted_solo">
                {locale === "vi" ? "Linh • Quản lý mô phỏng (luyện tập một mình)" : "Linh • Scripted supervisor (solo practice)"}
              </option>
              <option value="live_human">
                {locale === "vi" ? "Gửi vào hàng đợi quản lý trực tuyến" : "Queue for live human supervisor (/trainer)"}
              </option>
            </select>
          </div>
          <div className="sr-field">
            <label className="sr-label" htmlFor="handoff-eta">
              {locale === "vi" ? "Giờ hẹn báo lại cho khách" : "Next update time"}
            </label>
            <input id="handoff-eta" className="sr-input sr-mono" value={eta} onChange={(e) => setEta(e.target.value)} />
          </div>
          <div className="sr-field">
            <label className="sr-label" htmlFor="handoff-note">
              {locale === "vi" ? "Ghi chú cho quản lý" : "Note to supervisor"}
            </label>
            <textarea
              id="handoff-note"
              className="sr-textarea"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                locale === "vi"
                  ? "Khách nói đã thanh toán nhưng tìm theo tên không có. Cần duyệt hướng xử lý."
                  : "Guest reports prepaid booking; name search returned empty. Requesting guidance."
              }
            />
          </div>
          <button type="button" className="sr-btn-primary" onClick={requestHandoff} disabled={busy}>
            {busy ? t("loading") : locale === "vi" ? "Gửi yêu cầu hỗ trợ" : "Create handoff"}
          </button>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Radio size={14} style={{ color: "var(--sr-ok)" }} aria-hidden="true" />
            <span className="sr-mono" style={{ fontSize: 12 }}>
              ROOM {handoffId.slice(0, 12)} · STATUS: {status.toUpperCase()} · ETA {eta}
            </span>
          </div>

          {rtcNotice && (
            <div style={{ fontSize: 12, color: "var(--sr-ink-3)", border: "1px dashed var(--sr-rule-strong)", padding: "8px 10px", borderRadius: 8 }}>
              {rtcNotice}
            </div>
          )}

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 8,
              maxHeight: 280,
              overflowY: "auto",
              padding: 12,
              borderRadius: "var(--sr-r-sm)",
              border: "1px solid var(--sr-rule)",
              background: "var(--sr-bg-deep)",
            }}
          >
            {messages.map((m) => (
              <div
                key={m.seq}
                style={{
                  alignSelf: m.sender_role === "trainee" ? "flex-end" : "flex-start",
                  maxWidth: "88%",
                  padding: "9px 12px",
                  borderRadius: 12,
                  fontSize: 13.5,
                  background: m.sender_role === "trainee" ? "var(--sr-surface-2)" : "var(--sr-surface)",
                  border: "1px solid var(--sr-rule-strong)",
                }}
              >
                <div className="sr-mono" style={{ fontSize: 10.5, color: "var(--sr-gold)", marginBottom: 2 }}>
                  {m.sender_role.toUpperCase()}
                </div>
                <div>{m.body}</div>
              </div>
            ))}
          </div>

          <form onSubmit={sendMsg} style={{ display: "flex", gap: 8 }}>
            <input
              className="sr-input"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder={locale === "vi" ? "Nhắn cho quản lý…" : "Message supervisor room…"}
            />
            <button type="submit" className="sr-btn-primary" style={{ padding: "0 18px" }} aria-label="Send message">
              <Send size={16} aria-hidden="true" />
            </button>
          </form>
        </div>
      )}
    </dialog>
  );
}
