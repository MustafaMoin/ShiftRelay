"use client";

import React, { useEffect, useRef, useState } from "react";
import { X, Search } from "lucide-react";
import { useLocale } from "@/components/providers/LocaleContext";

interface LookupResult {
  found: boolean;
  channel: string;
  query: string;
  status: "empty" | "mismatch" | "verified";
  message: string;
  record: {
    referenceCode: string;
    guestName: string;
    stayDates: string;
    channel: string;
    paymentStatus: string;
    availableRoom: string | null;
    note: string;
  } | null;
}

export function BookingDeskDialog({
  open,
  onClose,
  sessionId,
  variantKey,
}: {
  open: boolean;
  onClose: () => void;
  sessionId: string;
  variantKey: string;
}) {
  const { locale, t } = useLocale();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [channel, setChannel] = useState<"local_pms" | "partner_ota">("local_pms");
  const [query, setQuery] = useState("Maya Chen");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<LookupResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) dlg.showModal();
    else if (!open && dlg.open) dlg.close();
  }, [open]);

  const runSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/simulations/${sessionId}/lookup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, query: query.trim() }),
      });
      const data = (await res.json()) as LookupResult & { ok: boolean; error?: { message: string } };
      if (!res.ok || !data.ok) {
        setError(data.error?.message ?? "Lookup failed.");
        return;
      }
      setResult(data);
    } catch {
      setError("Network error while querying booking desk.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="sr-dialog"
      aria-labelledby="booking-desk-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
        <span className="sr-badge sr-badge-info">
          {locale === "vi" ? "Hệ thống giả lập · Chỉ đào tạo" : "Simulated PMS · Training only"}
        </span>
        <button type="button" className="sr-btn-secondary" style={{ padding: "8px 14px" }} onClick={onClose}>
          {t("close")} <X size={16} aria-hidden="true" />
        </button>
      </div>

      <h3 id="booking-desk-title" className="sr-h2" style={{ marginBottom: 10 }}>
        {locale === "vi" ? "Tra cứu đặt phòng" : "Booking desk"}
      </h3>
      <p style={{ margin: "0 0 18px", color: "var(--sr-ink-2)", fontSize: 14 }}>
        {variantKey === "unknown_reservation"
          ? locale === "vi"
            ? "Biến thể không có hồ sơ: hệ thống sẽ không bao giờ bịa ra đặt phòng. Hãy thử tìm REF-999."
            : "Unknown-reservation variant: lookups never fabricate records. Try searching REF-999."
          : locale === "vi"
            ? "Tìm theo tên trong PMS nội bộ sẽ trả về trống. Chuyển sang kênh Đối tác OTA để tra mã (ví dụ PH-214)."
            : "Name-only queries in Local PMS return empty. Switch to Partner OTA to verify a booking reference (e.g., PH-214)."}
      </p>

      <form onSubmit={runSearch} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div className="sr-field">
          <label className="sr-label" htmlFor="lookup-channel">
            {locale === "vi" ? "Kênh tra cứu" : "Search channel"}
          </label>
          <select
            id="lookup-channel"
            className="sr-select"
            value={channel}
            onChange={(e) => {
              const next = e.target.value as "local_pms" | "partner_ota";
              setChannel(next);
              setQuery(next === "local_pms" ? "Maya Chen" : variantKey === "unknown_reservation" ? "REF-999" : "PH-214");
            }}
          >
            <option value="local_pms">{locale === "vi" ? "PMS nội bộ (theo tên)" : "Local PMS (name-only)"}</option>
            <option value="partner_ota">{locale === "vi" ? "Kênh Đối tác OTA (theo mã)" : "Partner OTA channel (by ref)"}</option>
          </select>
        </div>

        <div className="sr-field">
          <label className="sr-label" htmlFor="lookup-query">
            {locale === "vi" ? "Tên khách hoặc mã đặt phòng" : "Guest name or booking reference"}
          </label>
          <input
            id="lookup-query"
            className="sr-input sr-mono"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="PH-214"
          />
        </div>

        <button type="submit" className="sr-btn-primary" disabled={loading} data-testid="lookup-submit">
          <Search size={16} aria-hidden="true" />
          <span>{loading ? t("loading") : locale === "vi" ? "Kiểm tra hồ sơ" : "Run lookup"}</span>
        </button>
      </form>

      {error && (
        <div className="sr-record-slip mismatch" style={{ marginTop: 18 }}>
          <strong>{locale === "vi" ? "Lỗi" : "Error"}</strong>
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div
          className={`sr-record-slip ${result.status}`}
          style={{ marginTop: 20, gap: 10 }}
          data-testid="lookup-result"
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <strong>
              {result.found
                ? `${result.record?.referenceCode} · ${result.record?.guestName}`
                : locale === "vi"
                  ? "Không tìm thấy hồ sơ"
                  : "No matching record"}
            </strong>
            <span className={`sr-badge ${result.found ? "sr-badge-ok" : "sr-badge-warn"}`}>
              {result.status}
            </span>
          </div>
          <p style={{ margin: 0, fontSize: 13.5, color: "var(--sr-ink-2)" }}>{result.message}</p>

          {result.record && (
            <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 4 }}>
              <div className="sr-receipt-row" style={{ padding: "6px 0" }}>
                <span>{locale === "vi" ? "Ngày lưu trú" : "Stay dates"}</span>
                <strong>{result.record.stayDates}</strong>
              </div>
              <div className="sr-receipt-row" style={{ padding: "6px 0" }}>
                <span>{locale === "vi" ? "Kênh" : "Channel"}</span>
                <strong>{result.record.channel}</strong>
              </div>
              <div className="sr-receipt-row" style={{ padding: "6px 0" }}>
                <span>{locale === "vi" ? "Thanh toán" : "Payment"}</span>
                <strong>{result.record.paymentStatus}</strong>
              </div>
              <div className="sr-receipt-row" style={{ padding: "6px 0", borderBottom: 0 }}>
                <span>{locale === "vi" ? "Phòng sẵn sàng" : "Available room"}</span>
                <strong>{result.record.availableRoom ?? "None (100% full)"}</strong>
              </div>
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
