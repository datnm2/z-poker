"use client";

import { useI18n } from "@/providers/i18n-provider";
import { getDivisionInfo, getEloTier, getSessionTitle } from "@/lib/ranks";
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
          <span className={`ml-2 ${title.colorClass}`}>
            {title.icon} {t(title.key)}
          </span>
        )}
      </p>
      {streakBonus != null && streakBonus !== 0 && (
        <p className={`mt-1 text-xs italic ${streakBonus > 0 ? "text-gold" : "text-muted"}`}>
          {t(streakBonus > 0 ? "session.streakIncluded.win" : "session.streakIncluded.loss").replace(
            "{bonus}",
            `${streakBonus > 0 ? "🔥 +" : "❄️ "}${streakBonus}`,
          )}
        </p>
      )}
      {jackpot > 0 && (
        <p className="animate-jackpot-pop mt-1 text-xs font-bold text-gold">
          {t("session.jackpotWon")} {t("session.jackpotBonus").replace("{amount}", String(jackpot))}
        </p>
      )}
      {eloBefore != null && eloAfter != null && <TierProgress before={eloBefore} after={eloAfter} />}
    </div>
  );
}

function TierProgress({ before, after }: { before: number; after: number }) {
  const { t } = useI18n();
  const tier = getEloTier(after);
  const tierChanged = getEloTier(before).key !== tier.key;
  const up = after > before;
  const div = getDivisionInfo(after);

  return (
    <div className="mt-3 flex flex-col items-center gap-1.5">
      {tierChanged && (
        <span className={`text-xs font-semibold ${tier.colorClass}`}>
          {up ? "⬆" : "⬇"} {t(up ? "session.rankedUp" : "session.rankedDown")}: {tier.icon} {t(tier.key)}
        </span>
      )}
      {div.eloToNext !== null && (
        <div className="relative h-2 w-full rounded-full bg-track">
          <div
            className={`absolute inset-y-0 left-0 rounded-full ${tier.fillClass}`}
            style={{
              width: tier.hasDivisions
                ? `${(div.stars - 1) * 33.33 + div.progressPct * 0.3333}%`
                : `${div.progressPct}%`,
            }}
          />
          {tier.hasDivisions && (
            <>
              <div className="absolute inset-y-0 w-[2px] bg-black/50" style={{ left: "33.33%" }} />
              <div className="absolute inset-y-0 w-[2px] bg-black/50" style={{ left: "66.66%" }} />
            </>
          )}
        </div>
      )}
    </div>
  );
}
