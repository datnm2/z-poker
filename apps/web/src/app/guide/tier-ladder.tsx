"use client";

import { useI18n } from "@/providers/i18n-provider";
import { TierBadge } from "@/components/tier-badge";
import { TierList } from "@/components/tier-list";
import { TierProgress } from "@/components/tier-progress";
import { StreakChip } from "@/components/ui/stat-chips";
import { ELO_TIERS, getEloTier } from "@/lib/ranks";

/** The six tiers, with the reader's own one marked when signed in. */
export function TierLadder({ currentElo }: { currentElo?: number }) {
  const { t } = useI18n();
  const currentKey = currentElo != null ? getEloTier(currentElo).key : null;

  return (
    <div className="rounded-2xl bg-card p-4">
      <h3 className="mb-1 font-semibold">{t("guide.elo.tiers.title")}</h3>
      <TierList
        renderNote={(tier) =>
          tier.key === currentKey && (
            <span className="text-xs font-bold text-accent">
              {t("guide.elo.youAreHere")} · {currentElo}
            </span>
          )
        }
      />
      {currentElo != null && (
        <div className="mt-3 empty:hidden">
          <TierProgress elo={currentElo} />
        </div>
      )}
    </div>
  );
}

const ROW = "flex min-h-12 items-center justify-between gap-3 py-2 text-sm";
const FIGURE = "flex-shrink-0 font-mono text-sm font-bold tabular-nums";

/** How one tier splits into three stars, shown on Lão Luyện. */
export function StarLadder() {
  const { t } = useI18n();
  const tier = ELO_TIERS.find((x) => x.key === "rank.veteran")!;
  const step = (tier.maxElo - tier.minElo) / 3;
  return (
    <div className="rounded-2xl bg-card p-4">
      <h3 className="mb-1 font-semibold">{t("guide.stars.title")}</h3>
      <ul className="divide-y divide-foreground/10">
        {[0, 1, 2].map((i) => {
          const from = tier.minElo + i * step;
          return (
            <li key={i} className={ROW}>
              <TierBadge elo={from} size="lg" />
              <span className={`${FIGURE} text-muted`}>
                {from}–{from + step - 1}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// Streak bonus from elo.math.ts: wins count double with no limit, losses stop at 5.
const STREAKS = [
  { streak: 3, bonus: "+6" },
  { streak: 5, bonus: "+10" },
  { streak: -3, bonus: "−3" },
  { streak: -5, bonus: "−5" },
];

export function StreakTable() {
  const { t } = useI18n();
  return (
    <div className="rounded-2xl bg-card p-4">
      <h3 className="font-semibold">{t("guide.elo.streak.title")}</h3>
      <p className="mt-1 text-sm leading-relaxed text-muted">{t("guide.elo.streak.body")}</p>
      <ul className="mt-2 divide-y divide-foreground/10">
        {STREAKS.map(({ streak, bonus }) => (
          <li key={streak} className={ROW}>
            <span className="flex items-center gap-3">
              <StreakChip streak={streak} />
              {t(streak > 0 ? "streak.wins" : "streak.losses").replace("{n}", String(Math.abs(streak)))}
            </span>
            <span className={`${FIGURE} ${streak > 0 ? "text-success" : "text-danger"}`}>{bonus}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
