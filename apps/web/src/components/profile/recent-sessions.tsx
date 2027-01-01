"use client";

import { useState } from "react";
import Link from "next/link";
import { useI18n } from "@/providers/i18n-provider";
import { StatusBadge } from "@/components/ui/badges";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/stat-chips";
import { Icon } from "@/components/ui/icon";
import { TierBadge } from "@/components/tier-badge";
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
function outcomeOf(s: SessionRecord): { labelKey: OutcomeKey; tone: "good" | "bad" | "neutral" } | null {
  if (s.chipsEnd == null) return null;
  const d = s.chipsEnd - s.session.buyIn;
  if (s.chipsEnd === 0) return { labelKey: "profile.resultBroke", tone: "bad" };
  if (d > 0) return { labelKey: "profile.resultWin", tone: "good" };
  if (d === 0) return { labelKey: "profile.resultBreakeven", tone: "neutral" };
  return { labelKey: "profile.resultLose", tone: "bad" };
}

/** The new tag when a game moved the player to another tier or star. */
function RankChange({ before, after }: { before: number; after: number }) {
  const { t } = useI18n();
  const sameTier = getEloTier(before).key === getEloTier(after).key;
  if (sameTier && getDivisionInfo(before).stars === getDivisionInfo(after).stars) return null;
  const up = after > before;
  return (
    <span className="flex items-center gap-1">
      <span
        role="img"
        aria-label={t(up ? "session.rankedUp" : "session.rankedDown")}
        className={up ? "text-success" : "rotate-180 text-danger"}
      >
        <Icon name="chevronsUp" size={14} />
      </span>
      <TierBadge elo={after} size="xs" />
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
                        <Chip tone={outcome.tone}>{t(outcome.labelKey)}</Chip>
                      )}
                      {s.eloBefore != null && s.eloAfter != null && (
                        <RankChange before={s.eloBefore} after={s.eloAfter} />
                      )}
                    </div>
                  </div>
                  {delta != null ? (
                    <span
                      className={`flex-shrink-0 font-mono text-base font-bold tabular-nums ${delta >= 0 ? "text-success" : "text-danger"}`}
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
