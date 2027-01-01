"use client";

import { useI18n } from "@/providers/i18n-provider";
import { Avatar } from "@/components/ui/avatar";
import { ChipBadge } from "@/components/ui/badges";
import { JackpotChip } from "@/components/ui/stat-chips";
import { TierBadge } from "@/components/tier-badge";
import type { PlayerRow } from "./types";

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
  const ring = isMe ? "ring-white" : "ring-white/50";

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
          <span
            role="img"
            aria-label={t("session.dealer")}
            title={t("session.dealer")}
            className="absolute -right-2 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-white font-display text-xs font-extrabold text-[#122715] ring-2 ring-[#122715]"
          >
            D
          </span>
        )}
        {player.jackpot > 0 && (
          <span className="absolute -left-5 -top-2">
            <JackpotChip amount={player.jackpot} />
          </span>
        )}
      </span>
      <ChipBadge className={entered ? "" : "opacity-70"}>
        {entered ? chipsEnd : "–"}
        {entered && <span aria-hidden className="text-green-300">✓</span>}
      </ChipBadge>
      <span className="w-full truncate text-center text-xs leading-4">{player.name}</span>
      <TierBadge elo={player.elo} size="xs" showStars={false} surface="felt" />
    </button>
  );
}
