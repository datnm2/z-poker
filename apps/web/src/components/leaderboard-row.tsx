"use client";

import type { ReactNode, Ref } from "react";
import Link from "next/link";
import { useI18n } from "@/providers/i18n-provider";
import { Avatar } from "@/components/ui/avatar";
import { NumberCard } from "@/components/ui/playing-card";
import { TierBadge } from "@/components/tier-badge";

interface Props {
  rank: number;
  name: string;
  avatarUrl: string | null;
  elo: number;
  isMe?: boolean;
  /** Omit for a row that leads nowhere, such as a demo. */
  href?: string;
  onClick?: () => void;
  /** Figure on the right; the Elo unless given. */
  value?: ReactNode;
  valueClass?: string;
  /** Under the figure. */
  note?: ReactNode;
  /** After the name. */
  nameExtra?: ReactNode;
  /** After the tier tag. */
  extra?: ReactNode;
  /** Across the bottom of the row. */
  footer?: ReactNode;
  showStars?: boolean;
  /** Position in the list, to stagger the entrance. */
  index?: number;
  rowRef?: Ref<HTMLLIElement>;
}

/** One line of any ranking: leaderboard, past season, chip stack. */
export function LeaderboardRow({ rowRef, ...p }: Props) {
  const { t } = useI18n();
  const className = `flex min-h-[64px] items-center gap-2.5 rounded-2xl bg-card px-3 py-2.5 ${
    p.isMe ? "ring-2 ring-inset ring-accent" : ""
  }`;
  const body = (
    <>
      <NumberCard rank={p.rank} />
      <Avatar name={p.name || "?"} src={p.avatarUrl} size={36} />
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-sm font-bold">{p.name}</span>
          {p.isMe && (
            <span className="flex-shrink-0 rounded-full bg-accent px-1.5 py-px text-[10px] font-extrabold text-accent-contrast">
              {t("leaderboard.you")}
            </span>
          )}
          {p.nameExtra}
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
          <TierBadge elo={p.elo} showStars={p.showStars} />
          {p.extra}
        </span>
        {p.footer}
      </span>
      <span className="flex flex-shrink-0 flex-col items-end gap-1.5">
        <span className={`font-mono text-base font-bold leading-none tabular-nums ${p.valueClass ?? ""}`}>
          {p.value ?? p.elo}
        </span>
        {p.note}
      </span>
    </>
  );

  return (
    <li ref={rowRef} className="animate-slide-in" style={{ animationDelay: `${Math.min(p.index ?? 0, 12) * 40}ms` }}>
      {p.href ? (
        <Link href={p.href} onClick={p.onClick} className={`${className} transition-transform duration-150 active:scale-[0.98]`}>
          {body}
        </Link>
      ) : (
        <div className={className}>{body}</div>
      )}
    </li>
  );
}
