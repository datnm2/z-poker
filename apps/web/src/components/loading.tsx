"use client";

import { useEffect, useId, useState } from "react";
import type { CSSProperties } from "react";
import { useLoading } from "@/providers/loading-provider";
import { useI18n } from "@/providers/i18n-provider";

type LoadingProps = {
  size?: "sm" | "md" | "lg";
  fullscreen?: boolean;
  className?: string;
  /**
   * "global" (default) participates in the app-wide loading registry —
   * hides attribution UI (e.g. PoweredByBadge). Use "local" for small
   * inline/partial loaders that shouldn't affect the whole app.
   */
  scope?: "global" | "local";
};

const SIZE: Record<NonNullable<LoadingProps["size"]>, string> = {
  sm: "h-5 w-5",
  md: "h-10 w-10",
  lg: "h-16 w-16",
};

const SUITS = [
  { char: "\u2660", name: "spade" },
  { char: "\u2665", name: "heart" },
  { char: "\u2663", name: "club" },
  { char: "\u2666", name: "diamond" },
] as const;

function CardOrbit({ variant }: { variant: "md" | "lg" }) {
  return (
    <div
      role="status"
      aria-label="Loading"
      className={`card-orbit-stage card-orbit--${variant}`}
    >
      <div className="card-orbit-ring">
        {SUITS.map((node, i) => {
          const style: CSSProperties = {
            animationDelay: `${(-i * 3.2) / 4}s`,
          };
          return (
            <div
              key={node.name}
              className={`pcard pcard--${node.name}`}
              style={style}
            >
              <span className="pcard-corner pcard-corner--tl">
                <span className="pcard-rank">A</span>
                <span className="pcard-mini">{node.char}</span>
              </span>
              <span className="pcard-suit">{node.char}</span>
              <span className="pcard-corner pcard-corner--br">
                <span className="pcard-rank">A</span>
                <span className="pcard-mini">{node.char}</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// The five community cards from the Figma splash screen.
const SPLASH_CARDS = [
  { rank: "Q", suit: "\u2660", red: false },
  { rank: "4", suit: "\u2666", red: true },
  { rank: "J", suit: "\u2666", red: true },
  { rank: "J", suit: "\u2665", red: true },
  { rank: "K", suit: "\u2665", red: true },
];

function SplashTable() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="flex aspect-square w-[min(88vw,342px)] items-center justify-center rounded-full bg-[#66bf5a] shadow-[0_10px_30px_rgba(0,0,0,0.4)]"
    >
      <div aria-hidden className="flex gap-1.5">
        {SPLASH_CARDS.map((card, i) => (
          <span
            key={`${card.rank}${card.suit}`}
            className={`animate-deal flex h-14 w-10 flex-col items-center justify-between rounded-sm bg-white py-1 leading-none shadow-md ${
              card.red ? "text-red-600" : "text-black"
            }`}
            style={{ animationDelay: `${i * 120}ms` }}
          >
            <span className="font-display text-xs font-bold">{card.rank}</span>
            <span className="text-lg leading-none">{card.suit}</span>
            <span className="rotate-180 font-display text-xs font-bold">{card.rank}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export function Loading({ size = "md", fullscreen, className = "", scope = "global" }: LoadingProps) {
  const { begin, end } = useLoading();
  const { t } = useI18n();
  const id = useId();
  const [tipIndex, setTipIndex] = useState(0); // Start with 0 for SSR consistency

  useEffect(() => {
    begin(id, scope);
    return () => end(id);
  }, [begin, end, id, scope]);

  useEffect(() => {
    // Randomize tip index after hydration (client-only)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: random only valid post-hydration
    setTipIndex(Math.floor(Math.random() * 20));
  }, []);

  if (size === "sm") {
    return (
      <div className="flex flex-1 items-center justify-center py-10">
        <div
          role="status"
          aria-label="Loading"
          className={`poker-chip animate-chip-spin ${SIZE.sm} ${className}`}
        />
      </div>
    );
  }

  if (fullscreen) {
    const tips = t("loading.tips") as unknown as string[];
    const tip = tips[tipIndex % tips.length];

    return (
      <div className={`flex min-h-dvh flex-col ${className}`}>
        <div className="flex flex-1 flex-col items-center justify-center gap-8 px-6">
          <SplashTable />
          <p className="max-w-[16rem] text-center text-[13px] font-medium italic text-muted">
            &ldquo;{tip}&rdquo;
          </p>
        </div>
        <div className="mb-8 bg-card px-6 py-3 text-center">
          <p className="font-display text-sm font-bold">Z-Poker</p>
          <p className="mt-1 text-xs text-muted">
            {t("footer.poweredBy")} {t("footer.brand")}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 items-center justify-center py-10">
      <div className={className}>
        <CardOrbit variant={size} />
      </div>
    </div>
  );
}
