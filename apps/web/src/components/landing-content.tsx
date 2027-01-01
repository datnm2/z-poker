"use client";

import Link from "next/link";
import { useAuth } from "@/providers/auth-provider";
import { useI18n } from "@/providers/i18n-provider";
import { BottomNav } from "@/components/bottom-nav";
import { CardPodium } from "@/components/card-podium";
import { LeaderboardRow } from "@/components/leaderboard-row";
import { TierList } from "@/components/tier-list";
import { Icon } from "@/components/ui/icon";
import { MedalCard, NumberCard } from "@/components/ui/playing-card";
import { Chip, FormDots } from "@/components/ui/stat-chips";
import type { GameResult } from "@/types/database";

const MOCK_PLAYERS: { name: string; elo: number; form: GameResult[] }[] = [
  { name: "Cá Mập", elo: 1685, form: [] },
  { name: "Tay Săn", elo: 1412, form: [] },
  { name: "Lão Làng", elo: 1328, form: [] },
  { name: "Tay Mơ", elo: 1262, form: ["W", "L", "W", "W", "L"] },
  { name: "Lính Mới", elo: 1188, form: ["L", "L", "W", "L", "W"] },
];

const HOW_STEPS = ["landing.how1", "landing.how2", "landing.how3"] as const;

const WHY_CARDS = [
  { icon: "clock", titleKey: "landing.why1.title", bodyKey: "landing.why1.body" },
  { icon: "chart", titleKey: "landing.why2.title", bodyKey: "landing.why2.body" },
  { icon: "team", titleKey: "landing.why3.title", bodyKey: "landing.why3.body" },
] as const;

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://zpoker.vercel.app";

const LANDING_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Z-Poker",
  url: SITE_URL,
  description:
    "Office lunch-break poker tracker with long-term Elo rating, isolated per company email domain. Virtual chips only — for fun, not gambling.",
  applicationCategory: "GameApplication",
  operatingSystem: "Web",
  inLanguage: ["vi", "en"],
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
  author: {
    "@type": "Organization",
    name: "Dat Light Solution",
    url: "https://dat09vn.com",
  },
};

const GoogleIcon = () => (
  <svg className="h-5 w-5" viewBox="0 0 24 24">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
  </svg>
);

export type LandingVariant = "public" | "authed";

export function LandingContent({ variant = "public" }: { variant?: LandingVariant }) {
  const { t } = useI18n();
  const { signInWithGoogle } = useAuth();
  const showSignIn = variant === "public";

  return (
    <div className={`mx-auto w-full max-w-lg px-4 pt-16 ${showSignIn ? "pb-12" : "pb-safe-nav"}`}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(LANDING_JSON_LD) }}
      />

      {/* Hero */}
      <section className="flex flex-col items-center text-center">
        <div className="animate-pop-in flex items-center justify-center pb-2" aria-hidden>
          <MedalCard place={2} fontSize={30} className="-mr-3 translate-y-1 -rotate-12 shadow-lg" />
          <MedalCard place={1} fontSize={34} className="z-10 shadow-xl" />
          <MedalCard place={3} fontSize={30} className="-ml-3 translate-y-1 rotate-12 shadow-lg" />
        </div>
        <h1 className="mt-2 text-4xl font-black tracking-tight text-accent">
          Z-Poker
        </h1>
        <p className="mt-3 text-balance text-xl font-bold leading-snug text-foreground">
          {t("landing.headline")}
        </p>
        <p className="mt-3 max-w-md text-balance text-sm leading-relaxed text-muted">
          {t("landing.subhead")}
        </p>

        {showSignIn && (
          <button
            onClick={signInWithGoogle}
            className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-accent px-6 py-3 text-base font-bold text-accent-contrast shadow-lg shadow-accent/30 transition-all duration-150 active:scale-[0.97]"
          >
            <GoogleIcon />
            {t("login.signInGoogle")}
          </button>
        )}
        <Link
          href="/guide"
          className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-accent underline underline-offset-4 active:text-accent-strong"
        >
          {t("landing.ctaGuide")}
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 5l7 7-7 7M5 12h15" />
          </svg>
        </Link>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
          <Chip>{t("landing.domainPill")}</Chip>
          <Chip tone="good">{t("landing.funPill")}</Chip>
        </div>
      </section>

      {/* Why Z-Poker — core insight */}
      <section className="mt-10">
        <h2 className="mb-3 text-lg font-bold">{t("landing.whyTitle")}</h2>
        <div className="space-y-2">
          {WHY_CARDS.map((card, i) => (
            <div
              key={card.titleKey}
              className="animate-slide-in rounded-2xl bg-card p-4"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <div className="flex gap-3">
                <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-tile text-accent">
                  <Icon name={card.icon} size={20} />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold text-foreground">{t(card.titleKey)}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{t(card.bodyKey)}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Mock leaderboard preview */}
      <section className="mt-10">
        <h2 className="mb-3 text-lg font-bold">{t("landing.previewTitle")}</h2>
        <CardPodium
          linked={false}
          hint={t("landing.previewDemo")}
          entries={MOCK_PLAYERS.slice(0, 3).map((p) => ({
            ...p,
            id: p.name,
            avatarUrl: null,
            stats: [{ label: "Elo", value: p.elo }],
          }))}
        />
        <ol className="mt-4 space-y-2">
          {MOCK_PLAYERS.slice(3).map((p, i) => (
            <LeaderboardRow
              key={p.name}
              rank={i + 4}
              index={i}
              name={p.name}
              avatarUrl={null}
              elo={p.elo}
              note={<FormDots results={p.form} />}
            />
          ))}
        </ol>
      </section>

      {/* Rank ladder */}
      <section className="mt-10">
        <h2 className="mb-3 text-lg font-bold">{t("landing.tiersTitle")}</h2>
        <div className="rounded-2xl bg-card px-4 py-1">
          <TierList />
        </div>
      </section>

      {/* How it works */}
      <section className="mt-10">
        <h2 className="mb-3 text-lg font-bold">{t("landing.howTitle")}</h2>
        <div className="space-y-2">
          {HOW_STEPS.map((key, i) => (
            <div key={key} className="flex min-h-16 items-center gap-3 rounded-2xl bg-card px-4 py-3">
              <NumberCard rank={i + 1} />
              <span className="text-sm font-medium">{t(key)}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Disclaimer — for fun, no real money */}
      <section className="mt-10 rounded-2xl bg-card p-4">
        <h3 className="text-sm font-bold text-success">{t("landing.disclaimerTitle")}</h3>
        <p className="mt-1 text-xs leading-relaxed text-muted">{t("landing.disclaimerBody")}</p>
      </section>

      {/* Footer CTA repeat — only for public variant */}
      {showSignIn && (
        <section className="mt-6 rounded-2xl bg-card p-5 text-center">
          <p className="text-base font-bold text-foreground">{t("landing.footerCta")}</p>
          <button
            onClick={signInWithGoogle}
            className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-accent px-6 py-3 text-base font-bold text-accent-contrast shadow-lg shadow-accent/30 transition-all duration-150 active:scale-[0.97]"
          >
            <GoogleIcon />
            {t("login.signInGoogle")}
          </button>
        </section>
      )}

      {!showSignIn && <BottomNav />}
    </div>
  );
}
