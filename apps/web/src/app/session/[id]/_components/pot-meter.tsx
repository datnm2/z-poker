"use client";

import { useI18n } from "@/providers/i18n-provider";

interface Props {
  actual: number;
  expected: number;
  entered: number;
  seats: number;
  allEntered: boolean;
  valid: boolean;
}

/** Chips accounted for, shown to everyone above the table. */
export function PotMeter({ actual, expected, entered, seats, allEntered, valid }: Props) {
  const { t } = useI18n();
  const delta = actual - expected;
  const missing = allEntered && delta < 0;
  const extra = allEntered && delta > 0;
  const ratio = expected > 0 ? Math.min(100, (actual / expected) * 100) : 0;
  const fill = valid ? "bg-success" : missing ? "bg-danger" : extra ? "bg-gold" : "bg-accent";
  const tone = valid ? "text-success" : missing ? "text-danger" : extra ? "text-gold" : "";

  return (
    <div className="rounded-2xl bg-card px-5 py-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted">
          {t("session.chipsEntered")}
        </span>
        <span className={`font-mono text-base font-bold tabular-nums ${tone}`}>
          {actual.toLocaleString()} / {expected.toLocaleString()}
        </span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-track">
        <div className={`h-full rounded-full transition-all duration-500 ${fill}`} style={{ width: `${ratio}%` }} />
      </div>
      <div className="mt-2 flex items-start justify-between gap-2 text-xs text-muted" aria-live="polite">
        {valid ? (
          <span className="font-bold text-success">✓ {t("session.readyToLock")}</span>
        ) : missing ? (
          <span className="font-bold text-danger">
            {t("session.cheatWarning")} {Math.abs(delta).toLocaleString()}
          </span>
        ) : extra ? (
          <span className="font-bold text-gold">
            {t("session.extraWarning")} {delta.toLocaleString()}
          </span>
        ) : (
          <span>
            {t("session.remainingToAccount")}:{" "}
            <span className="font-bold tabular-nums text-foreground">
              {Math.max(0, expected - actual).toLocaleString()}
            </span>
          </span>
        )}
        <span className={`flex-shrink-0 ${entered === seats && seats > 0 ? "font-bold text-success" : ""}`}>
          {t("session.seatsEntered").replace("{n}", String(entered)).replace("{total}", String(seats))}
        </span>
      </div>
    </div>
  );
}
