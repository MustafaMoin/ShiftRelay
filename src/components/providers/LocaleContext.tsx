"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { UI_STRINGS, type UILocale } from "@/modules/i18n/dictionary";

interface LocaleContextValue {
  locale: UILocale;
  setLocale: (next: UILocale) => void;
  toggleLocale: () => void;
  theme: "dark" | "light";
  toggleTheme: () => void;
  t: (key: keyof typeof UI_STRINGS.en) => string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<UILocale>("en");
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    try {
      const savedLocale = localStorage.getItem("sr_locale");
      if (savedLocale === "vi" || savedLocale === "en") setLocaleState(savedLocale);
      const savedTheme = localStorage.getItem("sr_theme");
      if (savedTheme === "light" || savedTheme === "dark") {
        setTheme(savedTheme);
        document.documentElement.setAttribute("data-theme", savedTheme);
      }
    } catch {
      // Storage blocked — keep default
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = (next: UILocale) => {
    setLocaleState(next);
    document.documentElement.lang = next;
    try {
      localStorage.setItem("sr_locale", next);
    } catch {
      // Ignore
    }
  };

  const toggleLocale = () => setLocale(locale === "en" ? "vi" : "en");

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("sr_theme", next);
    } catch {
      // Ignore
    }
  };

  const t = (key: keyof typeof UI_STRINGS.en) => UI_STRINGS[locale][key];

  return (
    <LocaleContext.Provider value={{ locale, setLocale, toggleLocale, theme, toggleTheme, t }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error("useLocale must be used inside LocaleProvider");
  }
  return ctx;
}
