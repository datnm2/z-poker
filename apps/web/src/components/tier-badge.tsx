"use client";

import type { CSSProperties, ReactNode } from "react";
import { useI18n } from "@/providers/i18n-provider";
import { getDivisionInfo, getEloTier } from "@/lib/ranks";
import "./tier-badge.css";

const VARIANTS = {
  "rank.godlike": "god",
  "rank.predator": "hunter",
  "rank.veteran": "vet",
  "rank.novice": "novice",
  "rank.rookie": "rookie",
  "rank.fish": "fish",
} as const;

type Variant = (typeof VARIANTS)[keyof typeof VARIANTS];

// Silhouettes drawn for the tags: a fan of cards, a howling wolf, an old man
// stroking his beard, a hand flicking a chip, a sprout and a fish.
const MOTIFS: Record<Variant, ReactNode> = {
  god: (
    <span className="fan" aria-hidden>
      <span className="k k1">
        <span>♠</span>
      </span>
      <span className="k k2">
        <span>♥</span>
      </span>
      <span className="k k3">
        <span>♣</span>
      </span>
    </span>
  ),
  hunter: (
    <svg className="wolf" viewBox="0 0 50 48" aria-hidden>
      <path d="M11 21L4 30l3.500.3L1.500 38l4 .2L0 48h36l-2.500-5.500 3-.5-4.500-6 2.500-1.500L29 27z" />
      <g transform="rotate(-46 21 29)">
        <g className="wh">
          <path d="M9 33C8.500 27 9 23 11 20L11.500 8.500 18 15.500 21.500 9.500 25 17c3 1 5 2.500 6.500 4.500L43 24.200q2.500.6 2.300 2.800L44 29.500 32.500 30.500 29 32 27 40 15 41z" />
          <path className="wj" d="M28 31l4.500.5 8 1.300q1 1.700-.8 2.700L31 37l-5 3z" />
          <path d="M26.500 22.300l4.200 1.600-3.700.7z" fill="#c81e1e" />
        </g>
      </g>
      <path className="ww" d="M42 5q3.500 3 3.500 8" />
      <path className="ww ww2" d="M46.500 1q5.500 5 5 13" />
    </svg>
  ),
  vet: (
    <svg className="sage" viewBox="0 0 58 50" aria-hidden>
      <path d="M10 22C3 27 0 37 0 50h31c0-8-4-15-10-20z" />
      <path d="M10.500 12C10.500 5.500 15 2 20.500 2 26 2 30 5 31 9.500l.5 2.500 4.500 5c.7 1.200 0 2.200-1.600 2.200H33l-1 4-14 3-8-5z" />
      <path d="M10.200 9.500C7.500 12 6.500 16 4.500 20.500l3-.5-.5 4 3-1.500 1.500 3 3.500-6.500c-2.500-2-3-5-2.500-9z" fill="#fff" />
      <path d="M24.500 11.500l9.500-3.300-1.500 4.200-7.500 1.600z" fill="#fff" />
      <g className="sb">
        <path d="M13.500 18C14 25 17.500 30.500 24 33.500 35 38 46 38 57 48 56 37 51 29 44 24.500 40 21.800 36.500 20.500 32 21 28 19.500 25 22 21 21.500 17.500 21 15.500 20 13.500 18z" fill="#fff" />
        <path d="M26 25.500q12 1 22 12" fill="none" stroke="#1c1206" strokeWidth="1.200" strokeLinecap="round" opacity=".45" />
      </g>
      <path className="sh" d="M22 56l6-20q-.8-2.500 1-4l6-5.500q1.600-1.200 2.600 0 .9 1.200-.4 2.500 1.700-.6 2.400.7.500 1.300-.9 2.300 1.500-.2 1.900 1 .3 1.300-1.200 2.100 1.200.1 1.300 1.200 0 1.200-1.500 1.900L35 41l-4 15z" />
    </svg>
  ),
  novice: (
    <svg className="flick" viewBox="0 0 40 46" aria-hidden>
      <path d="M3.500 46l1.500-10c-1.500-5 0-9.500 4-11l14-4.500c3-.8 5 2.800 2.300 4.500L20 28h11.500c3 0 3.500 4 .8 4.500 2.700.3 2.700 4.200 0 4.500 2.300.4 2.200 4-.3 4.300 1.800.6 1.500 3.500-.8 3.700L22 46z" />
      <g className="cj">
        <g className="cf">
          <circle cx="26" cy="10" r="8.500" />
          <circle cx="26" cy="10" r="5.800" fill="none" stroke="var(--tb)" strokeWidth="1.800" strokeDasharray="3.800 2.270" />
        </g>
      </g>
    </svg>
  ),
  rookie: (
    <svg className="sprout" viewBox="0 0 42 44" aria-hidden>
      <g className="sw">
        <path d="M19.300 45c.4-8 .4-13-.3-19h4c.7 6 .7 11 .3 19z" />
        <path className="l1" d="M21 28C19 17 11 11 0 12c1 11 9 18 21 16z" />
        <path className="l2" d="M21 24C20 11 28 3 42 3c0 13-8 22-21 21z" />
      </g>
    </svg>
  ),
  fish: (
    <svg className="fishy" viewBox="0 0 50 34" aria-hidden>
      <g className="fb">
        <path className="ft" d="M15 19L2 9q3.500 9.500 0 19z" />
        <path fillRule="evenodd" d="M11 19C17 9 26 6 33 8.500c5 1.800 8 6 9 10-2 5-5 8.500-10 10C25 31 17 28 11 19zM34 14a2.200 2.200 0 1 0 0 4.400a2.200 2.200 0 1 0 0-4.400" />
        <path d="M20 10q4-7 11-6l-1 5z" />
      </g>
      <circle className="b1" cx="45" cy="13" r="2.200" />
      <circle className="b1 b2" cx="48" cy="9" r="1.500" />
    </svg>
  ),
};

/** Light running around the edge, for the top tier only. */
const RING = (
  <svg className="glow" aria-hidden>
    <rect className="a" pathLength={100} />
    <rect className="b" pathLength={100} />
    <rect className="c" pathLength={100} />
  </svg>
);

interface Props {
  elo: number;
  size?: "xs" | "sm" | "lg";
  showStars?: boolean;
  /** What the tag sits on, when that does not follow the theme. */
  surface?: "theme" | "paper" | "felt";
  className?: string;
}

/** A player's tier, with the stars they have earned in it. */
export function TierBadge({ elo, size = "sm", showStars = true, surface = "theme", className = "" }: Props) {
  const { t } = useI18n();
  const tier = getEloTier(elo);
  const variant = VARIANTS[tier.key as keyof typeof VARIANTS] ?? "fish";
  const stars = showStars ? getDivisionInfo(elo).stars : 0;
  // Tags show the short name ("Thần Bài - Vua Trò Chơi" → "Thần Bài"); the full
  // name stays available as a tooltip.
  const fullName = String(t(tier.key));
  const shortName = fullName.split(/ - |! /)[0].replace(/!$/, "");
  // Derived from the Elo, so server and client render the same offset.
  const offset = -((Math.abs(Math.round(elo)) * 1.7) % 6).toFixed(1);

  return (
    <span
      className={`tg tg-${variant} tg-${size} tg--${surface} ${className}`}
      style={{ "--d": `${offset}s` } as CSSProperties}
      title={fullName}
    >
      {variant === "god" && RING}
      <span className="name">{shortName}</span>
      {MOTIFS[variant]}
      {stars > 0 && (
        <span className="s" role="img" aria-label={`${stars}/3`}>
          {"★".repeat(stars)}
        </span>
      )}
    </span>
  );
}
