"use client";

import { useI18n } from "@/providers/i18n-provider";
import type { Locale } from "@/i18n/translations";

const labels: Record<Locale, string> = {
  en: "EN",
  vi: "VI",
};

export function LanguageSwitcher() {
  const { locale, setLocale } = useI18n();
  const next: Locale = locale === "en" ? "vi" : "en";

  return (
    <button
      onClick={() => setLocale(next)}
      aria-label={`Switch language to ${labels[next]}`}
      title={`Switch to ${labels[next]}`}
      className="inline-flex h-9 min-w-9 items-center justify-center rounded-full bg-card px-2 text-[11px] font-semibold text-foreground transition active:scale-[0.95]"
    >
      {labels[locale]}
    </button>
  );
}
