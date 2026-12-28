"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SiteChromeHeader, SiteChromeFooter } from "@/components/layout/SiteChrome";
import { useLocale } from "@/components/providers/LocaleContext";

export default function SettingsPage() {
  const { locale, setLocale, t } = useLocale();
  const router = useRouter();
  const [user, setUser] = useState<{ fullName: string; displayAlias: string; email: string; locale: "en" | "vi"; mfaEnabled: boolean } | null>(null);
  const [mfaSecret, setMfaSecret] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (d.authenticated && d.user) setUser(d.user);
      })
      .catch(() => {});
  }, []);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName: user.fullName, displayAlias: user.displayAlias, locale }),
    });
    if (res.ok) setMsg("Profile saved.");
  };

  const setupMfa = async () => {
    const res = await fetch("/api/auth/mfa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "setup" }),
    });
    const d = await res.json();
    if (d.ok) setMfaSecret(d.secret);
  };

  const enableMfa = async () => {
    const res = await fetch("/api/auth/mfa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "enable", code: mfaCode }),
    });
    const d = await res.json();
    if (d.ok) {
      setMsg("TOTP MFA enabled on your account.");
      setMfaSecret(null);
      setUser((u) => (u ? { ...u, mfaEnabled: true } : null));
    } else setMsg(d.error?.message ?? "Invalid code.");
  };

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  const deleteAccount = async () => {
    await fetch("/api/auth/me", { method: "DELETE" });
    router.push("/");
    router.refresh();
  };

  return (
    <div style={{ minHeight: "100svh", display: "flex", flexDirection: "column" }}>
      <SiteChromeHeader />
      <main id="main-content" style={{ flex: 1, padding: "clamp(28px,4svh,48px) var(--sr-pad)", maxWidth: 880, width: "100%", margin: "0 auto", display: "flex", flexDirection: "column", gap: 24 }}>
        <h1 className="sr-h1">{t("settings")}</h1>
        {msg && <div role="status" className="sr-record-slip verified">{msg}</div>}

        {!user ? (
          <div className="sr-surface" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <p style={{ margin: 0, color: "var(--sr-ink-2)" }}>Sign in to manage profile, MFA, export, and deletion controls. Language preference works immediately:</p>
            <div style={{ display: "flex", gap: 10 }}>
              <button type="button" className={locale === "en" ? "sr-btn-primary" : "sr-btn-secondary"} onClick={() => setLocale("en")}>English</button>
              <button type="button" className={locale === "vi" ? "sr-btn-primary" : "sr-btn-secondary"} onClick={() => setLocale("vi")}>Tiếng Việt (draft)</button>
            </div>
            <Link href="/login" className="sr-btn-secondary" style={{ alignSelf: "flex-start" }}>{t("signIn")}</Link>
          </div>
        ) : (
          <>
            <form onSubmit={saveProfile} className="sr-surface" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <h2 className="sr-h3">Profile &amp; language</h2>
              <div className="sr-field">
                <label className="sr-label" htmlFor="st-name">Full name</label>
                <input id="st-name" className="sr-input" value={user.fullName} onChange={(e) => setUser({ ...user, fullName: e.target.value })} />
              </div>
              <div className="sr-field">
                <label className="sr-label" htmlFor="st-alias">Display alias</label>
                <input id="st-alias" className="sr-input" value={user.displayAlias} onChange={(e) => setUser({ ...user, displayAlias: e.target.value })} />
              </div>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button type="submit" className="sr-btn-primary">{t("save")}</button>
                <button type="button" className="sr-btn-secondary" onClick={logout}>{t("signOut")}</button>
              </div>
            </form>

            <section className="sr-surface" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <h2 className="sr-h3">Security &amp; MFA (TOTP)</h2>
              <p style={{ margin: 0, fontSize: 14, color: "var(--sr-ink-2)" }}>
                Status: <strong>{user.mfaEnabled ? "Enabled" : "Disabled"}</strong>
              </p>
              {!user.mfaEnabled && !mfaSecret && (
                <button type="button" className="sr-btn-secondary" style={{ alignSelf: "flex-start" }} onClick={setupMfa}>Set up authenticator app</button>
              )}
              {mfaSecret && (
                <div className="sr-record-slip" style={{ gap: 8 }}>
                  <span>Secret (Base32): <strong className="sr-mono">{mfaSecret}</strong></span>
                  <div style={{ display: "flex", gap: 8 }}>
                    <input className="sr-input sr-mono" placeholder="6-digit code" value={mfaCode} onChange={(e) => setMfaCode(e.target.value)} />
                    <button type="button" className="sr-btn-primary" onClick={enableMfa}>Verify &amp; enable</button>
                  </div>
                </div>
              )}
            </section>

            <section className="sr-surface" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <h2 className="sr-h3">Privacy, data export &amp; deletion</h2>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                <a href="/api/auth/export" className="sr-btn-secondary">Export my data (JSON)</a>
                <button type="button" className="sr-btn-danger" onClick={() => setConfirmDelete(true)}>Delete account</button>
              </div>
              {confirmDelete && (
                <div className="sr-record-slip mismatch" style={{ gap: 10 }}>
                  <span>This permanently anonymizes your profile and revokes all active sessions. Confirm?</span>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button type="button" className="sr-btn-danger" onClick={deleteAccount}>Confirm delete</button>
                    <button type="button" className="sr-btn-secondary" onClick={() => setConfirmDelete(false)}>Cancel</button>
                  </div>
                </div>
              )}
            </section>
          </>
        )}
      </main>
      <SiteChromeFooter />
    </div>
  );
}
