"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/providers/auth-provider";
import { useI18n } from "@/providers/i18n-provider";
import { Loading } from "@/components/loading";
import { ErrorState } from "@/components/error-state";
import { ChipStackCard, type PlayerStack } from "@/components/chip-stack-card";
import { ApiError } from "@/lib/api";
import { HISTORY_LIMIT, winRecord } from "@/lib/stats";
import type { Player } from "@/types/database";
import { getEloTier, getDivisionInfo, ELO_TIERS } from "@/lib/ranks";
import { ProfileCard } from "@/components/profile/profile-card";
import { RecentSessions, type SessionRecord } from "@/components/profile/recent-sessions";

interface PlayerWithRank extends Player {
  rank: number | null;
}

export function PlayerProfile({
  playerId,
  name,
}: {
  playerId: string;
  /** Overrides the fetched name, so a rename shows immediately. */
  name?: string;
}) {
  const { t } = useI18n();
  const { api } = useAuth();
  const [player, setPlayer] = useState<PlayerWithRank | null>(null);
  const [sessions, setSessions] = useState<SessionRecord[]>([]);
  const [stack, setStack] = useState<PlayerStack | null | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [eloHover, setEloHover] = useState<number | null>(null);
  const [error, setError] = useState<{ message: string; status?: number } | null>(null);

  const fetchProfile = useCallback(async () => {
    setError(null);
    try {
      const [p, history, st] = await Promise.all([
        api.get<PlayerWithRank>(`/players/${playerId}`),
        api.get<SessionRecord[]>(`/players/${playerId}/history?limit=${HISTORY_LIMIT}`),
        api.get<PlayerStack>(`/players/${playerId}/stack`).catch(() => null),
      ]);
      setStack(st);
      setPlayer(p);
      setSessions(history);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const status = err instanceof ApiError ? err.status : undefined;
      setError({ message, status });
    } finally {
      setLoading(false);
    }
  }, [playerId, api]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  if (loading) {
    return <Loading fullscreen />;
  }

  if (error || !player) {
    return (
      <ErrorState
        fullscreen
        message={error?.message}
        status={error?.status}
        onRetry={() => {
          setLoading(true);
          fetchProfile();
        }}
      />
    );
  }

  const { wins, total: totalGames } = winRecord(sessions);

  const eloEntries = sessions
    .filter((s) => s.eloAfter != null)
    .map((s) => ({
      elo: s.eloAfter!,
      change: s.eloBefore != null ? s.eloAfter! - s.eloBefore : null,
      date: s.session.lockedAt,
    }))
    .reverse();
  const eloHistory = eloEntries.map((e) => e.elo);

  const eloMin = eloHistory.length > 0 ? Math.min(...eloHistory) - 20 : 1180;
  const eloMax = eloHistory.length > 0 ? Math.max(...eloHistory) + 20 : 1220;
  const eloRange = eloMax - eloMin || 1;

  const peakElo = eloHistory.length > 0 ? Math.max(...eloHistory) : null;
  const lowestElo = eloHistory.length > 0 ? Math.min(...eloHistory) : null;
  const showLowest = lowestElo != null && peakElo != null && peakElo - lowestElo >= 20;

  const onEloMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
    const n = eloHistory.length;
    const i = Math.round((((ratio * 300 - 2) / 296) * (n - 1)));
    setEloHover(Math.min(Math.max(i, 0), n - 1));
  };

  const tier = getEloTier(player.elo);
  const divInfo = getDivisionInfo(player.elo);
  return (
    <div>
      <ProfileCard player={player} name={name ?? player.name} wins={wins} totalGames={totalGames} />

      <RecentSessions key={`recent-${playerId}`} sessions={sessions} />

      {/* Rank progress card */}
      {divInfo.eloToNext !== null && (() => {
        const fillPct = tier.hasDivisions
          ? (divInfo.stars - 1) * 33.33 + divInfo.progressPct * 0.3333
          : divInfo.progressPct;
        const nextTier = divInfo.nextTierKey
          ? ELO_TIERS.find((tt) => tt.key === divInfo.nextTierKey)
          : null;
        const targetStars = "★".repeat(Math.min(3, divInfo.stars + 1));
        const labelText = nextTier
          ? t("rank.toNextRank").replace("{n}", String(divInfo.eloToNext))
          : t("rank.toNextDiv")
              .replace("{n}", String(divInfo.eloToNext))
              .replace("{stars}", targetStars);
        return (
          <div className="mt-6 rounded-2xl bg-card p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-muted">{t("profile.rankProgress")}</span>
            </div>
            <div className="relative h-7 w-full overflow-hidden rounded-md bg-[#1a2f21] ring-1 ring-inset ring-white/5">
              <div
                className={`absolute inset-y-0 left-0 rounded-md ${tier.fillClass} animate-bar-fill`}
                style={{
                  ["--bar-target" as string]: `${fillPct}%`,
                  boxShadow: `0 0 8px -2px var(--accent)`,
                }}
              >
                <div
                  className="absolute inset-y-0 -inset-x-4 animate-bar-shimmer pointer-events-none"
                  style={{
                    background:
                      "linear-gradient(100deg, transparent 30%, rgba(255,255,255,0.55) 50%, transparent 70%)",
                  }}
                />
              </div>
              {tier.hasDivisions && (
                <>
                  <div className="absolute inset-y-0 w-[2px] bg-black/40" style={{ left: "33.33%" }} />
                  <div className="absolute inset-y-0 w-[2px] bg-black/40" style={{ left: "66.66%" }} />
                </>
              )}
              <span className="absolute inset-y-0 left-2 flex items-center pr-[100px] text-[11px] font-semibold leading-none text-white/95 truncate drop-shadow">
                {labelText}
              </span>
              {nextTier && (
                <span
                  className={`absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5 rounded bg-black/45 px-1.5 py-[3px] text-[11px] font-bold leading-none ${nextTier.colorClass}`}
                >
                  <span>{nextTier.icon}</span>
                  <span className="max-w-[80px] truncate">{t(nextTier.key)}</span>
                </span>
              )}
            </div>
          </div>
        );
      })()}

      {/* Elo chart */}
      {eloHistory.length > 1 && (
        <div className="mt-6">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold">
              {t("profile.eloHistory")}
            </h2>
            <div className="flex items-center gap-1.5">
              {peakElo != null && (
                <span className="rounded-full bg-success-surface px-2 py-0.5 text-[10px] font-bold text-success">
                  📈 {t("profile.peak")} {peakElo}
                </span>
              )}
              {showLowest && lowestElo != null && (
                <span className="rounded-full bg-danger-surface px-2 py-0.5 text-[10px] font-bold text-danger">
                  📉 {t("profile.lowest")} {lowestElo}
                </span>
              )}
            </div>
          </div>
          <div className="rounded-2xl bg-card p-4">
           <div
            className="relative select-none"
            style={{ touchAction: "pan-y" }}
            onPointerMove={onEloMove}
            onPointerDown={onEloMove}
            onPointerLeave={() => setEloHover(null)}
            onPointerCancel={() => setEloHover(null)}
           >
            {(() => {
              const points = eloHistory.map((elo, i) => {
                const x = (i / (eloHistory.length - 1)) * 296 + 2;
                const y = 96 - ((elo - eloMin) / eloRange) * 92;
                return { x, y, elo };
              });
              const polyStr = points.map((p) => `${p.x},${p.y}`).join(" ");
              const areaPath = `M ${points[0].x},${points[0].y} ${points.slice(1).map((p) => `L ${p.x},${p.y}`).join(" ")} L ${points[points.length - 1].x},96 L ${points[0].x},96 Z`;

              const peakIdx = peakElo != null ? eloHistory.indexOf(peakElo) : -1;
              const lowestIdx = showLowest && lowestElo != null ? eloHistory.indexOf(lowestElo) : -1;
              const lastIdx = points.length - 1;

              const TIER_BOUNDARIES = [
                { elo: 1600, color: "#a78bfa" },
                { elo: 1450, color: "#60a5fa" },
                { elo: 1300, color: "#34d399" },
                { elo: 1150, color: "#facc15" },
                { elo: 1000, color: "#fb923c" },
              ];

              return (
                <svg viewBox="0 0 300 100" className="w-full" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="eloArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.35" />
                      <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
                    </linearGradient>
                  </defs>

                  {/* Tier boundary dashed lines */}
                  {TIER_BOUNDARIES.filter((b) => b.elo >= eloMin && b.elo <= eloMax).map((b) => {
                    const y = 96 - ((b.elo - eloMin) / eloRange) * 92;
                    return (
                      <line
                        key={b.elo}
                        x1="0"
                        x2="300"
                        y1={y}
                        y2={y}
                        stroke={b.color}
                        strokeWidth="1"
                        strokeDasharray="2,3"
                        opacity="0.22"
                        vectorEffect="non-scaling-stroke"
                      />
                    );
                  })}

                  {/* Area fill */}
                  <path
                    d={areaPath}
                    fill="url(#eloArea)"
                    className="animate-elo-fade-in"
                    style={{ opacity: 0 }}
                  />

                  {/* Trend line with reveal */}
                  <polyline
                    points={polyStr}
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                    className="animate-elo-draw"
                    style={{ strokeDasharray: 1000, strokeDashoffset: 1000 }}
                  />

                  {/* Dots */}
                  {points.map((p, i) => {
                    const isPeak = i === peakIdx;
                    const isLowest = i === lowestIdx;
                    const isCurrent = i === lastIdx;
                    const isHighlight = isPeak || isLowest;
                    const ringColor = isPeak ? "#34d399" : isLowest ? "#f87171" : "var(--accent)";
                    return (
                      <g key={i}>
                        {isHighlight && (
                          <circle cx={p.x} cy={p.y} r="5" fill="none" stroke={ringColor} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
                        )}
                        <circle
                          cx={p.x}
                          cy={p.y}
                          r={isHighlight ? 3 : isCurrent ? 3.5 : 2.5}
                          fill={isPeak ? "#34d399" : isLowest ? "#f87171" : "var(--accent)"}
                        />
                      </g>
                    );
                  })}

                  {/* Current point pulse */}
                  {points.length > 0 && (
                    <circle
                      cx={points[lastIdx].x}
                      cy={points[lastIdx].y}
                      r="3"
                      fill="none"
                      stroke="var(--accent)"
                      strokeWidth="1.5"
                      vectorEffect="non-scaling-stroke"
                    >
                      <animate attributeName="r" values="3;10" dur="1.6s" repeatCount="indefinite" />
                      <animate attributeName="opacity" values="1;0" dur="1.6s" repeatCount="indefinite" />
                    </circle>
                  )}
                </svg>
              );
            })()}

            {/* Peak / lowest value labels overlaid (SVG text would distort with preserveAspectRatio=none) */}
            {(() => {
              const labels: { elo: number; xPct: number; yPct: number; place: "top" | "bottom"; color: string }[] = [];
              const xPctFor = (i: number) => ((i / (eloHistory.length - 1)) * 296 + 2) / 3;
              const yPctFor = (elo: number) => 96 - ((elo - eloMin) / eloRange) * 92;
              if (peakElo != null) {
                const i = eloHistory.indexOf(peakElo);
                labels.push({ elo: peakElo, xPct: xPctFor(i), yPct: yPctFor(peakElo), place: "top", color: "text-success" });
              }
              if (showLowest && lowestElo != null) {
                const i = eloHistory.indexOf(lowestElo);
                labels.push({ elo: lowestElo, xPct: xPctFor(i), yPct: yPctFor(lowestElo), place: "bottom", color: "text-danger" });
              }
              return labels.map((l) => (
                <span
                  key={`${l.place}-${l.elo}`}
                  className={`pointer-events-none absolute z-10 -translate-x-1/2 ${l.place === "top" ? "-translate-y-full" : ""} rounded bg-card/90 px-1 text-[9px] font-bold tabular-nums leading-none ${l.color}`}
                  style={{
                    left: `${Math.min(94, Math.max(6, l.xPct))}%`,
                    top: `calc(${l.yPct}% ${l.place === "top" ? "- 6px" : "+ 8px"})`,
                  }}
                >
                  {l.elo}
                </span>
              ));
            })()}

            {/* Hover guide + tooltip (HTML so it isn't distorted by preserveAspectRatio=none) */}
            {eloHover != null && eloEntries[eloHover] && (() => {
              const e = eloEntries[eloHover];
              const xPct = ((eloHover / (eloEntries.length - 1)) * 296 + 2) / 3;
              const yPct = 96 - ((e.elo - eloMin) / eloRange) * 92;
              return (
                <>
                  <span
                    className="pointer-events-none absolute top-0 h-full w-px bg-white/40"
                    style={{ left: `${xPct}%` }}
                  />
                  <span
                    className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-accent"
                    style={{ left: `${xPct}%`, top: `${yPct}%` }}
                  />
                  <div
                    className="pointer-events-none absolute z-20 whitespace-nowrap rounded-lg border border-card-border bg-background/95 px-2 py-1 text-[11px] shadow-lg"
                    style={{
                      left: `${Math.min(Math.max(xPct, 22), 78)}%`,
                      top: `${Math.max(yPct - 6, 18)}%`,
                      transform: "translate(-50%, -100%)",
                    }}
                  >
                    <div className="text-[10px] text-muted">
                      #{eloHover + 1}
                      {e.date ? ` · ${new Date(e.date).toLocaleDateString()}` : ""}
                    </div>
                    <div className="font-bold tabular-nums text-accent">{e.elo}</div>
                    {e.change != null && (
                      <div
                        className={`tabular-nums ${e.change > 0 ? "text-success" : e.change < 0 ? "text-danger" : "text-muted"}`}
                      >
                        {e.change > 0 ? "+" : ""}
                        {e.change} {t("stack.thisGame")}
                      </div>
                    )}
                  </div>
                </>
              );
            })()}
           </div>
          </div>
        </div>
      )}

      {/* Chip stack */}
      <ChipStackCard key={playerId} playerId={playerId} initial={stack} />

    </div>
  );
}
