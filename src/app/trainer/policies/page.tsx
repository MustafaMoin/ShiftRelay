"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Upload, ShieldCheck, AlertTriangle } from "lucide-react";
import { SiteChromeHeader, SiteChromeFooter } from "@/components/layout/SiteChrome";

interface PolicyItem {
  id: string;
  code: string;
  title_en: string;
  category: string;
  versions: Array<{
    id: string;
    version_number: number;
    status: string;
    source_type: string;
    sections: Array<{ id: string; rule_code: string; body_en: string; severity: string }>;
  }>;
}

export default function PolicyStudioPage() {
  const [policies, setPolicies] = useState<PolicyItem[]>([]);
  const [code, setCode] = useState("§4.2");
  const [titleEn, setTitleEn] = useState("Updated refund authority");
  const [text, setText] = useState(
    "§4.2.1 Always acknowledge delay calmly before requesting booking code.\n§4.2.2 Never request full payment card digits from any guest.\n§4.2.3 All refund promises require written supervisor approval first."
  );
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState<{ ok?: boolean; text: string; warnings?: string[] } | null>(null);

  const load = () => {
    fetch("/api/policies")
      .then((r) => r.json())
      .then((d) => d.ok && setPolicies(d.policies ?? []))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const uploadDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const fd = new FormData();
    fd.append("code", code);
    fd.append("titleEn", titleEn);
    fd.append("text", text);
    if (file) fd.append("file", file);

    const res = await fetch("/api/policies", { method: "POST", body: fd });
    const d = await res.json();
    if (res.ok && d.ok) {
      setMsg({
        ok: true,
        text: `Draft v${d.versionNumber} extracted (${d.candidateRulesCount} candidate rules). Review and click Publish to approve immutably.`,
        warnings: d.warnings,
      });
      setFile(null);
      load();
    } else {
      setMsg({ ok: false, text: d.error?.message ?? "Sign in as Trainer or Owner to manage policies." });
    }
  };

  const publishVersion = async (versionId: string) => {
    const res = await fetch(`/api/policies/${versionId}/publish`, { method: "POST" });
    const d = await res.json();
    if (res.ok && d.ok) {
      setMsg({ ok: true, text: `Published v${d.versionNumber}. Historical sessions remain pinned to prior versions.` });
      load();
    } else {
      setMsg({ ok: false, text: d.error?.message ?? "Publish failed." });
    }
  };

  return (
    <div style={{ minHeight: "100svh", display: "flex", flexDirection: "column" }}>
      <SiteChromeHeader />
      <main id="main-content" style={{ flex: 1, padding: "clamp(28px,4svh,48px) var(--sr-pad)", maxWidth: 1320, width: "100%", margin: "0 auto", display: "flex", flexDirection: "column", gap: 32 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16 }}>
          <div>
            <span className="sr-kicker">Organization policy intelligence</span>
            <h1 className="sr-h1" style={{ marginTop: 8 }}>Policy Studio</h1>
          </div>
          <Link href="/trainer" className="sr-btn-secondary" style={{ alignSelf: "center" }}>Back to Trainer Desk</Link>
        </div>

        <div className="sr-grid-2" style={{ alignItems: "start" }}>
          <form onSubmit={uploadDraft} className="sr-surface" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <h2 className="sr-h3" style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <Upload size={18} style={{ color: "var(--sr-gold)" }} aria-hidden="true" /> Upload or paste policy draft
            </h2>
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--sr-ink-2)" }}>
              Accepts .txt, .md, unlocked text .pdf, .docx (max 5 MB), or pasted handbook text. Uploaded documents are isolated as untrusted data and require human approval before publishing.
            </p>
            <div className="sr-grid-2" style={{ gap: 10 }}>
              <div className="sr-field">
                <label className="sr-label" htmlFor="pol-code">Policy code</label>
                <input id="pol-code" required className="sr-input sr-mono" value={code} onChange={(e) => setCode(e.target.value)} />
              </div>
              <div className="sr-field">
                <label className="sr-label" htmlFor="pol-title">Policy title</label>
                <input id="pol-title" required className="sr-input" value={titleEn} onChange={(e) => setTitleEn(e.target.value)} />
              </div>
            </div>
            <div className="sr-field">
              <label className="sr-label" htmlFor="pol-file">Optional file (.txt, .md, .pdf, .docx)</label>
              <input id="pol-file" type="file" accept=".txt,.md,.pdf,.docx" className="sr-input" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            </div>
            <div className="sr-field">
              <label className="sr-label" htmlFor="pol-text">Or paste handbook clauses</label>
              <textarea id="pol-text" className="sr-textarea" value={text} onChange={(e) => setText(e.target.value)} />
            </div>
            <button type="submit" className="sr-btn-primary">Extract candidate rules (Draft)</button>
            {msg && (
              <div className={`sr-record-slip ${msg.ok ? "verified" : "mismatch"}`}>
                <span>{msg.text}</span>
                {msg.warnings?.map((w, i) => (
                  <span key={i} style={{ fontSize: 12.5, color: "var(--sr-warn)", display: "flex", gap: 6, alignItems: "center" }}>
                    <AlertTriangle size={13} aria-hidden="true" /> {w}
                  </span>
                ))}
              </div>
            )}
          </form>

          <section className="sr-surface" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <h2 className="sr-h3">Version history ({policies.length})</h2>
            {policies.map((pol) => (
              <div key={pol.id} style={{ borderTop: "1px solid var(--sr-rule)", paddingTop: 14, display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong>{pol.code} · {pol.title_en}</strong>
                  <span className="sr-badge">{pol.category}</span>
                </div>
                {pol.versions.map((v) => (
                  <div key={v.id} className="sr-record-slip" style={{ gap: 6 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                      <span className="sr-mono" style={{ fontSize: 12 }}>
                        v{v.version_number} · {v.source_type} · {v.sections.length} rule(s)
                      </span>
                      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        <span className={`sr-badge ${v.status === "published" ? "sr-badge-ok" : v.status === "draft" ? "sr-badge-warn" : ""}`}>
                          {v.status === "published" && <ShieldCheck size={11} aria-hidden="true" />} {v.status}
                        </span>
                        {v.status === "draft" && (
                          <button type="button" className="sr-btn-primary" style={{ minHeight: 32, padding: "4px 12px", fontSize: 12 }} onClick={() => void publishVersion(v.id)}>
                            Approve &amp; publish
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </section>
        </div>
      </main>
      <SiteChromeFooter />
    </div>
  );
}
