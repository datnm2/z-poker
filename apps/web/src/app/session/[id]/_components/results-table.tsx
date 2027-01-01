"use client";

import { useI18n } from "@/providers/i18n-provider";
import { RankCard, RankPill, rankTone } from "./rank-card";
import { getEloTier } from "@/lib/ranks";
import { Felt } from "./felt";
import type { PlayerRow } from "./types";

interface Props {
  /** Sorted by chips, high first: the index is the final place. */
  players: PlayerRow[];
  buyIn: number;
  /** Stagger the rows in, only at the moment the session is locked. */
  justLocked: boolean;
  onSelect: (sessionPlayerId: string) => void;
}

/** Final standings of a locked session, listed on the felt. */
export function ResultsTable({ players, buyIn, justLocked, onSelect }: Props) {
  const { t } = useI18n();

  return (
    <Felt className="px-5">
      <h2 className="sr-only">{t("session.results")}</h2>
      <ol className="relative space-y-3">
        {players.map((row, index) => {
          const place = index + 1;
          const tone = rankTone(place);
          const eloDelta = row.eloAfter != null && row.eloBefore != null ? row.eloAfter - row.eloBefore : null;
          const elo = row.eloAfter ?? row.player.elo;
          const tierUp =
            eloDelta != null && getEloTier(row.eloBefore!).key !== getEloTier(elo).key ? eloDelta > 0 : null;
          const chipDelta = row.chipsEnd != null ? row.chipsEnd - buyIn : null;
          const delay = index * 120;
          // A positive streak bonus only ever comes from a winning run.
          const streak = row.streakBonus ?? 0;
          const fire = streak > 0 ? `${t("session.fx.winStreak")} +${streak}` : null;
          const paid = row.jackpotPaid ?? 0;
          const jackpot = paid > 0 ? `${t("session.fx.jackpot")} +${paid}` : null;

          return (
            <li
              key={row.id}
              className={`${justLocked ? "animate-slide-in" : ""} ${fire || jackpot ? "pt-2.5" : ""}`}
              style={justLocked ? { animationDelay: `${delay}ms`, opacity: 0, animationFillMode: "forwards" } : undefined}
            >
              <RankCard
                place={place}
                name={row.player.name}
                avatarUrl={row.player.avatarUrl}
                fire={fire}
                jackpot={jackpot}
                onClick={() => onSelect(row.id)}
                subtitle={
                  <>
                    {t("session.results.place").replace("{n}", String(place))}
                    {place === 1 && ` · ${t("session.results.chipLeader")}`}
                  </>
                }
                // Final chips, with profit or loss against the buy-in.
                value={row.chipsEnd ?? "–"}
                valueNote={
                  chipDelta != null && (
                    <span
                      className={`text-xs tabular-nums ${tone.podium ? "font-black" : "font-semibold"} ${chipDelta >= 0 ? tone.up : tone.down}`}
                    >
                      {chipDelta >= 0 ? "+" : ""}
                      {chipDelta} {t("sessions.history.chips")}
                    </span>
                  )
                }
                footerStart={<RankPill elo={elo} place={place} change={tierUp} />}
                footerEnd={
                  <span className="flex flex-shrink-0 items-center gap-1.5 tabular-nums">
                    <span className={`text-xs ${tone.muted}`}>{t("session.elo")}</span>
                    {/* Top three: moving gradient in the metal of their place. */}
                    <span className={`font-mono text-sm ${tone.metal ? `${tone.metal} font-black` : "font-bold"}`}>{elo}</span>
                    {eloDelta != null && (
                      <span className={`font-mono text-xs font-bold ${eloDelta >= 0 ? tone.up : tone.down}`}>
                        ({eloDelta >= 0 ? "+" : ""}
                        {eloDelta})
                      </span>
                    )}
                  </span>
                }
              />
            </li>
          );
        })}
      </ol>
    </Felt>
  );
}
