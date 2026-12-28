"use client";

import React, { useEffect } from "react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("ShiftRelay runtime boundary:", error.digest ?? error.message);
  }, [error]);

  return (
    <main
      id="main-content"
      style={{
        minHeight: "100svh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 16,
        padding: "48px var(--sr-pad)",
        textAlign: "center",
        background: "var(--sr-bg)",
        color: "var(--sr-ink)",
      }}
    >
      <span className="sr-kicker">Unexpected interruption</span>
      <h1 className="sr-h1">
        Something went <em className="sr-serif-italic">off-script.</em>
      </h1>
      <p style={{ margin: 0, color: "var(--sr-ink-2)", maxWidth: "48ch" }}>
        Your persisted training history and completed attempts remain safe in the database. Retry this view or return home.
      </p>
      {error.digest && (
        <span className="sr-mono" style={{ fontSize: 12, color: "var(--sr-ink-3)" }}>
          Ref: {error.digest}
        </span>
      )}
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 8 }}>
        <button type="button" className="sr-btn-primary" onClick={reset}>
          Retry view
        </button>
        <Link href="/" className="sr-btn-secondary">
          Return home
        </Link>
      </div>
    </main>
  );
}
