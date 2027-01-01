"use client";

import { useI18n } from "@/providers/i18n-provider";
import { TierProgress } from "@/components/tier-progress";
import { Chip } from "@/components/ui/stat-chips";
import { Icon } from "@/components/ui/icon";
import { getEloTier, getSessionTitle } from "@/lib/ranks";
import type { PlayerRow } from "./types";

/**
 * The story behind one player's result: session title, streak and jackpot
 * effects, and where their Elo now sits within the rank ladder.
 */
export function ResultDetails({
  row,
  place,
  playerCount,
  buyIn,
}: {
  row: PlayerRow;
  /** 1-based final position. */
  place: number;
  playerCount: number;
  buyIn: number;
}) {
  const { t } = useI18n();
  const { eloBefore, eloAfter, streakBonus } = row;
  const jackpot = row.jackpotPaid ?? 0;
  const title = row.chipsEnd != null ? getSessionTitle(place - 1, playerCount, row.chipsEnd, buyIn) : null;

  return (
    <div className="mt-4 rounded-2xl bg-card p-4 text-center">
      <p className="text-sm font-bold">
        {t("session.results.place").replace("{n}", String(place))}
        {title && (
          <span className={"ml-1 text-muted"}>
            · {t(title.key)}
          </span>
        )}
      </p>
      {((streakBonus != null && streakBonus !== 0) || jackpot > 0) && (
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {streakBonus != null && streakBonus !== 0 && (
            <Chip tone={streakBonus > 0 ? "hot" : "cold"}>
              <Icon name={streakBonus > 0 ? "flame" : "snow"} size={13} />
              {t(streakBonus > 0 ? "session.streakIncluded.win" : "session.streakIncluded.loss").replace(
                "{bonus}",
                `${streakBonus > 0 ? "+" : ""}${streakBonus}`,
              )}
            </Chip>
          )}
          {jackpot > 0 && (
            <Chip tone="jackpot">
              <Icon name="pot" size={13} />
              {t("session.fx.jackpot")} +{jackpot}
            </Chip>
          )}
        </div>
      )}
      {eloBefore != null && eloAfter != null && (
        <div className="mt-4 space-y-2 empty:hidden">
          {getEloTier(eloBefore).key !== getEloTier(eloAfter).key && (
            <p className={`text-xs font-bold ${eloAfter > eloBefore ? "text-success" : "text-danger"}`}>
              {t(eloAfter > eloBefore ? "session.rankedUp" : "session.rankedDown")}
            </p>
          )}
          <TierProgress elo={eloAfter} />
        </div>
      )}
    </div>
  );
}
