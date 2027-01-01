"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { useAuth } from "@/providers/auth-provider";
import { useI18n } from "@/providers/i18n-provider";
import { BottomNav } from "@/components/bottom-nav";
import { Loading } from "@/components/loading";
import { useSseStream, type SseHandlers } from "@/hooks/use-sse-stream";
import type {
  GameResult,
  Player,
  SeasonLatestDto,
  SeasonRecapDto,
} from "@/types/database";
import { SeasonRecapStory } from "@/components/season-recap-story";
import { getDivisionInfo, getEloTier } from "@/lib/ranks";
import { LandingContent } from "@/components/landing-content";
import { ErrorState } from "@/components/error-state";
import { CardPodium } from "@/components/card-podium";
import { LeaderboardRow } from "@/components/leaderboard-row";
import { TierList } from "@/components/tier-list";
import { Icon } from "@/components/ui/icon";
import { Chip, FormDots, JackpotChip, StreakChip } from "@/components/ui/stat-chips";
import { LeaderboardCountdown } from "@/components/leaderboard-countdown";
import { ApiError } from "@/lib/api";

type LeaderboardPlayer = Pick<
  Player,
  | "id"
  | "name"
  | "elo"
  | "gamesPlayed"
  | "avatarUrl"
  | "currentStreak"
  | "lastResults"
  | "jackpot"
>;

