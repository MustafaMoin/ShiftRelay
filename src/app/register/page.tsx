"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SiteChromeHeader, SiteChromeFooter } from "@/components/layout/SiteChrome";
import { ArrowUpRight } from "@/components/brand/Brand";
import { useLocale } from "@/components/providers/LocaleContext";

export default function RegisterPage() {
  const { locale, t } = useLocale();
  const router = useRouter();
  const [form, setForm] = useState({ fullName: "", organizationName: "", email: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, locale }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error?.message ?? "Registration failed.");
        return;
      }
      router.push("/trainer");
      router.refresh();
    } catch {
      setError("Network error during registration.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ minHeight: "100svh", display: "flex", flexDirection: "column" }}>
      <SiteChromeHeader />
      <main id="main-content" style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "40px var(--sr-pad)" }}>
        <div className="sr-surface" style={{ width: "min(480px, 100%)", display: "flex", flexDirection: "column", gap: 18 }}>
          <span className="sr-kicker">{locale === "vi" ? "Tạo khách sạn mới" : "Create workspace"}</span>
          <h1 className="sr-h2">{locale === "vi" ? "Đăng ký ShiftRelay AI" : "Register your property"}</h1>
          <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div className="sr-field">
              <label className="sr-label" htmlFor="r-name">Full name</label>
              <input id="r-name" required className="sr-input" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            </div>
            <div className="sr-field">
              <label className="sr-label" htmlFor="r-org">Hotel / Organization name</label>
              <input id="r-org" required className="sr-input" value={form.organizationName} onChange={(e) => setForm({ ...form, organizationName: e.target.value })} placeholder="Lantern Boutique Hotel" />
            </div>
            <div className="sr-field">
              <label className="sr-label" htmlFor="r-email">Work email</label>
              <input id="r-email" type="email" required className="sr-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="sr-field">
              <label className="sr-label" htmlFor="r-pass">Password (8+ characters)</label>
              <input id="r-pass" type="password" minLength={8} required className="sr-input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>
            {error && <div role="alert" className="sr-record-slip mismatch">{error}</div>}
            <button type="submit" className="sr-btn-primary" disabled={busy}>
              <span>{busy ? t("loading") : locale === "vi" ? "Tạo không gian riêng" : "Create isolated workspace"}</span>
              <ArrowUpRight size={15} />
            </button>
          </form>
          <div style={{ fontSize: 13.5, color: "var(--sr-ink-2)" }}>
            Already have an account? <Link href="/login" style={{ color: "var(--sr-gold)", textDecoration: "underline" }}>{t("signIn")}</Link>
          </div>
        </div>
      </main>
      <SiteChromeFooter />
    </div>
  );
}
