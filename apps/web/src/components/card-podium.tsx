"use client";

import { useState } from "react";
import Link from "next/link";
import { useI18n } from "@/providers/i18n-provider";
import type { ReactNode } from "react";
import { Avatar } from "@/components/ui/avatar";
import { TierBadge } from "@/components/tier-badge";
import "./playing-cards.css";

export interface PodiumEntry {
  id: string;
  name: string;
  avatarUrl: string | null;
  elo: number;
  /** Headline figure on the face; the Elo unless given. */
  value?: string;
  /** Lines on the back of the card. */
  stats: { label: string; value: ReactNode }[];
}

// Left→right: #2, #1, #3. Each seat has its playing card and medal color.
const SEATS = [
  { rank: 1, letter: "K", suit: "♠", red: false, medal: "var(--medal-silver)", fan: "rotateY(26deg) rotateZ(-7deg) translateZ(-30px)", w: 116, h: 178, float: "0.5s", deal: "0.15s" },
  { rank: 0, letter: "A", suit: "♥", red: true, medal: "var(--medal-gold)", fan: "translateZ(30px)", w: 136, h: 196, float: "0s", deal: "0s" },
  { rank: 2, letter: "Q", suit: "♦", red: true, medal: "var(--medal-bronze)", fan: "rotateY(-26deg) rotateZ(7deg) translateZ(-30px)", w: 116, h: 178, float: "1s", deal: "0.3s" },
] as const;

interface Props {
  /** In ranking order; only the first three are shown. */
  entries: PodiumEntry[];
  currentPlayerId?: string;
  hint?: string;
  /** False for a demo whose players have no profile. */
  linked?: boolean;
  /** Called when a profile link is followed, e.g. to close a dialog. */
  onNavigate?: () => void;
}

export function CardPodium({ entries, currentPlayerId, hint, linked = true, onNavigate }: Props) {
  const { t } = useI18n();
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});
  if (entries.length < 3) return null;
  const toggle = (id: string) => setFlipped((f) => ({ ...f, [id]: !f[id] }));

  return (
    <div className="lbc-stage">
      <div aria-hidden className="lbc-felt" />
      <p className="lbc-hint">{hint ?? t("leaderboard.tapToFlip")}</p>
      <div className="lbc-row-cards">
        {SEATS.map((seat) => {
          const p = entries[seat.rank];
          const value = p.value ?? String(p.elo);
          const isFlipped = !!flipped[p.id];
          const isMe = p.id === currentPlayerId;
          const suitColor = seat.red ? "#dc2626" : "#122715";
          return (
            <div
              key={p.id}
              className={`lbc-slot ${seat.rank === 0 ? "lbc-slot--center" : ""}`}
              style={{ animationDelay: seat.deal }}
            >
              <div className="lbc-fan" style={{ transform: seat.fan }}>
                <div className="lbc-float" style={{ animationDelay: seat.float }}>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => toggle(p.id)}
                    onKeyDown={(e) => {
                      if (e.target !== e.currentTarget) return;
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        toggle(p.id);
                      }
                    }}
                    aria-pressed={isFlipped}
                    aria-label={`#${seat.rank + 1} ${p.name} · ${value}`}
                    className={`lbc-card ${isFlipped ? "lbc-card--flipped" : ""}`}
                    style={{ width: seat.w, height: seat.h, ["--lbc-medal" as string]: seat.medal }}
                  >
                    {/* Front */}
                    <span className="lbc-face lbc-front" aria-hidden={isFlipped}>
                      <span className="lbc-corner lbc-corner--tl" style={{ color: suitColor }}>
                        {seat.letter}
                        <br />
                        {seat.suit}
                      </span>
                      <span className="lbc-corner lbc-corner--br" style={{ color: suitColor }}>
                        {seat.letter}
                        <br />
                        {seat.suit}
                      </span>
                      <span className="rounded-full p-[2px]" style={{ background: seat.medal }}>
                        <Avatar name={p.name || "?"} src={p.avatarUrl} size={seat.rank === 0 ? 50 : 38} className="!bg-[#122715] !text-[#f1f7f2]" />
                      </span>
                      <span className="max-w-[90%] truncate text-[13px] font-bold">{p.name}</span>
                      <span className="font-mono text-lg font-bold leading-tight tabular-nums text-[#2e7d32]">{value}</span>
                      <TierBadge elo={p.elo} size="xs" showStars={false} surface="paper" />
                      {isMe && (
                        <span className="absolute right-2 top-2 rounded-full bg-[#2e7d32] px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-white">
                          {t("leaderboard.you")}
                        </span>
                      )}
                      <span aria-hidden className="lbc-holo" />
                    </span>
                    {/* Back */}
                    <span className="lbc-face lbc-back" aria-hidden={!isFlipped}>
                      <span className="relative flex h-full flex-col justify-center gap-2 p-4 text-xs">
                        <span className="truncate font-display text-xs font-extrabold text-[#fce08f]">
                          #{seat.rank + 1} · {p.name}
                        </span>
                        {p.stats.map((s) => (
                          <span key={s.label} className="flex items-center justify-between gap-1">
                            <span className="text-[#c9d9ce]">{s.label}</span>
                            <span className="font-mono font-bold tabular-nums">{s.value}</span>
                          </span>
                        ))}
                        {linked && (
                        <Link
                          href={`/player/${p.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onNavigate?.();
                          }}
                          tabIndex={isFlipped ? 0 : -1}
                          className="mt-1 text-center text-[11px] font-bold text-[#fce08f] underline underline-offset-2"
                        >
                          {t("leaderboard.viewProfile")}
                        </Link>
                        )}
                      </span>
                      <span aria-hidden className="lbc-holo opacity-50" />
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
