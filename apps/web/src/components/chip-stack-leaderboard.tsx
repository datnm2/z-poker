"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/providers/auth-provider";
import { useI18n } from "@/providers/i18n-provider";
import { CardPodium } from "@/components/card-podium";
import { LeaderboardRow } from "@/components/leaderboard-row";
import { Avatar } from "@/components/ui/avatar";
import { BottomSheet } from "@/components/ui/bottom-sheet";

interface Entry {
  id: string;
  name: string;
  avatarUrl: string | null;
  elo: number;
  chips: number;
  avgBuyIns: number;
  games: number;
  wins: number;
  losses: number;
}

type Metric = "chips" | "avg";

const fmt = (n: number) => `${n > 0 ? "+" : ""}${n.toLocaleString()}`;
const tone = (n: number) =>
  n > 0 ? "text-success" : n < 0 ? "text-danger" : "text-muted";

/** Net result against the biggest stack: losses grow left, wins right. */
function BalanceBar({ share }: { share: number }) {
  const width = `${Math.abs(share) * 100}%`;
  return (
    <span aria-hidden className="mt-2 flex h-1 overflow-hidden rounded-full bg-track">
      <span className="flex w-1/2 justify-end">{share < 0 && <span className="h-full bg-danger" style={{ width }} />}</span>
      <span className="w-1/2">{share > 0 && <span className="block h-full bg-success" style={{ width }} />}</span>
    </span>
  );
}

export function ChipStackLeaderboard({
  currentPlayerId,
  onClose,
}: {
  currentPlayerId: string;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const { api, player: me } = useAuth();
  const myId = me?.id ?? currentPlayerId;
  const [rows, setRows] = useState<Entry[] | null>(null);
  const [error, setError] = useState(false);
  const [metric, setMetric] = useState<Metric>("chips");
  const meRef = useRef<HTMLLIElement | null>(null);
  const [meVisible, setMeVisible] = useState(true);

  useEffect(() => {
    let alive = true;
    api
      .get<Entry[]>("/stacks/leaderboard")
      .then((d) => alive && setRows(d))
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, [api]);

  const sorted = useMemo(() => {
    if (!rows) return [];
    const v = (e: Entry) => (metric === "chips" ? e.chips : e.avgBuyIns);
    return [...rows].sort((a, b) => v(b) - v(a) || b.games - a.games);
  }, [rows, metric]);

  const value = (e: Entry) => (metric === "chips" ? e.chips : e.avgBuyIns);
  const maxAbs = Math.max(1e-9, ...sorted.map((e) => Math.abs(value(e))));
  const label = (e: Entry) =>
    metric === "chips" ? fmt(e.chips) : `${e.avgBuyIns > 0 ? "+" : ""}${e.avgBuyIns.toFixed(2)}`;

  const hasPodium = sorted.length >= 3;
  const rest = hasPodium ? sorted.slice(3) : sorted;
  const myIdx = sorted.findIndex((e) => e.id === myId);

  useEffect(() => {
    if (!rows) return;
    const el = meRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setMeVisible(entry.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [rows, metric]);

  return (
    <BottomSheet open onClose={onClose} title={t("stackLb.title")}>
      <p className="mb-4 text-xs text-muted">{t("stackLb.subtitle")}</p>

      <div className="flex gap-1 rounded-full bg-card p-1">
        {(["chips", "avg"] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={metric === m}
            onClick={() => setMetric(m)}
            className={`min-h-11 flex-1 rounded-full text-sm font-bold transition ${
              metric === m ? "bg-accent text-accent-contrast" : "text-muted"
            }`}
          >
            {t(m === "chips" ? "stackLb.byChips" : "stackLb.byAvg")}
          </button>
        ))}
      </div>

      {!rows && !error && (
        <div className="mt-4 space-y-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-2xl bg-card" />
          ))}
        </div>
      )}
      {error && <p className="py-10 text-center text-sm text-danger">{t("stackLb.error")}</p>}
      {rows && rows.length === 0 && <p className="py-10 text-center text-sm text-muted">{t("stackLb.empty")}</p>}

      {/* Keyed so the cards turn face up again when the metric changes. */}
      <div key={metric} className="-mx-3 mt-4">
        <CardPodium
          currentPlayerId={myId}
          onNavigate={onClose}
          entries={sorted.slice(0, 3).map((e) => ({
            ...e,
            value: label(e),
            stats: [
              { label: "Elo", value: e.elo },
              { label: t("leaderboard.cardGames"), value: e.games },
              { label: "W-L", value: `${e.wins}-${e.losses}` },
            ],
          }))}
        />
      </div>

      <ol className="mt-4 space-y-2">
        {rest.map((e, i) => (
          <LeaderboardRow
            key={e.id}
            rowRef={e.id === myId ? meRef : undefined}
            rank={(hasPodium ? 4 : 1) + i}
            index={i}
            name={e.name}
            avatarUrl={e.avatarUrl}
            elo={e.elo}
            showStars={false}
            isMe={e.id === myId}
            href={`/player/${e.id}`}
            onClick={onClose}
            value={label(e)}
            valueClass={tone(value(e))}
            extra={
              <span className="whitespace-nowrap text-xs tabular-nums text-muted">
                {e.wins}W-{e.losses}L
              </span>
            }
            footer={<BalanceBar share={value(e) / maxAbs} />}
          />
        ))}
      </ol>

      {myIdx >= (hasPodium ? 3 : 0) && !meVisible && (
        <button
          type="button"
          onClick={() => meRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })}
          className="sticky bottom-0 mt-3 flex min-h-14 w-full items-center gap-3 rounded-2xl bg-accent px-4 text-left text-accent-contrast shadow-lg"
        >
          <span className="font-mono text-sm font-bold tabular-nums">#{myIdx + 1}</span>
          <Avatar name={sorted[myIdx].name} src={sorted[myIdx].avatarUrl} size={32} className="!bg-black/20 !text-inherit" />
          <span className="min-w-0 flex-1 truncate text-sm font-bold">{sorted[myIdx].name}</span>
          <span className="font-mono text-sm font-bold tabular-nums">{label(sorted[myIdx])}</span>
        </button>
      )}
    </BottomSheet>
  );
}
