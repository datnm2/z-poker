"use client";

import { useI18n } from "@/providers/i18n-provider";
import { Card } from "@/components/ui/card";
import type { PlayerRow } from "./types";

/** Table average and the viewer's best and worst case, while the session is open. */
export function StakesCard({
  players,
  myId,
  myElo: fallbackElo,
}: {
  players: PlayerRow[];
  myId: string | undefined;
  myElo: number | null;
}) {
  const { t } = useI18n();
  const K = 70;
  const N = players.length;
  const avgElo = Math.round(players.reduce((s, p) => s + (p.eloBefore ?? p.player.elo), 0) / N);
  const myRow = players.find((p) => p.playerId === myId);
  const myElo = myRow?.eloBefore ?? myRow?.player.elo ?? fallbackElo;
  const canShow = myElo != null && N >= 2;
  const expected = canShow ? 1 / (1 + Math.pow(10, (avgElo - myElo) / 400)) : null;
  const actualMin = N >= 2 ? 0.5 - 0.5 / (N - 1) : 0;
  const maxGain = expected != null ? Math.max(1, Math.ceil(K * (N / 2) * (1 - expected))) : null;
  const maxLoss = expected != null ? Math.max(1, -Math.ceil(K * (N / 2) * (actualMin - expected))) : null;

  return (
    <Card className="p-3">
      <p className="sr-only">{t("session.stakes")}</p>
      <dl className={`grid gap-2 text-center ${canShow ? "grid-cols-3" : "grid-cols-1"}`}>
        <div className="rounded-xl bg-tile p-2">
          <dt className="text-[10px] uppercase tracking-wide text-muted">{t("session.avgElo")}</dt>
          <dd className="mt-0.5 text-lg font-bold tabular-nums">{avgElo}</dd>
        </div>
        {maxGain != null && (
          <div className="rounded-xl bg-success-surface p-2">
            <dt className="text-[10px] uppercase tracking-wide text-success">{t("session.maxGain")}</dt>
            <dd className="mt-0.5 text-lg font-bold tabular-nums text-success">+{maxGain}</dd>
          </div>
        )}
        {maxLoss != null && (
          <div className="rounded-xl bg-danger-surface p-2">
            <dt className="text-[10px] uppercase tracking-wide text-danger">{t("session.maxLoss")}</dt>
            <dd className="mt-0.5 text-lg font-bold tabular-nums text-danger">−{maxLoss}</dd>
          </div>
        )}
      </dl>
    </Card>
  );
}
