"use client";

import type { ReactNode } from "react";
import { TierBadge } from "@/components/tier-badge";
import { ELO_TIERS, tierRange, type EloTier } from "@/lib/ranks";

/** All six tiers with their Elo range, highest first. */
export function TierList({ renderNote }: { renderNote?: (tier: EloTier) => ReactNode }) {
  return (
    <ul className="divide-y divide-foreground/10">
      {ELO_TIERS.map((tier) => (
        <li key={tier.key} className="flex min-h-12 items-center justify-between gap-2 py-2">
          <span className="flex min-w-0 flex-wrap items-center gap-2">
            <TierBadge
              elo={tier.minElo === -Infinity ? tier.maxElo - 1 : tier.minElo}
              size="lg"
              showStars={false}
            />
            {renderNote?.(tier)}
          </span>
          <span className="flex-shrink-0 font-mono text-xs font-bold tabular-nums text-muted">{tierRange(tier)}</span>
        </li>
      ))}
    </ul>
  );
}
