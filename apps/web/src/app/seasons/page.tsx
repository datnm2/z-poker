"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/providers/auth-provider";
import { useI18n } from "@/providers/i18n-provider";
import { Loading } from "@/components/loading";
import { ErrorState } from "@/components/error-state";
import { PageHeader, StickyHeader } from "@/components/ui/page-header";
import { Icon } from "@/components/ui/icon";
import { ApiError } from "@/lib/api";
import type { SeasonListItemDto } from "@/types/database";

export default function SeasonsListPage() {
  const { api, isLoggedIn, isLoading: authLoading } = useAuth();
  const { t, locale } = useI18n();
  const [seasons, setSeasons] = useState<SeasonListItemDto[]>([]);
  const [initialized, setInitialized] = useState(false);
  const [error, setError] = useState<{ message: string; status?: number } | null>(null);

  const fetchSeasons = useCallback(async () => {
    setError(null);
    try {
      const data = await api.get<SeasonListItemDto[]>("/seasons");
      setSeasons(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const status = err instanceof ApiError ? err.status : undefined;
      setError({ message, status });
    } finally {
      setInitialized(true);
    }
  }, [api]);

  useEffect(() => {
    if (!authLoading && isLoggedIn) fetchSeasons();
  }, [authLoading, isLoggedIn, fetchSeasons]);

  if (authLoading || !initialized) return <Loading fullscreen />;
  if (error && seasons.length === 0) {
    return <ErrorState fullscreen message={error.message} status={error.status} onRetry={fetchSeasons} />;
  }

  return (
    <div className="mx-auto w-full max-w-lg px-6 pb-6 pt-14">
      <StickyHeader className="-mx-6 px-6">
        <PageHeader backHref="/" title={t("seasons.list.title")} />
      </StickyHeader>

      {seasons.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted">{t("seasons.list.empty")}</p>
      ) : (
        <div className="space-y-3">
          {seasons.map((s) => (
            <Link
              key={s.seasonKey}
              href={`/seasons/${s.seasonKey}`}
              className="animate-slide-in flex items-center justify-between gap-3 rounded-2xl bg-card px-5 py-4 transition-all duration-150 active:scale-[0.98]"
            >
              <div className="min-w-0">
                <p className="text-base font-bold text-foreground">{s.seasonKey}</p>
                {s.champion && (
                  <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
                    <Icon name="cup" size={14} className="flex-shrink-0 text-accent" />
                    <span className="truncate">{s.champion.playerName}</span>
                  </p>
                )}
                <p className="mt-0.5 truncate text-xs text-muted">
                  {t("seasons.list.games").replace("{n}", String(s.totalGames))} ·{" "}
                  {t("seasons.list.players").replace("{n}", String(s.playerCount))}
                </p>
                <p className="mt-0.5 text-[10px] text-muted">
                  {new Date(s.closedAt).toLocaleDateString(locale === "vi" ? "vi-VN" : "en-US", {
                    dateStyle: "medium",
                  })}
                </p>
              </div>
              <svg
                className="h-4 w-4 flex-shrink-0 text-accent"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.5}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
