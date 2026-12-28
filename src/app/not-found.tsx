import React from "react";
import Link from "next/link";
import { SiteChromeHeader, SiteChromeFooter } from "@/components/layout/SiteChrome";

export default function NotFound() {
  return (
    <div style={{ minHeight: "100svh", display: "flex", flexDirection: "column" }}>
      <SiteChromeHeader />
      <main
        id="main-content"
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 16,
          padding: "48px var(--sr-pad)",
          textAlign: "center",
        }}
      >
        <span className="sr-kicker">404 / Room not found</span>
        <h1 className="sr-h1">
          This shift record <em className="sr-serif-italic">doesn’t exist.</em>
        </h1>
        <p style={{ margin: 0, color: "var(--sr-ink-2)", maxWidth: "50ch" }}>
          The page or scenario link you requested could not be located. Return to the Palm House lobby or launch a training case.
        </p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 8 }}>
          <Link href="/" className="sr-btn-primary">Return home</Link>
          <Link href="/simulate/missing-booking" className="sr-btn-secondary">Begin shift</Link>
        </div>
      </main>
      <SiteChromeFooter />
    </div>
  );
}
