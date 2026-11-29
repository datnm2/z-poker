"use client";

import type { ReactNode } from "react";
import { useI18n } from "@/providers/i18n-provider";

const BASE = "inline-flex flex-shrink-0 items-center gap-1 rounded px-1.5 py-1 text-xs leading-3";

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
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/figma/dealer.png" alt="" width={10} height={10} className="h-2.5 w-2.5 rounded-full" />
      {t("session.dealer")}
    </span>
  );
}

/** Chip count shown under a seat at the table. */
export function ChipBadge({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={`inline-flex w-fit items-center gap-1 self-center rounded-md bg-chip-surface px-1.5 py-0.5 text-[13px] font-bold leading-4 tabular-nums text-white ${className}`}
    >
      <span aria-hidden className="h-2.5 w-2.5 rounded-full border-2 border-dashed border-sky-300 bg-sky-600" />
      {children}
    </span>
  );
}
