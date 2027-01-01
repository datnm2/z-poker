"use client";

import type { ReactNode } from "react";
import { useI18n } from "@/providers/i18n-provider";
import { Icon } from "@/components/ui/icon";
import type { GameResult } from "@/types/database";

type Size = "sm" | "lg";

const SIZES: Record<Size, string> = {
  sm: "h-[22px] px-2 text-[11px]",
  lg: "h-7 px-3 text-[13px]",
};

const TONES = {
  neutral: "bg-tile",
  jackpot: "bg-[#fce08f] text-[#4a2c00]",
  hot: "bg-streak-surface text-streak",
  cold: "bg-cold-surface text-cold",
  good: "bg-success-surface text-success",
  bad: "bg-danger-surface text-danger",
};

export function Chip({
  tone = "neutral",
  size = "sm",
  label,
  children,
}: {
  tone?: keyof typeof TONES;
  size?: Size;
  /** Read out instead of the content, when the icon carries the meaning. */
  label?: string;
  children: ReactNode;
}) {
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      title={label}
      className={`inline-flex flex-shrink-0 items-center gap-1 whitespace-nowrap rounded-full font-bold tabular-nums ${SIZES[size]} ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}

/** Chips waiting in a player's jackpot. Renders nothing when it is empty. */
export function JackpotChip({ amount, size = "sm" }: { amount: number; size?: Size }) {
  const { t } = useI18n();
  if (amount <= 0) return null;
  return (
    <Chip tone="jackpot" size={size} label={`${t("session.jackpotTotal")}: ${amount}`}>
      <Icon name="pot" size={size === "lg" ? 15 : 13} />
      {amount}
    </Chip>
  );
}

/** Current run of wins (positive) or losses. Shown from three in a row. */
export function StreakChip({ streak, size = "sm" }: { streak: number; size?: Size }) {
  const { t } = useI18n();
  const n = Math.abs(streak);
  if (n < 3) return null;
  const hot = streak > 0;
  return (
    <Chip
      tone={hot ? "hot" : "cold"}
      size={size}
      label={t(hot ? "streak.wins" : "streak.losses").replace("{n}", String(n))}
    >
      <Icon name={hot ? "flame" : "snow"} size={size === "lg" ? 15 : 13} />
      {n}
    </Chip>
  );
}

/** Last five results, newest first: filled is a win, outlined a loss. */
export function FormDots({ results }: { results: GameResult[] }) {
  const { t } = useI18n();
  if (results.length === 0) return null;
  const last = results.slice(0, 5);
  const label = `${t("leaderboard.recentForm")}: ${last.join(" ")}`;
  return (
    <span role="img" aria-label={label} title={label} className="inline-flex items-center gap-[3px]">
      {last.map((r, i) => (
        <span
          key={i}
          className={`h-[7px] w-[7px] rounded-full ${
            r === "W" ? "bg-success" : r === "L" ? "border-[1.5px] border-danger" : "bg-muted"
          }`}
        />
      ))}
    </span>
  );
}
