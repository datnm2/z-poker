"use client";

import { useI18n } from "@/providers/i18n-provider";
import { Avatar } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { FormDots, JackpotChip, StreakChip } from "@/components/ui/stat-chips";
import { TierBadge } from "@/components/tier-badge";
import { getEloTier } from "@/lib/ranks";
import { winPercent } from "@/lib/stats";
import type { TranslationKey } from "@/i18n/translations";
import type { Player } from "@/types/database";

interface Props {
  player: Player & { rank: number | null };
  name: string;
  wins: number;
  totalGames: number;
}

// The photo is framed in the metal of a top-three rank.
const MEDAL_RING = ["border-medal-gold", "border-medal-silver", "border-medal-bronze"];

function Stat({ icon, value, label }: { icon: string; value: string | number; label: string }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-2 rounded-2xl bg-tile p-3 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={icon} alt="" width={40} height={40} className="h-10 w-10 object-cover" />
      <div>
        <dd className="font-mono text-sm font-bold tabular-nums">{value}</dd>
        <dt className="text-xs text-muted">{label}</dt>
      </div>
    </div>
  );
}

/** Identity card from the Figma profile: photo, tier bio, tags and three stats. */
export function ProfileCard({ player, name, wins, totalGames }: Props) {
  const { t } = useI18n();
  const tier = getEloTier(player.elo);
  const bioKey = tier.key.replace("rank.", "profile.bio.") as TranslationKey;
  const winRate = winPercent(wins, totalGames);

  return (
    <Card className="p-5">
      <div className="flex items-start gap-4">
        <span className={`rounded-full border-4 ${MEDAL_RING[(player.rank ?? 0) - 1] ?? "border-foreground/25"}`}>
          <Avatar name={name} src={player.avatarUrl} size={72} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="break-words text-2xl font-bold leading-tight">{name}</h2>
          <p className="mt-1 text-xs text-muted">{t(bioKey)}</p>
          <p className="mt-1 truncate text-xs text-muted/80">
            {player.email.replace(/^(.{2})[^@]+(@.+)$/, "$1***$2")}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <TierBadge elo={player.elo} size="lg" />
        <JackpotChip amount={player.jackpot} size="lg" />
        <StreakChip streak={player.currentStreak} size="lg" />
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-foreground/15 pt-3 text-xs text-muted">
        <span>
          {player.gamesPlayed} {t(player.gamesPlayed === 1 ? "leaderboard.game" : "leaderboard.games")}
        </span>
        {player.lastResults.length > 0 && (
          <span className="flex items-center gap-2">
            {t("leaderboard.recentForm")}
            <FormDots results={player.lastResults} />
          </span>
        )}
      </div>

      <dl className="mt-3 grid grid-cols-3 gap-2">
        <Stat icon="/figma/stat-elo.png" value={player.elo} label={t("session.elo")} />
        <Stat
          icon="/figma/stat-winrate.png"
          value={`${winRate}%`}
          label={totalGames > 0 ? `${t("profile.winRate")} (${wins}/${totalGames})` : t("profile.winRate")}
        />
        <Stat icon="/figma/stat-rank.png" value={player.rank ? `#${player.rank}` : "-"} label={t("profile.rank")} />
      </dl>
    </Card>
  );
}
