"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useAuth } from "@/providers/auth-provider";
import { useI18n } from "@/providers/i18n-provider";
import { Avatar } from "@/components/ui/avatar";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { getDivisionInfo, getEloTier } from "@/lib/ranks";
import { HISTORY_LIMIT, winPercent, winRecord, type ChipResult } from "@/lib/stats";
import { ResultDetails } from "./result-details";
import type { PlayerRow } from "./types";

interface BodyProps {
  row: PlayerRow;
  buyIn: number;
  locked: boolean;
  /** Final position in a locked session, otherwise null. */
  place: number | null;
  playerCount: number;
  /** Dealer, or the player's own seat. */
  canEdit: boolean;
  isCreator: boolean;
  /** Chips not yet accounted for by the other seats. */
  remaining: number;
  canRemove: boolean;
  /** Next seat still waiting for chips, for fast dealer entry. */
  next: PlayerRow | null;
  onConfirm: (chips: number) => Promise<void>;
  onRemove: () => Promise<void>;
  onNext: (sessionPlayerId: string) => void;
}

/** Same figure as the profile page: share of locked sessions finished ahead. */
function useWinRate(playerId: string) {
  const { api } = useAuth();
  const [label, setLabel] = useState("…");

  useEffect(() => {
    let cancelled = false;
    api
      .get<ChipResult[]>(`/players/${playerId}/history?limit=${HISTORY_LIMIT}`)
      .then((history) => {
        const { wins, total } = winRecord(history);
        if (!cancelled) setLabel(total > 0 ? `${winPercent(wins, total)}% (${wins}/${total})` : "-");
      })
      .catch(() => {
        if (!cancelled) setLabel("-");
      });
    return () => {
      cancelled = true;
    };
  }, [api, playerId]);

  return label;
}

function SheetBody(p: BodyProps) {
  const { t } = useI18n();
  const { row, buyIn, locked, canEdit, isCreator } = p;
  const saved = row.chipsEnd;
  const [editing, setEditing] = useState(saved == null);
  const [draft, setDraft] = useState(saved != null ? String(saved) : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const winRate = useWinRate(row.playerId);
  const showInput = !locked && canEdit && editing;

  useEffect(() => {
    if (showInput) inputRef.current?.focus();
  }, [showInput]);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const chips = parseInt(draft, 10);
    if (!Number.isFinite(chips) || busy) return;
    if (await run(() => p.onConfirm(chips))) setEditing(false);
  };

  const tier = getEloTier(row.eloAfter ?? row.player.elo);
  const stars = getDivisionInfo(row.eloAfter ?? row.player.elo).stars;
  const delta = saved != null ? saved - buyIn : null;

  return (
    <div>
      <div className="flex flex-col items-center">
        <Avatar name={row.player.name} src={row.player.avatarUrl} size={72} className="ring-2 ring-blue-500" />
        <span className={`mt-2 inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-xs font-bold ${tier.bgClass} ${tier.colorClass}`}>
          {tier.icon} {t(tier.key)}
          {stars > 0 && <span aria-label={`${stars}/3`}>{"★".repeat(stars) + "☆".repeat(3 - stars)}</span>}
        </span>
        <dl className="mt-3 grid w-full grid-cols-2 gap-2 text-center">
          <div className="rounded-2xl bg-card px-2 py-2">
            <dt className="text-xs text-muted">{t("session.elo")}</dt>
            <dd className="text-base font-bold tabular-nums">
              {locked && row.eloBefore != null && row.eloAfter != null
                ? `${row.eloBefore} → ${row.eloAfter}`
                : row.player.elo}
            </dd>
          </div>
          <div className="rounded-2xl bg-card px-2 py-2">
            <dt className="text-xs text-muted">{t("profile.winRate")}</dt>
            <dd className="text-base font-bold tabular-nums" aria-live="polite">{winRate}</dd>
          </div>
        </dl>
        {row.player.jackpot > 0 && (
          <p className="mt-2 text-xs font-bold tabular-nums text-gold">
            💰 {t("session.jackpotTotal")}: {row.player.jackpot}
          </p>
        )}
      </div>

      {showInput ? (
        <form onSubmit={submit} className="mt-5">
          <input
            ref={inputRef}
            type="number"
            inputMode="numeric"
            min={0}
            value={draft}
            onChange={(e) => setDraft(e.target.value.replace(/[^0-9]/g, ""))}
            placeholder="0"
            aria-label={t("session.chipsPlaceholder")}
            className="w-full rounded-2xl border border-card-border bg-surface-input px-4 py-3 text-center text-5xl font-bold tabular-nums placeholder:text-muted/40 focus:border-accent focus:outline-none"
          />
          <p className="mt-2 text-center text-xs text-muted">
            {t("session.sheet.remaining").replace("{n}", p.remaining.toLocaleString())}
          </p>
          <Button type="submit" disabled={draft === "" || busy} className="mt-3 w-full">
            {t("session.confirm")}
          </Button>
        </form>
      ) : (
        <div className="mt-5 text-center">
          <p className="text-xs text-muted">{t("session.chips")}</p>
          <p className="text-6xl font-bold tabular-nums">{saved ?? "–"}</p>
          {locked && delta != null && (
            <p className={`mt-1 text-sm font-bold tabular-nums ${delta >= 0 ? "text-success" : "text-danger"}`}>
              {delta >= 0 ? "+" : ""}
              {delta}
            </p>
          )}
          {!locked && saved != null && (
            <p className="mt-1 text-sm font-bold text-success">✓ {t("session.confirmed")}</p>
          )}
          {/* Only the dealer may reopen a confirmed count. */}
          {!locked && isCreator && (
            <Button
              variant="outlined"
              onClick={() => {
                setDraft(saved != null ? String(saved) : "");
                setEditing(true);
              }}
              className="mt-3 w-full"
            >
              {t("session.edit")}
            </Button>
          )}
        </div>
      )}

      {locked && p.place != null && (
        <ResultDetails row={row} place={p.place} playerCount={p.playerCount} buyIn={buyIn} />
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-danger-surface px-3 py-2 text-center text-sm text-danger">
          {error}
        </p>
      )}

      {!locked && isCreator && !editing && p.next && (
        <Button onClick={() => p.onNext(p.next!.id)} className="mt-3 w-full">
          <span className="truncate">{t("session.sheet.next").replace("{name}", p.next.player.name)}</span>
        </Button>
      )}

      <div className="mt-4 flex gap-3">
        <Link
          href={`/player/${row.playerId}`}
          className="flex min-h-12 flex-1 items-center justify-center rounded-full bg-card px-4 text-sm font-bold transition active:scale-[0.97]"
        >
          {t("session.sheet.profile")}
        </Link>
        {p.canRemove && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (window.confirm(t("session.manage.removeConfirm"))) void run(p.onRemove);
            }}
            className="min-h-12 flex-1 rounded-full bg-danger-surface px-4 text-sm font-bold text-danger transition active:scale-[0.97] disabled:opacity-50"
          >
            {t("session.manage.remove")}
          </button>
        )}
      </div>
    </div>
  );
}

export function PlayerSheet({ row, onClose, ...body }: Omit<BodyProps, "row"> & { row: PlayerRow | null; onClose: () => void }) {
  return (
    <BottomSheet open={row != null} onClose={onClose} title={row?.player.name ?? ""}>
      {/* Keyed so the draft resets when moving to another seat. */}
      {row && <SheetBody key={row.id} row={row} {...body} />}
    </BottomSheet>
  );
}
