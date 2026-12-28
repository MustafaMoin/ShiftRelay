"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { SiteChromeHeader, SiteChromeFooter } from "@/components/layout/SiteChrome";

function ResetPasswordInner() {
  const sp = useSearchParams();
  const [token, setToken] = useState(sp.get("token") ?? "");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "busy" | "ok" | "err">("idle");
  const [msg, setMsg] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setStatus("err");
      setMsg("Passwords do not match.");
      return;
    }
    setStatus("busy");
    setMsg(null);
    try {
      const res = await fetch("/api/auth/password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "confirm", token: token.trim(), newPassword }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setStatus("ok");
        setMsg(data.message ?? "Password updated. All previous sessions have been revoked.");
      } else {
        setStatus("err");
        setMsg(data.error?.message ?? "Reset failed.");
      }
    } catch {
      setStatus("err");
      setMsg("Network error while resetting password.");
    }
  };

  return (
    <div className="sr-surface" style={{ width: "min(480px, 100%)", display: "flex", flexDirection: "column", gap: 16 }}>
      <span className="sr-kicker">Account recovery</span>
      <h1 className="sr-h2">Set new password</h1>

      {status === "ok" ? (
        <>
          <div role="status" className="sr-record-slip verified">{msg}</div>
          <Link href="/login" className="sr-btn-primary" style={{ alignSelf: "flex-start" }}>
            Sign in with new password
          </Link>
        </>
      ) : (
        <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div className="sr-field">
            <label className="sr-label" htmlFor="rp-token">Reset token</label>
            <input id="rp-token" required className="sr-input sr-mono" value={token} onChange={(e) => setToken(e.target.value)} placeholder="Paste reset token" />
          </div>
          <div className="sr-field">
            <label className="sr-label" htmlFor="rp-pass">New password (8+ chars)</label>
            <input id="rp-pass" type="password" required minLength={8} autoComplete="new-password" className="sr-input" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </div>
          <div className="sr-field">
            <label className="sr-label" htmlFor="rp-confirm">Confirm new password</label>
            <input id="rp-confirm" type="password" required minLength={8} autoComplete="new-password" className="sr-input" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
          </div>
          {msg && <div role="alert" className="sr-record-slip mismatch">{msg}</div>}
          <button type="submit" className="sr-btn-primary" disabled={status === "busy"}>
            {status === "busy" ? "Updating…" : "Update password"}
          </button>
          <Link href="/login" className="sr-btn-ghost" style={{ alignSelf: "flex-start" }}>Back to sign in</Link>
        </form>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div style={{ minHeight: "100svh", display: "flex", flexDirection: "column" }}>
      <SiteChromeHeader />
      <main id="main-content" style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "40px var(--sr-pad)" }}>
        <Suspense fallback={<span className="sr-mono">Loading…</span>}>
          <ResetPasswordInner />
        </Suspense>
      </main>
      <SiteChromeFooter />
    </div>
  );
}
