"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Sun, Moon } from "lucide-react";
import { Brand, ShiftClock, ArrowUpRight } from "@/components/brand/Brand";
import { useLocale } from "@/components/providers/LocaleContext";
import { PolicyDialog, type PolicyRuleDisplay } from "@/components/policy/PolicyDialog";

export function SiteChromeHeader({
  overlay = false,
  minimal = false,
  clockTime = "22:14",
  clockLocation,
  policyCode,
  policyRules,
  policyTitleEn,
  policyTitleVi,
  onOpenPolicy,
}: {
  overlay?: boolean;
  minimal?: boolean;
  clockTime?: string;
  clockLocation?: string;
  policyCode?: string;
  policyRules?: PolicyRuleDisplay[];
  policyTitleEn?: string;
  policyTitleVi?: string;
  onOpenPolicy?: () => void;
}) {
  const { locale, toggleLocale, theme, toggleTheme, t } = useLocale();
  const pathname = usePathname();
  const [policyOpen, setPolicyOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const handleHandbook = () => {
    if (onOpenPolicy) onOpenPolicy();
    else setPolicyOpen(true);
  };

  return (
    <>
      <header className={`sr-header ${overlay ? "sr-header-overlay" : ""}`}>
        <Link href="/" className="sr-home-link">
          <Brand />
          <span className="sr-only"> Home</span>
        </Link>

        <ShiftClock time={clockTime} location={clockLocation ?? t("city")} />

        <nav className="sr-nav" aria-label="Primary navigation">
          {!minimal && (
            <div className="sr-nav sr-nav-desktop">
              <Link href="/dashboard" className="sr-nav-link" aria-current={pathname === "/dashboard" ? "page" : undefined}>
                {t("dashboard")}
              </Link>
              <Link href="/trainer" className="sr-nav-link" aria-current={pathname?.startsWith("/trainer") ? "page" : undefined}>
                {t("trainer")}
              </Link>
              <Link href="/pricing" className="sr-nav-link" aria-current={pathname === "/pricing" ? "page" : undefined}>
                {t("pricing")}
              </Link>
              <Link href="/login" className="sr-nav-link" aria-current={pathname === "/login" ? "page" : undefined}>
                {t("signIn")}
              </Link>
            </div>
          )}

          <button
            type="button"
            className={`sr-nav-link ${!minimal ? "sr-handbook-desktop" : ""}`}
            onClick={handleHandbook}
            data-testid="handbook-btn"
          >
            <span>{t("handbook")}</span>
            <ArrowUpRight size={13} />
          </button>

          {!minimal && (
            <button
              type="button"
              className="sr-lang-btn"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              title={theme === "dark" ? "Light mode" : "After Hours dark mode"}
            >
              {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          )}

          <button
            type="button"
            className="sr-lang-btn"
            onClick={toggleLocale}
            data-testid="lang-toggle"
            aria-label={locale === "en" ? "VI: Switch language to Vietnamese" : "EN: Chuyển sang tiếng Anh"}
          >
            {locale === "en" ? "VI" : "EN"}
          </button>

          {!minimal && (
            <button
              type="button"
              className="sr-mobile-menu-btn"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Toggle navigation menu"
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          )}
        </nav>
      </header>

      {menuOpen && !minimal && (
        <div
          style={{
            position: "fixed",
            inset: "var(--sr-head) 0 0 0",
            zIndex: 50,
            background: "var(--sr-bg)",
            padding: "24px var(--sr-pad)",
            display: "flex",
            flexDirection: "column",
            gap: 12,
            borderTop: "1px solid var(--sr-rule)",
          }}
        >
          <Link href="/simulate/missing-booking" className="sr-btn-primary" onClick={() => setMenuOpen(false)}>
            {t("beginShift")} <ArrowUpRight size={16} />
          </Link>
          <Link href="/dashboard" className="sr-nav-link" onClick={() => setMenuOpen(false)}>{t("dashboard")}</Link>
          <Link href="/trainer" className="sr-nav-link" onClick={() => setMenuOpen(false)}>{t("trainer")}</Link>
          <Link href="/trainer/scenarios" className="sr-nav-link" onClick={() => setMenuOpen(false)}>
            {locale === "vi" ? "Tạo tình huống" : "Scenario Builder"}
          </Link>
          <Link href="/trainer/policies" className="sr-nav-link" onClick={() => setMenuOpen(false)}>
            {locale === "vi" ? "Quản lý quy định" : "Policy Studio"}
          </Link>
          <Link href="/pricing" className="sr-nav-link" onClick={() => setMenuOpen(false)}>{t("pricing")}</Link>
          <Link href="/admin" className="sr-nav-link" onClick={() => setMenuOpen(false)}>{t("admin")}</Link>
          <Link href="/settings" className="sr-nav-link" onClick={() => setMenuOpen(false)}>{t("settings")}</Link>
          <button
            type="button"
            className="sr-nav-link"
            style={{ justifyContent: "flex-start" }}
            onClick={() => {
              setMenuOpen(false);
              handleHandbook();
            }}
          >
            <span>{t("handbook")}</span>
            <ArrowUpRight size={13} />
          </button>
          <Link href="/login" className="sr-nav-link" onClick={() => setMenuOpen(false)}>{t("signIn")}</Link>
        </div>
      )}

      {!onOpenPolicy && (
        <PolicyDialog
          open={policyOpen}
          onClose={() => setPolicyOpen(false)}
          code={policyCode}
          titleEn={policyTitleEn}
          titleVi={policyTitleVi}
          rules={policyRules}
        />
      )}
    </>
  );
}

export function SiteChromeFooter({ statusNote }: { statusNote?: string }) {
  const { locale, t } = useLocale();
  return (
    <footer className="sr-footer">
      <span>
        Palm House &nbsp;/&nbsp; {locale === "vi" ? "Lễ tân" : "Front desk"}
      </span>
      <span style={{ display: "inline-flex", gap: 18, flexWrap: "wrap", alignItems: "center" }}>
        <span>{t("demoBanner")}</span>
        <Link href="/privacy" style={{ textDecoration: "underline", textUnderlineOffset: 3 }}>
          {t("privacy")}
        </Link>
        <Link href="/terms" style={{ textDecoration: "underline", textUnderlineOffset: 3 }}>
          {locale === "vi" ? "Điều khoản" : "Terms"}
        </Link>
      </span>
      <span className="sr-mono" style={{ fontSize: 12 }}>
        {statusNote ?? `${t("nightShift")} 01`}
      </span>
    </footer>
  );
}
