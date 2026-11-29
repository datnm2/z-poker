"use client";

import { useState } from "react";
import Link from "next/link";
import { useI18n } from "@/providers/i18n-provider";
import { StatusBadge } from "@/components/ui/badges";
import { Card } from "@/components/ui/card";
import { getDivisionInfo, getEloTier } from "@/lib/ranks";

export interface SessionRecord {
  id: string;
  sessionId: string;
  chipsEnd: number | null;
  eloBefore: number | null;
  eloAfter: number | null;
  session: {
    id: string;
    buyIn: number;
    isLocked: boolean;
    lockedAt: string | null;
  };
}

// Rows shown before "show all", so the charts below stay within reach.
const PREVIEW = 5;

type OutcomeKey = "profile.resultWin" | "profile.resultLose" | "profile.resultBroke" | "profile.resultBreakeven";

// Outcome badge — derived from chipsEnd vs buyIn
function outcomeOf(s: SessionRecord): { icon: string; labelKey: OutcomeKey; color: string } | null {
  if (s.chipsEnd == null) return null;
  const d = s.chipsEnd - s.session.buyIn;
  if (s.chipsEnd === 0) return { icon: "💸", labelKey: "profile.resultBroke", color: "text-danger" };
  if (d > 0) return { icon: "📈", labelKey: "profile.resultWin", color: "text-success" };
  if (d === 0) return { icon: "⚖️", labelKey: "profile.resultBreakeven", color: "text-gold" };
  return { icon: "📉", labelKey: "profile.resultLose", color: "text-orange-400" };
}

/** Tier change, or a star change within the same tier. */
function RankChange({ before, after }: { before: number; after: number }) {
  const { t } = useI18n();
  const tier = getEloTier(after);
  const pill = `rounded-full px-1.5 py-0.5 text-[10px] font-bold ${tier.bgClass} ${tier.colorClass} ${tier.key === "rank.godlike" ? "rank-godlike-glow" : ""}`;

  if (getEloTier(before).key !== tier.key) {
    return (
      <span className={pill}>
        {after > before ? "⬆" : "⬇"} {tier.icon} {t(tier.key)}
      </span>
    );
  }
  const from = getDivisionInfo(before).stars;
  const to = getDivisionInfo(after).stars;
  if (from === 0 || to === 0 || from === to) return null;
  return (
    <span className={pill}>
      {to > from ? "⬆" : "⬇"} {"★".repeat(to)}
      <span className="opacity-25">{"★".repeat(3 - to)}</span>
    </span>
  );
}

export function RecentSessions({ sessions }: { sessions: SessionRecord[] }) {
  const { t } = useI18n();
  const [showAll, setShowAll] = useState(false);
  if (sessions.length === 0) return null;
  const visible = showAll ? sessions : sessions.slice(0, PREVIEW);

  return (
    <section className="mt-6">
      <h2 className="mb-3 text-lg font-bold">{t("profile.recentSessions")}</h2>
      <Card className="px-5 py-1">
        <ul className="divide-y divide-foreground/15">
          {visible.map((s) => {
            const delta = s.eloAfter != null && s.eloBefore != null ? s.eloAfter - s.eloBefore : null;
            const outcome = outcomeOf(s);
            return (
              <li key={s.id}>
                <Link
                  href={`/session/${s.sessionId}`}
                  className="flex items-center justify-between gap-3 py-3 transition active:opacity-60"
                >
                  <div className="min-w-0 flex-1">
                    {s.session.lockedAt && (
                      <div className="text-sm font-bold tabular-nums">
                        {new Date(s.session.lockedAt).toLocaleDateString()}
                        <span className="ml-1.5 text-xs font-normal text-muted">
                          {new Date(s.session.lockedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                    )}
                    <div className="mt-0.5 text-xs text-muted">
                      {t("session.buyIn")}: {s.session.buyIn} · {t("session.chips")}: {s.chipsEnd ?? "-"}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 empty:hidden">
                      {outcome && (
                        <span className={`text-[10px] font-semibold ${outcome.color}`}>
                          {outcome.icon} {t(outcome.labelKey)}
                        </span>
                      )}
                      {s.eloBefore != null && s.eloAfter != null && (
                        <RankChange before={s.eloBefore} after={s.eloAfter} />
                      )}
                    </div>
                  </div>
                  {delta != null ? (
                    <span
                      className={`flex-shrink-0 text-sm font-bold tabular-nums ${delta >= 0 ? "text-success" : "text-danger"}`}
                    >
                      {delta >= 0 ? "+" : ""}
                      {delta}
                    </span>
                  ) : (
                    <StatusBadge ended={false} />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
        {sessions.length > PREVIEW && (
          <button
            type="button"
            aria-expanded={showAll}
            onClick={() => setShowAll((v) => !v)}
            className="min-h-11 w-full border-t border-foreground/15 text-sm font-bold text-accent transition active:opacity-60"
          >
            {showAll ? t("profile.showLess") : t("profile.showAll").replace("{n}", String(sessions.length))}
          </button>
        )}
      </Card>
    </section>
  );
}
