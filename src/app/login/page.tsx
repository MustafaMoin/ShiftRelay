"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { SiteChromeHeader, SiteChromeFooter } from "@/components/layout/SiteChrome";
import { ArrowUpRight } from "@/components/brand/Brand";
import { useLocale } from "@/components/providers/LocaleContext";

function LoginInner() {
  const { locale, t } = useLocale();
  const router = useRouter();
  const sp = useSearchParams();
  const inviteToken = sp.get("invite") ?? "";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [needsMfa, setNeedsMfa] = useState(false);
  const [demoEnabled, setDemoEnabled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inviteStatus, setInviteStatus] = useState<string | null>(null);
  const [signedInUser, setSignedInUser] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [resetMsg, setResetMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/capabilities")
      .then((r) => r.json())
      .then((d) => setDemoEnabled(Boolean(d.demoCredentialsEnabled)))
      .catch(() => {});
    if (inviteToken) {
      fetch("/api/auth/me")
        .then((r) => r.json())
        .then((d) => {
          if (d.authenticated && d.user?.email) {
            setSignedInUser(String(d.user.email));
          }
        })
        .catch(() => {});
    }
  }, [inviteToken]);

  const acceptInvite = async (tokenToAccept: string) => {
    const res = await fetch("/api/org/invite/accept", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: tokenToAccept }),
    });
    const d = await res.json();
    if (res.ok && d.ok) {
      setInviteStatus(`Invitation accepted (${String(d.role)}). Redirecting…`);
      router.push(d.role === "trainer" || d.role === "owner" ? "/trainer" : "/dashboard");
      router.refresh();
    } else {
      setError(d.error?.message ?? "Failed to accept invitation.");
    }
  };

  const submitLogin = async (e: React.FormEvent, customEmail?: string, customPass?: string) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: customEmail ?? email,
          password: customPass ?? password,
          ...(totpCode ? { totpCode } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        if (data.error?.code === "MFA_REQUIRED") {
          setNeedsMfa(true);
        }
        setError(data.error?.message ?? "Sign in failed.");
        return;
      }
      if (inviteToken) {
        await acceptInvite(inviteToken);
        return;
      }
      if (data.user?.role === "trainer" || data.user?.role === "owner") {
        router.push("/trainer");
      } else {
        router.push("/dashboard");
      }
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setBusy(false);
    }
  };

  const requestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setResetMsg(null);
    try {
      const res = await fetch("/api/auth/password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "request", email }),
      });
      const data = await res.json();
      setResetMsg(data.message ?? "Check local dev outbox.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="sr-surface" style={{ width: "min(480px, 100%)", display: "flex", flexDirection: "column", gap: 18 }}>
      <span className="sr-kicker">{locale === "vi" ? "Tài khoản ShiftRelay" : "ShiftRelay account"}</span>
      <h1 className="sr-h2">{resetMode ? (locale === "vi" ? "Khôi phục mật khẩu" : "Reset password") : t("signIn")}</h1>

      {inviteToken && (
        <div role="status" className="sr-record-slip verified" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <span>Organization invitation detected. {signedInUser ? `Signed in as ${signedInUser}.` : "Sign in below to accept it."}</span>
          {signedInUser && (
            <button type="button" className="sr-btn-primary" style={{ alignSelf: "flex-start", minHeight: 36 }} onClick={() => void acceptInvite(inviteToken)}>
              Accept invitation
            </button>
          )}
        </div>
      )}
      {inviteStatus && <div role="status" className="sr-record-slip verified">{inviteStatus}</div>}

      {resetMode ? (
        <form onSubmit={requestReset} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div className="sr-field">
            <label className="sr-label" htmlFor="reset-email">Email</label>
            <input id="reset-email" type="email" required className="sr-input" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <button type="submit" className="sr-btn-primary" disabled={busy}>Send reset link</button>
          {resetMsg && <div className="sr-record-slip verified">{resetMsg}</div>}
          <button type="button" className="sr-btn-ghost" onClick={() => setResetMode(false)}>Back to sign in</button>
        </form>
      ) : (
        <form onSubmit={submitLogin} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="sr-field">
            <label className="sr-label" htmlFor="login-email">Email</label>
            <input id="login-email" type="email" required autoComplete="email" className="sr-input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="linh@palmhouse.demo" />
          </div>
          <div className="sr-field">
            <label className="sr-label" htmlFor="login-pass">{locale === "vi" ? "Mật khẩu" : "Password"}</label>
            <input id="login-pass" type="password" required autoComplete="current-password" className="sr-input" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          {needsMfa && (
            <div className="sr-field">
              <label className="sr-label" htmlFor="login-totp">6-digit authenticator code (TOTP)</label>
              <input id="login-totp" inputMode="numeric" className="sr-input sr-mono" value={totpCode} onChange={(e) => setTotpCode(e.target.value)} />
            </div>
          )}
          {error && <div role="alert" className="sr-record-slip mismatch">{error}</div>}
          <button type="submit" className="sr-btn-primary" disabled={busy} data-testid="login-submit">
            <span>{busy ? t("loading") : inviteToken ? "Sign in & accept invite" : t("signIn")}</span>
            <ArrowUpRight size={15} />
          </button>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13.5 }}>
            <button type="button" className="sr-btn-ghost" style={{ minHeight: 36 }} onClick={() => setResetMode(true)}>
              Forgot password?
            </button>
            <Link href="/register" className="sr-btn-ghost" style={{ minHeight: 36 }}>
              {locale === "vi" ? "Tạo tài khoản mới" : "Create account"}
            </Link>
          </div>
        </form>
      )}

      {demoEnabled && (
        <div style={{ borderTop: "1px solid var(--sr-rule)", paddingTop: 16, display: "flex", flexDirection: "column", gap: 8 }}>
          <span className="sr-mono" style={{ fontSize: 11, color: "var(--sr-ink-3)" }}>
            LOCAL DEV SYNTHETIC ACCOUNTS (DISABLED IN PROD)
          </span>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {[
              { label: "Trainee (An)", email: "an@palmhouse.demo" },
              { label: "Supervisor (Linh)", email: "linh@palmhouse.demo" },
              { label: "Owner (Palm House)", email: "owner@palmhouse.demo" },
              { label: "Owner (Saigon Harbor)", email: "owner@saigonharbor.demo" },
              { label: "Platform Admin", email: "admin@shiftrelay.demo" },
            ].map((acc) => (
              <button
                key={acc.email}
                type="button"
                className="sr-btn-secondary"
                style={{ minHeight: 34, padding: "4px 12px", fontSize: 12 }}
                onClick={(e) => {
                  setEmail(acc.email);
                  setPassword("ShiftRelay!Demo2026");
                  void submitLogin(e as unknown as React.FormEvent, acc.email, "ShiftRelay!Demo2026");
                }}
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <div style={{ minHeight: "100svh", display: "flex", flexDirection: "column" }}>
      <SiteChromeHeader />
      <main id="main-content" style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "40px var(--sr-pad)" }}>
        <Suspense fallback={<span className="sr-mono">Loading…</span>}>
          <LoginInner />
        </Suspense>
      </main>
      <SiteChromeFooter />
    </div>
  );
}
