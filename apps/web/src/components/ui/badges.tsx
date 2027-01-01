"use client";

import type { ReactNode } from "react";
import { useI18n } from "@/providers/i18n-provider";

const BASE = "inline-flex flex-shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold leading-[14px]";

export function StatusBadge({ ended }: { ended: boolean }) {
  const { t } = useI18n();
  return (
    <span className={`${BASE} ${ended ? "bg-danger-surface text-danger" : "bg-success-surface text-success"}`}>
      {t(ended ? "sessions.statusEnded" : "sessions.statusPlaying")}
    </span>
  );
}

export function DealerBadge() {
  const { t } = useI18n();
  return (
    <span className={`${BASE} bg-dealer-surface text-dealer`}>
      {t("session.dealer")}
    </span>
  );
}

/** Chip count shown under a seat at the table. */
export function ChipBadge({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={`inline-flex w-fit items-center gap-1 self-center rounded-full border border-dashed border-white/55 bg-chip-surface px-2.5 py-px text-[13px] font-bold leading-4 tabular-nums text-white ${className}`}
    >
      {children}
    </span>
  );
}
