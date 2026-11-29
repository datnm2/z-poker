"use client";

import { useI18n } from "@/providers/i18n-provider";
import { Avatar } from "@/components/ui/avatar";
import { ChipBadge } from "@/components/ui/badges";
import { getEloTier } from "@/lib/ranks";
import type { TranslationKey } from "@/i18n/translations";
import type { PlayerRow } from "./types";

// Only the top three titles earn a hashtag, each with its own gradient.
const TITLE_TAGS: Partial<Record<TranslationKey, { key: TranslationKey; gradient: string }>> = {
  "rank.godlike": { key: "session.seat.tag.godlike", gradient: "title-tag--godlike" },
  "rank.predator": { key: "session.seat.tag.predator", gradient: "title-tag--predator" },
  "rank.veteran": { key: "session.seat.tag.veteran", gradient: "title-tag--veteran" },
};

interface Props {
  row: PlayerRow;
  isMe: boolean;
  isDealer: boolean;
  onSelect: () => void;
}

/** One player around the table. Text is always light: it sits on green felt. */
export function PlayerSeat({ row, isMe, isDealer, onSelect }: Props) {
  const { t } = useI18n();
  const { player, chipsEnd } = row;
  const entered = chipsEnd != null;
  const ring = isMe ? "ring-white" : "ring-blue-500";
  const tag = TITLE_TAGS[getEloTier(player.elo).key];

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={`${player.name}: ${entered ? `${chipsEnd} ${t("sessions.history.chips")}` : t("session.seat.notEntered")}`}
      className="flex min-w-0 flex-col items-center gap-1 rounded-2xl py-1 text-white transition active:scale-95"
    >
      <span className="relative">
        <Avatar name={player.name} src={player.avatarUrl} size={56} className={`ring-2 ${ring}`} />
        {isDealer && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src="/figma/dealer.png"
            alt={t("session.dealer")}
            width={20}
            height={20}
            className="absolute -right-1.5 -top-1 h-5 w-5 rounded-full"
          />
        )}
        {player.jackpot > 0 && (
          <span className="absolute -left-3 -top-1 rounded-full bg-amber-300 px-1 text-[10px] font-black leading-4 tabular-nums text-amber-950 shadow">
            💰{player.jackpot}
          </span>
        )}
      </span>
      <ChipBadge className={entered ? "" : "opacity-70"}>
        {entered ? chipsEnd : "–"}
        {entered && <span aria-hidden className="text-green-300">✓</span>}
      </ChipBadge>
      <span className="w-full truncate text-center text-xs leading-4">{player.name}</span>
      {/* Kept when empty so seats in a row stay level. */}
      <span className="flex h-4 w-full justify-center text-xs font-bold leading-4">
        {tag && <span className={`title-tag ${tag.gradient} max-w-full truncate`}>{t(tag.key)}</span>}
      </span>
    </button>
  );
}
