"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { SiteChromeHeader, SiteChromeFooter } from "@/components/layout/SiteChrome";

function VerifyEmailInner() {
  const sp = useSearchParams();
  const token = sp.get("token") ?? "";
  const [status, setStatus] = useState<"idle" | "busy" | "ok" | "err">(token ? "busy" : "idle");
  const [msg, setMsg] = useState<string>(
    token ? "Verifying your email address…" : "Paste your verification token from the local email outbox."
  );
  const [manualToken, setManualToken] = useState(token);

  const verify = async (tVal: string) => {
    setStatus("busy");
    setMsg("Verifying your email address…");
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: tVal.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setStatus("ok");
        setMsg(data.message ?? "Email verified successfully.");
      } else {
        setStatus("err");
        setMsg(data.error?.message ?? "Invalid or expired verification token.");
      }
    } catch {
      setStatus("err");
      setMsg("Network error while verifying email.");
    }
  };

  useEffect(() => {
    if (token) void verify(token);
  }, [token]);

  return (
    <div className="sr-surface" style={{ width: "min(480px, 100%)", display: "flex", flexDirection: "column", gap: 16 }}>
      <span className="sr-kicker">Account security</span>
      <h1 className="sr-h2">Email verification</h1>

      <div
        role="status"
        className={`sr-record-slip ${status === "ok" ? "verified" : status === "err" ? "mismatch" : ""}`}
        style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
      >
        {status === "ok" && <CheckCircle2 size={18} style={{ color: "var(--sr-ok)", flexShrink: 0 }} aria-hidden="true" />}
        {status === "err" && <AlertCircle size={18} style={{ color: "var(--sr-err)", flexShrink: 0 }} aria-hidden="true" />}
        <span>{msg}</span>
      </div>

      {!token && status !== "ok" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void verify(manualToken);
          }}
          style={{ display: "flex", flexDirection: "column", gap: 10 }}
        >
          <div className="sr-field">
            <label className="sr-label" htmlFor="verify-tok">Verification token</label>
            <input
              id="verify-tok"
              required
              className="sr-input sr-mono"
              value={manualToken}
              onChange={(e) => setManualToken(e.target.value)}
            />
          </div>
          <button type="submit" className="sr-btn-primary" disabled={status === "busy"}>
            Verify email
          </button>
        </form>
      )}

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <Link href="/login" className={status === "ok" ? "sr-btn-primary" : "sr-btn-secondary"}>Sign in</Link>
        <Link href="/dashboard" className="sr-btn-secondary">Workspace</Link>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div style={{ minHeight: "100svh", display: "flex", flexDirection: "column" }}>
      <SiteChromeHeader />
      <main id="main-content" style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "40px var(--sr-pad)" }}>
        <Suspense fallback={<span className="sr-mono">Loading…</span>}>
          <VerifyEmailInner />
        </Suspense>
      </main>
      <SiteChromeFooter />
    </div>
  );
}
