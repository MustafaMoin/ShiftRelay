"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { SiteChromeHeader, SiteChromeFooter } from "@/components/layout/SiteChrome";

export default function AdminOrgPage() {
  const [orgData, setOrgData] = useState<{
    organization: { name: string; slug: string; plan_tier: string; data_retention_days: number; allow_external_ai: number };
    subscription: { plan_tier: string; seat_limit: number; session_limit: number; monthly_price_usd: number; status: string };
    members: Array<{ id: string; full_name: string; email: string; role: string; department: string; status: string }>;
    invitations: Array<{ id: string; email: string; role: string; department: string; expires_at: string; accepted_at: string | null; revoked_at: string | null }>;
  } | null>(null);
  const [platformData, setPlatformData] = useState<{
    organizations: Array<{ id: string; name: string; plan_tier: string; member_count: number; session_count: number }>;
    pilotRequests: Array<{ id: string; organization_name: string; contact_email: string; plan_interest: string }>;
    recentAudit: Array<{ id: string; action: string; actor_role: string; created_at: string }>;
  } | null>(null);
  const [outbox, setOutbox] = useState<Array<{ id: string; recipient: string; subject: string; body_preview: string; action_url: string | null; created_at: string }>>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"trainee" | "trainer">("trainee");
  const [retention, setRetention] = useState(90);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/org");
    if (!res.ok) {
      setError("Sign in to manage organization settings.");
      return;
    }
    const d = await res.json();
    if (d.ok) {
      setOrgData(d);
      setRetention(d.organization.data_retention_days);
    }
    const pRes = await fetch("/api/admin/overview");
    if (pRes.ok) {
      const p = await pRes.json();
      if (p.ok) setPlatformData(p);
      const oRes = await fetch("/api/admin/outbox");
      if (oRes.ok) {
        const ob = await oRes.json();
        if (ob.ok) setOutbox(ob.emails ?? []);
      }
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const invite = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/org", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
    });
    const d = await res.json();
    if (res.ok && d.ok) {
      setMsg(
        d.emailDeliveryMode === "resend_api"
          ? `Invitation dispatched via Resend to ${inviteEmail}.`
          : `Invite created locally. Dev token: ${d.devInviteToken}`
      );
      setInviteEmail("");
      void load();
    } else {
      setError(d.error?.message ?? "Only organization owners can send invites.");
    }
  };

  const updateMember = async (memberId: string, patch: { role?: "owner" | "trainer" | "trainee"; status?: "active" | "revoked" }) => {
    setError(null);
    const res = await fetch(`/api/org/members/${memberId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const d = await res.json();
    if (res.ok && d.ok) {
      setMsg(patch.status === "revoked" ? "Member access revoked and active sessions invalidated." : "Member updated.");
      void load();
    } else {
      setError(d.error?.message ?? "Could not update member.");
    }
  };

  const revokeInvite = async (inviteId: string) => {
    setError(null);
    const res = await fetch(`/api/org/invitations/${inviteId}`, { method: "DELETE" });
    const d = await res.json();
    if (res.ok && d.ok) {
      setMsg("Pending invitation revoked.");
      void load();
    } else {
      setError(d.error?.message ?? "Could not revoke invitation.");
    }
  };

  const updateSettings = async (planTier?: string) => {
    setError(null);
    const res = await fetch("/api/org", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dataRetentionDays: Number(retention),
        ...(planTier ? { planTier, startCheckout: true } : {}),
      }),
    });
    const d = await res.json();
    if (res.ok && d.ok) {
      if (d.checkout?.checkoutUrl) {
        window.location.href = String(d.checkout.checkoutUrl);
        return;
      }
      setMsg(
        planTier
          ? d.checkout?.notice ?? `Sandbox plan updated to ${planTier} (zero real charges).`
          : "Retention setting updated."
      );
      void load();
    } else {
      setError(d.error?.message ?? "Organization owner permission required.");
    }
  };

  return (
    <div style={{ minHeight: "100svh", display: "flex", flexDirection: "column" }}>
      <SiteChromeHeader />
      <main id="main-content" style={{ flex: 1, padding: "clamp(28px,4svh,48px) var(--sr-pad)", maxWidth: 1320, width: "100%", margin: "0 auto", display: "flex", flexDirection: "column", gap: 28 }}>
        <div>
          <span className="sr-kicker">Organization &amp; platform governance</span>
          <h1 className="sr-h1" style={{ marginTop: 8 }}>
            {orgData ? orgData.organization.name : "Organization Settings"}
          </h1>
        </div>

        {error && <div role="alert" className="sr-record-slip mismatch">{error} <Link href="/login" style={{ color: "var(--sr-gold)" }}>Sign in</Link></div>}
        {msg && <div role="status" className="sr-record-slip verified">{msg}</div>}

        {orgData && (
          <div className="sr-grid-2" style={{ alignItems: "start" }}>
            <section className="sr-surface" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <h2 className="sr-h3">Members ({orgData.members.length})</h2>
              <div className="sr-register">
                {orgData.members.map((m) => (
                  <div key={m.id} className="sr-register-row sr-member-row">
                    <div>
                      <strong>{m.full_name}</strong>{" "}
                      {m.status === "revoked" && <span className="sr-badge sr-badge-err">revoked</span>}
                      <div className="sr-mono" style={{ fontSize: 11.5, color: "var(--sr-ink-3)" }}>{m.email} · {m.department}</div>
                    </div>
                    <select
                      aria-label={`Role for ${m.full_name}`}
                      className="sr-select"
                      style={{ minHeight: 34, width: "auto", padding: "4px 10px", fontSize: 12 }}
                      value={m.role}
                      onChange={(e) => void updateMember(m.id, { role: e.target.value as "owner" | "trainer" | "trainee" })}
                    >
                      <option value="trainee">trainee</option>
                      <option value="trainer">trainer</option>
                      <option value="owner">owner</option>
                    </select>
                    <button
                      type="button"
                      className="sr-btn-ghost"
                      style={{ minHeight: 34, padding: "4px 10px", fontSize: 12 }}
                      onClick={() => void updateMember(m.id, { status: m.status === "revoked" ? "active" : "revoked" })}
                    >
                      {m.status === "revoked" ? "Restore" : "Revoke"}
                    </button>
                  </div>
                ))}
              </div>
              <form onSubmit={invite} style={{ display: "flex", gap: 8, flexWrap: "wrap", paddingTop: 10 }}>
                <input aria-label="Invite email address" required type="email" className="sr-input" style={{ flex: "1 1 180px" }} value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="new.staff@hotel.example" />
                <select aria-label="Invite role" className="sr-select" style={{ width: "auto" }} value={inviteRole} onChange={(e) => setInviteRole(e.target.value as "trainee" | "trainer")}>
                  <option value="trainee">Trainee</option>
                  <option value="trainer">Trainer</option>
                </select>
                <button type="submit" className="sr-btn-primary">Invite</button>
              </form>

              {orgData.invitations.length > 0 && (
                <div style={{ borderTop: "1px solid var(--sr-rule)", paddingTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
                  <h3 className="sr-mono" style={{ fontSize: 11.5, color: "var(--sr-ink-3)", margin: 0 }}>INVITATIONS ({orgData.invitations.length})</h3>
                  {orgData.invitations.map((inv) => {
                    const invStatus = inv.accepted_at ? "accepted" : inv.revoked_at ? "revoked" : "pending";
                    return (
                      <div key={inv.id} className="sr-receipt-row" style={{ alignItems: "center", gap: 10 }}>
                        <span style={{ fontSize: 13 }}>
                          {inv.email} · <span className="sr-mono">{inv.role}</span>{" "}
                          <span className={`sr-badge ${invStatus === "accepted" ? "sr-badge-ok" : invStatus === "revoked" ? "sr-badge-err" : "sr-badge-warn"}`}>{invStatus}</span>
                        </span>
                        {invStatus === "pending" && (
                          <button type="button" className="sr-btn-ghost" style={{ minHeight: 30, padding: "2px 10px", fontSize: 12 }} onClick={() => void revokeInvite(inv.id)}>
                            Revoke
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="sr-surface" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <h2 className="sr-h3">Subscription (sandbox) &amp; retention</h2>
              <div className="sr-record-slip">
                <strong className="sr-mono" style={{ color: "var(--sr-gold)" }}>{orgData.subscription?.plan_tier.toUpperCase()} · SANDBOX</strong>
                <span>{orgData.subscription?.seat_limit} seats · {orgData.subscription?.session_limit} sessions/mo · ${orgData.subscription?.monthly_price_usd}/mo (no real charge)</span>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {(["starter", "professional", "enterprise"] as const).map((tier) => (
                  <button key={tier} type="button" className="sr-btn-secondary" style={{ minHeight: 38, fontSize: 13 }} onClick={() => void updateSettings(tier)}>
                    Switch to {tier}
                  </button>
                ))}
              </div>
              <div className="sr-field">
                <label className="sr-label" htmlFor="ret-days">Transcript retention (days)</label>
                <div style={{ display: "flex", gap: 8 }}>
                  <input id="ret-days" type="number" min={7} max={3650} className="sr-input sr-mono" value={retention} onChange={(e) => setRetention(Number(e.target.value))} />
                  <button type="button" className="sr-btn-primary" onClick={() => void updateSettings()}>Save</button>
                </div>
              </div>
            </section>
          </div>
        )}

        {platformData && (
          <section className="sr-surface" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <span className="sr-kicker">Platform administrator view</span>
            <h2 className="sr-h2">All tenant organizations ({platformData.organizations.length})</h2>
            <div className="sr-register">
              {platformData.organizations.map((o) => (
                <div key={o.id} className="sr-register-row sr-tenant-row">
                  <strong>{o.name}</strong>
                  <span className="sr-badge">{o.plan_tier}</span>
                  <span className="sr-mono" style={{ fontSize: 12.5 }}>{o.member_count} {o.member_count === 1 ? "member" : "members"}</span>
                  <span className="sr-mono" style={{ fontSize: 12.5 }}>{o.session_count} {o.session_count === 1 ? "session" : "sessions"}</span>
                </div>
              ))}
            </div>
            {platformData.pilotRequests.length > 0 && (
              <div style={{ marginTop: 8 }}>
                <h3 className="sr-h3" style={{ marginBottom: 8 }}>Pilot requests ({platformData.pilotRequests.length})</h3>
                {platformData.pilotRequests.map((p) => (
                  <div key={p.id} className="sr-receipt-row">
                    <span>{p.organization_name} ({p.contact_email})</span>
                    <strong>{p.plan_interest}</strong>
                  </div>
                ))}
              </div>
            )}
            <div style={{ marginTop: 12, borderTop: "1px solid var(--sr-rule)", paddingTop: 14 }}>
              <h3 className="sr-h3" style={{ marginBottom: 8 }}>Local email outbox ({outbox.length})</h3>
              {outbox.length === 0 ? (
                <p style={{ margin: 0, fontSize: 13, color: "var(--sr-ink-2)" }}>
                  No queued local emails yet. Verification, reset, and invite links appear here when RESEND_API_KEY is unset.
                </p>
              ) : (
                <div className="sr-register">
                  {outbox.map((em) => (
                    <div key={em.id} className="sr-register-row" style={{ gridTemplateColumns: "1fr auto" }}>
                      <div>
                        <strong>{em.subject}</strong>
                        <div className="sr-mono" style={{ fontSize: 11.5, color: "var(--sr-ink-3)" }}>
                          To: {em.recipient} · {em.body_preview}
                        </div>
                      </div>
                      {em.action_url && (
                        <Link
                          href={em.action_url.replace(/^https?:\/\/[^/]+/, "")}
                          className="sr-btn-ghost"
                          style={{ minHeight: 32, fontSize: 12 }}
                        >
                          Open link
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
      </main>
      <SiteChromeFooter />
    </div>
  );
}
