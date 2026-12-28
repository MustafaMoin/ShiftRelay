import React from "react";

export default function Loading() {
  return (
    <main
      style={{
        minHeight: "100svh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "var(--sr-bg)",
        color: "var(--sr-gold)",
      }}
      aria-busy="true"
      aria-live="polite"
    >
      <span className="sr-mono" style={{ fontSize: 13, letterSpacing: "0.14em" }}>
        LOADING SHIFT…
      </span>
    </main>
  );
}
