"use client";

import { useI18n } from "@/providers/i18n-provider";
import { getEloTier, nextStep } from "@/lib/ranks";

/** How far to the next star or tier. Renders nothing at the top tier. */
export function TierProgress({ elo }: { elo: number }) {
  const { t } = useI18n();
  const next = nextStep(elo);
  if (!next) return null;
  const tier = getEloTier(elo);
  const label = next.stars
    ? t("rank.toNextDiv").replace("{n}", String(next.amount)).replace("{stars}", "★".repeat(next.stars))
    : t("rank.toNextRank").replace("{n}", String(next.amount));

  return (
    <div>
      <div className="relative h-2 w-full overflow-hidden rounded-full bg-track">
        <div
          className={`animate-bar-fill absolute inset-y-0 left-0 rounded-full ${tier.fillClass}`}
          style={{ ["--bar-target" as string]: `${next.fillPct}%` }}
        />
        {tier.hasDivisions &&
          [1, 2].map((i) => (
            <span key={i} className="absolute inset-y-0 w-0.5 bg-background/70" style={{ left: `${(i * 100) / 3}%` }} />
          ))}
      </div>
      <p className="mt-1.5 text-xs text-muted">{label}</p>
    </div>
  );
}