function LeaderboardContent() {
  const { player, api, isLoggedIn, isLoading: authLoading } = useAuth();
  const { t } = useI18n();
  const [players, setPlayers] = useState<LeaderboardPlayer[]>([]);
  const [totalSessions, setTotalSessions] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{
    message: string;
    status?: number;
  } | null>(null);
  const [seasonLatest, setSeasonLatest] = useState<SeasonLatestDto | null>(null);
  const [recap, setRecap] = useState<SeasonRecapDto | null>(null);

  const fetchData = useCallback(async () => {
    setError(null);
    try {
      const [p, stats, latest] = await Promise.all([
        api.get<Player[]>("/players"),
        api.get<{ totalSessions: number }>("/sessions/stats"),
        api.get<SeasonLatestDto>("/seasons/latest").catch(() => null),
      ]);
      setPlayers(p);
      setTotalSessions(stats.totalSessions);
      setSeasonLatest(latest);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const status = err instanceof ApiError ? err.status : undefined;
      setError({ message, status });
    } finally {
      setLoading(false);
    }
  }, [api]);

  const openRecap = useCallback(async () => {
    try {
      const data = await api.get<SeasonRecapDto>("/seasons/recap");
      setRecap(data);
    } catch {
      // recap unavailable — ignore, button just won't open
    }
  }, [api]);

  // Auto-open the recap once per user per season when a closed season exists.
  useEffect(() => {
    if (!seasonLatest?.available) return;
    const seenKey = `z-poker-recap-seen-${seasonLatest.seasonKey}`;
    if (localStorage.getItem(seenKey)) return;
    localStorage.setItem(seenKey, "1");
    void openRecap();
  }, [seasonLatest, openRecap]);

  useEffect(() => {
    if (!authLoading && isLoggedIn) {
      setLoading(true);
      fetchData();
    }
  }, [authLoading, isLoggedIn, fetchData]);

  const sseHandlers = useMemo<SseHandlers>(
    () => ({
      "session.locked": (data) => {
        // Patch ELO + streak + form locally from payload instead of refetching /players.
        const byId = new Map(data.results.map((r) => [r.playerId, r]));
        setPlayers((prev) => {
          const next = prev.map((p) => {
            const r = byId.get(p.id);
            if (!r) return p;
            const result: GameResult =
              r.eloAfter > r.eloBefore
                ? "W"
                : r.eloAfter < r.eloBefore
                  ? "L"
                  : "T";
            return {
              ...p,
              elo: r.eloAfter,
              gamesPlayed: p.gamesPlayed + 1,
              currentStreak: r.streakAfter,
              lastResults: [result, ...p.lastResults].slice(0, 5),
              jackpot: r.jackpotAfter,
            };
          });
          return [...next].sort((a, b) => b.elo - a.elo);
        });
        setTotalSessions((n) => n + 1);
      },
      "season.reset": () => {
        // ELO was reset (or recap visibility toggled) server-side. Refetch — this
        // pulls fresh /seasons/latest (incl. recapVisible) and re-surfaces the recap.
        fetchData();
      },
    }),
    [fetchData],
  );

  useSseStream({
    path: isLoggedIn ? "/sessions/stream" : null,
    handlers: sseHandlers,
    onResync: fetchData,
    enabled: isLoggedIn,
  });

  if (authLoading || loading) {
    return <Loading fullscreen />;
  }

  if (!isLoggedIn) {
    return <LandingContent variant="public" />;
  }

  if (error) {
    return (
      <ErrorState
        fullscreen
        message={error.message}
        status={error.status}
        onRetry={() => {
          setLoading(true);
          fetchData();
        }}
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-lg px-4 pb-safe-nav pt-16">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold leading-tight">{t("leaderboard.title")}</h1>
          <p className="mt-1 truncate text-xs text-muted">
            {t("seasons.list.players").replace("{n}", String(players.length))}
            {player?.domain && ` · @${player.domain}`}
          </p>
        </div>
        {seasonLatest?.available && (
          <Link
            href="/seasons"
            className="inline-flex min-h-11 flex-shrink-0 items-center gap-1.5 rounded-full bg-card px-4 text-xs font-bold transition active:scale-[0.97]"
          >
            <Icon name="cup" size={15} />
            {t("seasons.list.title")}
          </Link>
        )}
      </header>

      <Link
        href="/sessions"
        className="mt-4 flex min-h-12 items-center justify-between gap-3 rounded-2xl bg-card px-4 transition active:scale-[0.98]"
      >
        <span className="text-sm text-muted">{t("leaderboard.totalGames")}</span>
        <span className="flex items-center gap-2 font-mono text-base font-bold tabular-nums">
          {totalSessions}
          <Icon name="chevron" size={16} className="text-accent" />
        </span>
      </Link>

      <LeaderboardCountdown />

      {recap && <SeasonRecapStory recap={recap} onClose={() => setRecap(null)} />}

      <CardPodium
        currentPlayerId={player?.id}
        entries={players.slice(0, 3).map((p) => {
          const { stars } = getDivisionInfo(p.elo);
          return {
            ...p,
            stats: [
              { label: "Elo", value: p.elo },
              ...(stars > 0 ? [{ label: t("leaderboard.cardDivision"), value: "★".repeat(stars) }] : []),
              { label: t("leaderboard.cardGames"), value: p.gamesPlayed },
              ...(p.lastResults.length > 0
                ? [{ label: t("leaderboard.cardForm"), value: <FormDots results={p.lastResults} /> }]
                : []),
            ],
          };
        })}
      />

      <ol className="mt-4 space-y-2">
        {(players.length >= 3 ? players.slice(3) : players).map((p, idx) => (
          <LeaderboardRow
            key={p.id}
            rank={(players.length >= 3 ? 4 : 1) + idx}
            index={idx}
            name={p.name}
            avatarUrl={p.avatarUrl}
            elo={p.elo}
            isMe={player?.id === p.id}
            href={`/player/${p.id}`}
            nameExtra={<StreakChip streak={p.currentStreak} />}
            extra={<JackpotChip amount={p.jackpot} />}
            note={<FormDots results={p.lastResults} />}
          />
        ))}
      </ol>

      {players.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-3 text-lg font-bold">{t("guide.elo.tiers.title")}</h2>
          <div className="rounded-2xl bg-card px-4 py-1">
            <TierList
              renderNote={(tier) => {
                const count = players.filter((p) => getEloTier(p.elo).key === tier.key).length;
                return count > 0 ? (
                  <Chip label={t("leaderboard.tierCount").replace("%d", String(count))}>{count}</Chip>
                ) : null;
              }}
            />
          </div>
        </section>
      )}

      <BottomNav />
    </div>
  );
}

export default function HomePage() {
  return <LeaderboardContent />;
}
