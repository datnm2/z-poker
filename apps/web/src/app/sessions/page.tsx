"use client";

import { Icon } from "@/components/ui/icon";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/auth-provider";
import { useI18n } from "@/providers/i18n-provider";
import { Loading } from "@/components/loading";
import { ErrorState } from "@/components/error-state";
import { Avatar } from "@/components/ui/avatar";
import { DealerBadge, StatusBadge } from "@/components/ui/badges";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader, StickyHeader } from "@/components/ui/page-header";
import { useActiveSessions } from "@/hooks/use-active-sessions";
import { ApiError } from "@/lib/api";

interface HistoryItem {
  id: string;
  buyIn: number;
  lockedAt: string;
  playerCount: number;
  dealer: {
    playerId: string;
    name: string;
    avatarUrl: string | null;
  } | null;
  winner: {
    playerId: string;
    name: string;
    avatarUrl: string | null;
    chipDelta: number;
  } | null;
}

interface HistoryPage {
  data: HistoryItem[];
  nextCursor: string | null;
  hasMore: boolean;
}

function formatDate(iso: string, locale: string) {
  const d = new Date(iso);
  return d.toLocaleString(locale === "vi" ? "vi-VN" : "en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

interface SessionCardProps {
  id: string;
  date: string;
  buyIn: number;
  playerCount: number;
  dealerName: string | null;
  ended: boolean;
  tag?: ReactNode;
  /** Content under the dealer row, outside the card link. */
  children?: ReactNode;
}

function SessionCard({ id, date, buyIn, playerCount, dealerName, ended, tag, children }: SessionCardProps) {
  const { t, locale } = useI18n();
  return (
    <Card className="animate-slide-in px-5 py-3">
      <Link href={`/session/${id}`} className="block transition active:opacity-70">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-bold">{t("session.title")}</h3>
          {tag}
        </div>
        <p className="mt-1 text-xs text-muted">
          {formatDate(date, locale)} · {t("session.buyIn")}: <span className="tabular-nums">{buyIn}</span> ·{" "}
          {playerCount} {t("session.playersCount")}
        </p>
        <div className="mt-2 flex items-center gap-2 border-t border-foreground/20 pt-2">
          {dealerName && (
            <span className="flex min-w-0 items-center gap-1">
              <DealerBadge />
              <span className="truncate text-sm font-medium">{dealerName}</span>
            </span>
          )}
          <span className="ml-auto">
            <StatusBadge ended={ended} />
          </span>
        </div>
      </Link>
      {children}
    </Card>
  );
}

export default function SessionsPage() {
  const { player, api, isLoggedIn, isLoading: authLoading } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [error, setError] = useState<{ message: string; status?: number } | null>(null);
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const loadingRef = useRef(false);

  // A session locked while the page is open moves from "playing" to history.
  const prependNewHistory = useCallback(async () => {
    try {
      const json = await api.get<HistoryPage>("/sessions/history?limit=10");
      setItems((prev) => {
        const known = new Set(prev.map((s) => s.id));
        return [...json.data.filter((s) => !known.has(s.id)), ...prev];
      });
    } catch {
      /* non-fatal: it shows up on the next visit */
    }
  }, [api]);

  const active = useActiveSessions({ onLocked: prependNewHistory });

  const loadMore = useCallback(async () => {
    if (loadingRef.current || !hasMore) return;
    loadingRef.current = true;
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({ limit: "10" });
    if (cursor) params.set("cursor", cursor);
    try {
      const json = await api.get<HistoryPage>(`/sessions/history?${params.toString()}`);
      setItems((prev) => {
        const known = new Set(prev.map((s) => s.id));
        return [...prev, ...json.data.filter((s) => !known.has(s.id))];
      });
      setCursor(json.nextCursor);
      setHasMore(json.hasMore);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const status = err instanceof ApiError ? err.status : undefined;
      setError({ message, status });
    } finally {
      setLoading(false);
      setInitialized(true);
      loadingRef.current = false;
    }
  }, [api, cursor, hasMore]);

  useEffect(() => {
    if (!authLoading && isLoggedIn && !initialized && !loadingRef.current) {
      loadMore();
    }
  }, [authLoading, isLoggedIn, initialized, loadMore]);

  const ready = !authLoading && initialized && !active.loading;

  useEffect(() => {
    const el = sentinelRef.current;
    if (!ready || !el || error) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) loadMore();
      },
      { rootMargin: "200px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ready, loadMore, error]);

  const joinAndOpen = async (sessionId: string) => {
    setJoiningId(sessionId);
    setJoinError(null);
    try {
      await api.post(`/sessions/${sessionId}/players`, { self: true });
    } catch (err) {
      // Already joined (e.g. race with another tab) — just open the session.
      if (!(err instanceof ApiError && err.status === 400)) {
        setJoiningId(null);
        setJoinError(err instanceof Error ? err.message : String(err));
        return;
      }
    }
    router.push(`/session/${sessionId}`);
  };

  if (!ready) {
    return <Loading fullscreen />;
  }

  if (error && items.length === 0 && active.sessions.length === 0) {
    return (
      <ErrorState
        fullscreen
        message={error.message}
        status={error.status}
        onRetry={loadMore}
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-lg px-6 pb-6 pt-14">
      <StickyHeader className="-mx-6 px-6">
        <PageHeader
          back
          title={t("sessions.title")}
          subtitle={
            active.sessions.length > 0
              ? t("play.activeCount").replace("{n}", String(active.sessions.length))
              : t("play.emptyTitle")
          }
        />
      </StickyHeader>

      {joinError && (
        <p role="alert" className="mb-3 rounded-xl bg-danger-surface px-3 py-2 text-center text-sm text-danger">
          {joinError}
        </p>
      )}

      {active.error && (
        <div className="mb-3 flex flex-col items-center gap-2">
          <p className="text-xs text-muted">{active.error.message}</p>
          <Button variant="secondary" onClick={active.retry}>
            {t("error.retry")}
          </Button>
        </div>
      )}

      <div className="space-y-3">
        {active.sessions.map((s) => {
          const playerIds = s.playerIds ?? [];
          const joined = player ? playerIds.includes(player.id) : false;
          return (
            <SessionCard
              key={s.id}
              id={s.id}
              date={s.createdAt}
              buyIn={s.buyIn}
              playerCount={playerIds.length}
              dealerName={s.creator?.name ?? null}
              ended={false}
              tag={
                joined && (
                  <span className="rounded-full bg-accent/20 px-2 py-0.5 text-[10px] font-bold text-accent">
                    {t("session.joined")}
                  </span>
                )
              }
            >
              {!joined && (
                <Button
                  onClick={() => joinAndOpen(s.id)}
                  disabled={joiningId !== null}
                  className="mt-3 w-full"
                >
                  {t("session.joinSession")}
                </Button>
              )}
            </SessionCard>
          );
        })}

        {items.map((s) => (
          <SessionCard
            key={s.id}
            id={s.id}
            date={s.lockedAt}
            buyIn={s.buyIn}
            playerCount={s.playerCount}
            dealerName={s.dealer?.name ?? null}
            ended
          >
            {s.winner && (
              <Link
                href={`/session/${s.id}`}
                tabIndex={-1}
                className="mt-2 flex items-center gap-2 rounded-xl bg-tile px-2.5 py-1.5"
              >
                <Icon name="cup" size={13} className="text-accent" />
                <span className="sr-only">{t("sessions.history.topWinner")}</span>
                <Avatar name={s.winner.name} src={s.winner.avatarUrl} size={24} />
                <span className="truncate text-sm font-medium">{s.winner.name}</span>
                <span className="ml-auto flex flex-shrink-0 items-baseline gap-1 text-sm font-bold tabular-nums text-success">
                  +{s.winner.chipDelta}
                  <span className="text-[10px] font-normal opacity-70">{t("sessions.history.chips")}</span>
                </span>
              </Link>
            )}
          </SessionCard>
        ))}
      </div>

      {items.length === 0 && !error && (
        <p className="py-12 text-center text-sm text-muted">
          {t("sessions.history.empty")}
        </p>
      )}

      <div ref={sentinelRef} className="h-8" />
      {loading && (
        <div className="py-3 text-center text-xs text-muted">
          {t("sessions.history.loading")}
        </div>
      )}
      {error && (
        <div className="flex flex-col items-center gap-2 py-4">
          <p className="text-xs text-muted">{error.message}</p>
          <Button variant="secondary" onClick={loadMore}>
            {t("error.retry")}
          </Button>
        </div>
      )}
    </div>
  );
}
