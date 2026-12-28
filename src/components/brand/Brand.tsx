"use client";

import React from "react";

/** Triple slanted gold ShiftRelay AI mark preserved from the After Hours identity. */
export function BrandMark({ size = 32 }: { size?: number }) {
  const height = Math.round((size * 36) / 39);
  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 39 36"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <path
        fill="#f1c58a"
        d="M10 1h29l-7 10H4zM7 13h29l-6 10H1zM7 25h28l-7 10H0z"
      />
    </svg>
  );
}

export function Brand() {
  return (
    <span className="sr-brand">
      <BrandMark size={32} />
      <span>ShiftRelay</span>{" "}
      <sup>AI</sup>
    </span>
  );
}

export function ArrowUpRight({ size = "1em" }: { size?: string | number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="square"
      style={{ flexShrink: 0 }}
    >
      <path d="M5 19L19 5M6 5H19V18" />
    </svg>
  );
}

export function ShiftClock({
  time = "22:14",
  location,
}: {
  time?: string;
  location: string;
}) {
  return (
    <span className="sr-header-center">
      <svg
        width="17"
        height="17"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3.5 2" />
      </svg>
      <span className="sr-mono">{time}</span>
      <span style={{ opacity: 0.45 }}>/</span>
      <span>{location}</span>
    </span>
  );
}

export function Ticket({
  label,
  value,
  tone = "gold",
}: {
  label: string;
  value: string;
  tone?: "gold" | "ok" | "warn" | "err" | "info" | "neutral";
}) {
  const cls =
    tone === "gold"
      ? "sr-badge sr-badge-gold"
      : tone === "ok"
        ? "sr-badge sr-badge-ok"
        : tone === "warn"
          ? "sr-badge sr-badge-warn"
          : tone === "err"
            ? "sr-badge sr-badge-err"
            : tone === "info"
              ? "sr-badge sr-badge-info"
              : "sr-badge";
  return (
    <span className={cls}>
      {label}: {value}
    </span>
  );
}
