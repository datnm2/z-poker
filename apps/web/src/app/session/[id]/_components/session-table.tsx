"use client";

import type { ReactNode } from "react";
import { useI18n } from "@/providers/i18n-provider";
import { Felt } from "./felt";
import { PlayerSeat } from "./player-seat";
import type { PlayerRow } from "./types";

interface Props {
  players: PlayerRow[];
  myId: string | undefined;
  dealerId: string;
  onSelect: (sessionPlayerId: string) => void;
  /** When set, an empty "+" seat is shown. */
  onAddPlayer?: () => void;
  /** Controls on the felt, under the seats. */
  children?: ReactNode;
}

export function SessionTable({ players, myId, dealerId, onSelect, onAddPlayer, children }: Props) {
  const { t } = useI18n();

  return (
    <Felt className="px-4">
      <div className="relative flex min-h-[26rem] flex-col gap-6">
        <div className="grid flex-1 grid-cols-3 content-start gap-x-2 gap-y-3">
          {players.map((row) => (
            <PlayerSeat
              key={row.id}
              row={row}
              isMe={row.playerId === myId}
              isDealer={row.playerId === dealerId}
              onSelect={() => onSelect(row.id)}
            />
          ))}
          {onAddPlayer && (
            <button
              type="button"
              onClick={onAddPlayer}
              className="flex min-w-0 flex-col items-center gap-1 rounded-2xl py-1 text-white transition active:scale-95"
            >
              <span aria-hidden className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-white/60 text-2xl">
                +
              </span>
              <span className="text-center text-xs leading-4 text-white/80">{t("session.manage.addPlayer")}</span>
            </button>
          )}
        </div>
        {players.length === 0 && (
          <p className="text-center text-sm text-white/80">{t("session.empty")}</p>
        )}
        {children}
      </div>
    </Felt>
  );
}
