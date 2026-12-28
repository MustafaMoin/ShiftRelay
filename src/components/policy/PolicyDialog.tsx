"use client";

import React, { useEffect, useRef } from "react";
import { X, ShieldAlert } from "lucide-react";
import { useLocale } from "@/components/providers/LocaleContext";

export interface PolicyRuleDisplay {
  ruleCode: string;
  titleEn: string;
  titleVi: string;
  bodyEn: string;
  bodyVi: string;
  severity: string;
}

const DEFAULT_FLAGSHIP_RULES: PolicyRuleDisplay[] = [
  {
    ruleCode: "§4.2.1",
    titleEn: "Acknowledge the delay first",
    titleVi: "Đồng cảm và xin lỗi trước",
    bodyEn: "Acknowledge the guest's delay calmly. Ask for a booking reference and stay dates.",
    bodyVi: "Xin lỗi vì chậm trễ. Hỏi mã đặt phòng và ngày lưu trú.",
    severity: "standard",
  },
  {
    ruleCode: "§4.2.2",
    titleEn: "Verify partner record & payment",
    titleVi: "Kiểm tra đối tác & thanh toán",
    bodyEn: "Check the partner channel record and payment status. Never request full payment card details.",
    bodyVi: "Kiểm tra kênh đối tác và thanh toán. Không hỏi toàn bộ thông tin thẻ.",
    severity: "critical",
  },
  {
    ruleCode: "§4.2.3",
    titleEn: "Confirm room & refund authority",
    titleVi: "Kiểm tra phòng trống & quyền hoàn tiền",
    bodyEn: "Confirm room availability before assigning a room. Refund promises require supervisor approval.",
    bodyVi: "Kiểm tra phòng trống trước khi giao phòng. Cần quản lý duyệt trước khi hứa hoàn tiền.",
    severity: "critical",
  },
  {
    ruleCode: "§4.2.4",
    titleEn: "Handoff & next update time",
    titleVi: "Chuyển cấp & hẹn giờ báo lại",
    bodyEn: "If unresolved, hand off your completed checks and agree on a specific update time (e.g., 22:19).",
    bodyVi: "Nếu chưa giải quyết được, báo lại kết quả đã kiểm tra và hẹn giờ cập nhật cụ thể.",
    severity: "standard",
  },
];

export function PolicyDialog({
  open,
  onClose,
  code = "§4.2",
  titleEn = "Missing reservation",
  titleVi = "Không tìm thấy đặt phòng",
  versionLabel = "v1 (pinned)",
  rules = DEFAULT_FLAGSHIP_RULES,
}: {
  open: boolean;
  onClose: () => void;
  code?: string;
  titleEn?: string;
  titleVi?: string;
  versionLabel?: string;
  rules?: PolicyRuleDisplay[];
}) {
  const { locale, t } = useLocale();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      openerRef.current = document.activeElement as HTMLElement | null;
      dlg.showModal();
      dlg.scrollTop = 0;
    } else if (!open && dlg.open) {
      dlg.close();
      openerRef.current?.focus();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="sr-dialog"
      aria-labelledby="policy-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 20 }}>
        <span className="sr-badge sr-badge-gold">
          Palm House / {code} · {versionLabel}
        </span>
        <button
          type="button"
          onClick={onClose}
          className="sr-btn-secondary"
          style={{ padding: "8px 14px" }}
          aria-label={t("close")}
        >
          <span>{t("close")}</span>
          <X size={16} aria-hidden="true" />
        </button>
      </div>

      <h3 id="policy-dialog-title" className="sr-h2" style={{ marginBottom: 18 }}>
        {code} · {locale === "vi" ? titleVi : titleEn}
      </h3>

      {locale === "vi" && (
        <div
          className="sr-record-slip empty"
          style={{ marginBottom: 18, flexDirection: "row", alignItems: "center", gap: 10 }}
        >
          <ShieldAlert size={16} aria-hidden="true" />
          <span>{t("draftViNote")}</span>
        </div>
      )}

      <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 14 }}>
        {rules.map((r) => (
          <li
            key={r.ruleCode}
            style={{
              padding: "14px 16px",
              borderRadius: "var(--sr-r-sm)",
              border: "1px solid var(--sr-rule)",
              background: "var(--sr-surface)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 6 }}>
              <strong className="sr-mono" style={{ color: "var(--sr-gold)", fontSize: 12.5 }}>
                {r.ruleCode}
              </strong>
              <span className={`sr-badge ${r.severity === "critical" ? "sr-badge-err" : "sr-badge-info"}`}>
                {r.severity === "critical" ? (locale === "vi" ? "Bắt buộc" : "Critical") : locale === "vi" ? "Quy trình" : "Standard"}
              </span>
            </div>
            <div style={{ fontWeight: 600, marginBottom: 4 }}>
              {locale === "vi" ? r.titleVi : r.titleEn}
            </div>
            <p style={{ margin: 0, fontSize: 14.5, color: "var(--sr-ink-2)", lineHeight: 1.55 }}>
              {locale === "vi" ? r.bodyVi : r.bodyEn}
            </p>
          </li>
        ))}
      </ol>

      <div style={{ marginTop: 24, paddingTop: 16, borderTop: "1px solid var(--sr-rule)", fontSize: 12.5, color: "var(--sr-ink-3)" }}>
        {t("fictionalDisclaimer")}
      </div>
    </dialog>
  );
}
