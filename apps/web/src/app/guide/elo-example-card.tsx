"use client";

import { useI18n } from "@/providers/i18n-provider";
import { Icon } from "@/components/ui/icon";
import { StreakChip } from "@/components/ui/stat-chips";

// Numbers come from the worked example in guide.elo.example.body
// (elo 1300 vs table avg 1200, 6 players, buy-in 100) — formula constants, not copy.
const ROWS = [
  {
    labelKey: "guide.example.win",
    icon: "chart",
    delta: "+7",
    deltaClass: "bg-success-surface text-success",
  },
  {
    labelKey: "guide.example.loss",
    icon: "chart",
    delta: "−9",
    deltaClass: "bg-danger-surface text-danger",
  },
  {
    labelKey: "guide.example.streak",
    icon: "flame",
    delta: "+13",
    deltaClass: "bg-success-surface text-success",
  },
] as const;

export function EloExampleCard() {
  const { t } = useI18n();

  return (
    <div className="rounded-2xl bg-card p-4">
      <h3 className="mb-3 font-semibold text-foreground">
        {t("guide.example.title")}
      </h3>
      <div className="space-y-2">
        {ROWS.map((row) => (
          <div
            key={row.labelKey}
            className="flex min-h-11 items-center gap-3 rounded-2xl bg-tile px-3 py-2"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-track text-accent">
              <Icon name={row.icon} className={row.labelKey === "guide.example.loss" ? "-scale-y-100 text-danger" : ""} />
            </span>
            <span className="min-w-0 flex-1 truncate text-sm text-foreground">
              {t(row.labelKey)}
            </span>
            {row.labelKey === "guide.example.streak" && <StreakChip streak={3} />}
            <span
              className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono text-sm font-bold tabular-nums ${row.deltaClass}`}
            >
              {row.delta}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
