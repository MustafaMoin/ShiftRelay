"use client";

import React, { useEffect, useState } from "react";
import { WifiOff, Wifi } from "lucide-react";

export function OfflineBanner() {
  const [state, setState] = useState<"online" | "offline" | "reconnected">("online");

  useEffect(() => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setState("offline");
    }
    const onOffline = () => setState("offline");
    const onOnline = () => {
      setState("reconnected");
      setTimeout(() => setState("online"), 3500);
    };
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  if (state === "online") return null;

  return (
    <div
      role="status"
      aria-live="assertive"
      style={{
        position: "fixed",
        bottom: 16,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 100,
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        padding: "10px 18px",
        borderRadius: 9999,
        fontSize: 13,
        fontWeight: 600,
        background: state === "offline" ? "#3b1819" : "#103229",
        border: `1px solid ${state === "offline" ? "var(--sr-err)" : "var(--sr-ok)"}`,
        color: state === "offline" ? "var(--sr-err)" : "var(--sr-ok)",
        boxShadow: "0 8px 28px rgba(0,0,0,0.45)",
      }}
    >
      {state === "offline" ? (
        <>
          <WifiOff size={15} aria-hidden="true" />
          <span>Offline — active input is preserved locally until reconnected.</span>
        </>
      ) : (
        <>
          <Wifi size={15} aria-hidden="true" />
          <span>Back online — server sync ready.</span>
        </>
      )}
    </div>
  );
}
