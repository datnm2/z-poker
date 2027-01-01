"use client";

import { useState, type ReactNode } from "react";
import { useI18n } from "@/providers/i18n-provider";
import { Avatar } from "@/components/ui/avatar";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { TierBadge } from "@/components/tier-badge";
import type { Player } from "@/types/database";
import type { PlayerRow } from "./types";

export type ManageTab = "seated" | "add";

const PILL = "min-h-11 flex-shrink-0 rounded-full px-4 text-sm font-bold transition active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40";
const PILL_DANGER = `${PILL} bg-danger-surface text-danger`;

function PersonRow({ player, tag, children }: { player: Pick<Player, "name" | "email" | "avatarUrl" | "elo">; tag?: string; children: ReactNode }) {
  return (
    <li className="flex min-h-[64px] items-center gap-3 rounded-2xl bg-card px-4 py-2">
      <Avatar name={player.name} src={player.avatarUrl} size={40} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate text-sm font-bold">{player.name}</span>
          {tag && (
            <span className="flex-shrink-0 rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-accent-contrast">{tag}</span>
          )}
        </span>
        <span className="block truncate text-xs text-muted">{player.email}</span>
        <span className="mt-1 flex">
          <TierBadge elo={player.elo} />
        </span>
      </span>
      {children}
    </li>
  );
}

/** Dealer's list of who is at the table, and who can still be added. */
export function ManagePlayersSheet({
  tab,
  onTab,
  onClose,
  seated,
  candidates,
  myId,
  seatsNeeded,
  error,
  onAdd,
  onKick,
  onLeave,
}: {
  /** null = closed. */
  tab: ManageTab | null;
  onTab: (tab: ManageTab) => void;
  onClose: () => void;
  seated: PlayerRow[];
  /** null while the domain player list is loading. */
  candidates: Player[] | null;
  myId: string | undefined;
  /** Others who still have to join before the dealer may add or remove people. */
  seatsNeeded: number;
  error: string | null;
  onAdd: (playerId: string) => Promise<void>;
  onKick: (sessionPlayerId: string) => void;
  onLeave: () => void;
}) {
  const { t } = useI18n();
  const [adding, setAdding] = useState<string | null>(null);
  const blocked = seatsNeeded > 0;

  const add = async (playerId: string) => {
    setAdding(playerId);
    await onAdd(playerId);
    setAdding(null);
  };

  return (
    <BottomSheet open={tab != null} onClose={onClose} title={t("session.manage.title")}>
      <div className="mb-3 flex gap-1 rounded-full bg-card p-1">
        {(["seated", "add"] as const).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={tab === key}
            onClick={() => onTab(key)}
            className={`min-h-11 flex-1 rounded-full text-sm font-bold transition ${tab === key ? "bg-accent text-accent-contrast" : "text-muted"}`}
          >
            {key === "seated" ? `${t("session.manage.seated")} (${seated.length})` : t("session.manage.addPlayer")}
          </button>
        ))}
      </div>

      {blocked && (
        <p className="mb-3 rounded-2xl bg-card px-4 py-3 text-sm font-medium">
          {t("session.manage.need").replace("{n}", String(seatsNeeded))}
        </p>
      )}
      {error && (
        <p role="alert" className="mb-3 rounded-2xl bg-danger-surface px-4 py-2.5 text-center text-sm font-bold text-danger">
          {error}
        </p>
      )}

      {tab === "seated" &&
        (seated.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">{t("session.empty")}</p>
        ) : (
          <ul className="space-y-2">
            {seated.map((row) => (
              <PersonRow key={row.id} player={row.player} tag={row.playerId === myId ? t("session.you") : undefined}>
                {row.playerId === myId ? (
                  <button type="button" onClick={onLeave} className={PILL_DANGER}>
                    {t("session.leave")}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={blocked}
                    onClick={() => onKick(row.id)}
                    aria-label={`${t("session.manage.remove")}: ${row.player.name}`}
                    className={PILL_DANGER}
                  >
                    {t("session.manage.remove")}
                  </button>
                )}
              </PersonRow>
            ))}
          </ul>
        ))}

      {tab === "add" &&
        (candidates === null ? (
          <p className="py-8 text-center text-sm text-muted">{t("sessions.history.loading")}</p>
        ) : candidates.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">{t("session.manage.none")}</p>
        ) : (
          <ul className="space-y-2">
            {candidates.map((c) => (
              <PersonRow key={c.id} player={c}>
                <button
                  type="button"
                  disabled={blocked || adding != null}
                  onClick={() => void add(c.id)}
                  aria-label={`${t("session.manage.add")}: ${c.name}`}
                  className={`${PILL} bg-accent text-accent-contrast`}
                >
                  {t("session.manage.add")}
                </button>
              </PersonRow>
            ))}
          </ul>
        ))}
    </BottomSheet>
  );
}

/** Asks before someone leaves the table, be it the dealer or a removed player. */
export function ConfirmLeaveSheet({
  row,
  isMe,
  onClose,
  onConfirm,
}: {
  /** null = closed. */
  row: PlayerRow | null;
  isMe: boolean;
  onClose: () => void;
  onConfirm: (sessionPlayerId: string) => Promise<void>;
}) {
  const { t } = useI18n();
  return (
    <BottomSheet open={row != null} onClose={onClose} title={t(isMe ? "session.leaveTitle" : "session.manage.removeConfirm")}>
      {row && <ConfirmBody key={row.id} row={row} isMe={isMe} onClose={onClose} onConfirm={onConfirm} />}
    </BottomSheet>
  );
}

function ConfirmBody({
  row,
  isMe,
  onClose,
  onConfirm,
}: {
  row: PlayerRow;
  isMe: boolean;
  onClose: () => void;
  onConfirm: (sessionPlayerId: string) => Promise<void>;
}) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm(row.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      {!isMe && (
        <div className="flex items-center gap-3">
          <Avatar name={row.player.name} src={row.player.avatarUrl} size={56} />
          <div className="min-w-0">
            <p className="truncate text-base font-bold">{row.player.name}</p>
            <p className="truncate text-xs text-muted">{row.player.email}</p>
            <TierBadge elo={row.player.elo} className="mt-1" />
          </div>
        </div>
      )}
      <p className="text-sm text-muted">
        {row.chipsEnd != null && `${t("session.manage.chipsLost").replace("{n}", row.chipsEnd.toLocaleString())} `}
        {t(isMe ? "session.leaveHint" : "session.manage.removeHint")}
      </p>
      {error && (
        <p role="alert" className="rounded-xl bg-danger-surface px-3 py-2 text-center text-sm text-danger">
          {error}
        </p>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={() => void confirm()}
        className="min-h-12 w-full rounded-full bg-red-700 px-5 text-sm font-bold text-white transition active:scale-[0.97] disabled:opacity-50"
      >
        {t(isMe ? "session.leave" : "session.manage.remove")}
      </button>
      <Button variant="secondary" onClick={onClose} className="w-full">
        {t(isMe ? "session.stay" : "session.manage.keep")}
      </Button>
    </div>
  );
}
