"use client";

import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import { useParams } from "next/navigation";
import { useAuth } from "@/providers/auth-provider";
import { useI18n } from "@/providers/i18n-provider";
import { Loading } from "@/components/loading";
import { ErrorState } from "@/components/error-state";
import { ApiError } from "@/lib/api";
import { localDate } from "@/lib/date";
import { useSseStream, type SseHandlers } from "@/hooks/use-sse-stream";
import type { Session, Player, SessionHighlights } from "@/types/database";
import { HighlightsStory } from "@/components/highlights-story";
import { ShareButton } from "@/components/share-button";
import { DealerBadge, StatusBadge } from "@/components/ui/badges";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { DealerBar } from "./_components/dealer-bar";
import { HighlightsBanner } from "./_components/highlights-banner";
import { ConfirmLeaveSheet, ManagePlayersSheet, type ManageTab } from "./_components/manage-sheets";
import { McSheet } from "./_components/picker-sheets";
import { PlayerSheet } from "./_components/player-sheet";
import { PotMeter } from "./_components/pot-meter";
import { ResultsTable } from "./_components/results-table";
import { SessionTable } from "./_components/session-table";
import { StakesCard } from "./_components/stakes-card";
import type { Persona, PlayerRow, SessionDetail } from "./_components/types";

function SessionContent() {
  const { id } = useParams<{ id: string }>();
  const { player: me, api } = useAuth();
  const { t, locale } = useI18n();

  const [session, setSession] = useState<Session | null>(null);
  const [players, setPlayers] = useState<PlayerRow[]>([]);
  const [highlights, setHighlights] = useState<SessionHighlights | null>(null);
  const [storyOpen, setStoryOpen] = useState(false);
  const storyAutoShown = useRef(false);
  const prevLockedRef = useRef<boolean>(false);
  const [justLocked, setJustLocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<{ message: string; status?: number } | null>(null);
  const [selectedSpId, setSelectedSpId] = useState<string | null>(null);
  const [manageTab, setManageTab] = useState<ManageTab | null>(null);
  // Seat waiting for the "leave the table?" confirm, and the tab to go back to.
  const [leaving, setLeaving] = useState<{ spId: string; back: ManageTab | null } | null>(null);
  const [joining, setJoining] = useState(false);
  const [domainPlayers, setDomainPlayers] = useState<Player[] | null>(null);
  const [locking, setLocking] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [regenerating, setRegenerating] = useState(false);
  const [personas, setPersonas] = useState<Persona[]>([]);
  // null = random (default); otherwise specific persona id
  const [selectedPersonaId, setSelectedPersonaId] = useState<string | null>(null);
  const [mcOpen, setMcOpen] = useState(false);
  const [fetchedDealerName, setFetchedDealerName] = useState<string | null>(null);

  const inFlightRef = useRef<Promise<void> | null>(null);
  const fetchSession = useCallback(async () => {
    if (inFlightRef.current) return inFlightRef.current;
    const p = (async () => {
      try {
        const detail = await api.get<SessionDetail>(`/sessions/${id}`);
        setLoadError(null);
        setSession(detail.session);
        if (!prevLockedRef.current && detail.session.isLocked) {
          setJustLocked(true);
        }
        prevLockedRef.current = detail.session.isLocked;
        setPlayers(detail.players);
        setHighlights(detail.highlights);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        const status = err instanceof ApiError ? err.status : undefined;
        setLoadError({ message, status });
      } finally {
        setLoading(false);
      }
    })();
    inFlightRef.current = p;
    try {
      await p;
    } finally {
      inFlightRef.current = null;
    }
  }, [id, api]);

  useEffect(() => {
    fetchSession();
  }, [fetchSession]);

  // Fetch MC personas once so the creator can pick one before locking
  // (or regenerating highlights).
  useEffect(() => {
    let cancelled = false;
    api
      .get<Persona[]>("/sessions/personas")
      .then((list) => {
        if (!cancelled) setPersonas(list);
      })
      .catch(() => {
        /* non-fatal — picker just stays empty, defaults to random */
      });
    return () => {
      cancelled = true;
    };
  }, [api]);

  // The dealer's name comes from their seat; fetch it only if they have none.
  const dealerId = session?.createdBy;
  const dealerSeatName = players.find((p) => p.playerId === dealerId)?.player.name;
  const needsDealerName = !!dealerId && !dealerSeatName && dealerId !== me?.id;
  useEffect(() => {
    if (!needsDealerName) return;
    let cancelled = false;
    api
      .get<Player>(`/players/${dealerId}`)
      .then((p) => {
        if (!cancelled) setFetchedDealerName(p.name);
      })
      .catch(() => {
        /* non-fatal — the dealer card just shows no name */
      });
    return () => {
      cancelled = true;
    };
  }, [api, dealerId, needsDealerName]);

  // Auto-show story once per (session, user) when highlights arrive
  useEffect(() => {
    if (!highlights || !me || !session?.isLocked || storyAutoShown.current) return;
    storyAutoShown.current = true;
    const key = `highlights.seen.${session.id}.${me.id}`;
    if (typeof window === "undefined" || localStorage.getItem(key)) return;
    localStorage.setItem(key, "1");
    const timer = setTimeout(() => setStoryOpen(true), 400);
    return () => clearTimeout(timer);
  }, [highlights, me, session?.id, session?.isLocked]);

  const sseHandlers = useMemo<SseHandlers>(
    () => ({
      "session.player_joined": (data) => {
        setPlayers((prev) => {
          if (prev.some((p) => p.id === data.sessionPlayer.id)) return prev;
          return [...prev, data.sessionPlayer];
        });
      },
      "session.player_removed": (data) => {
        setPlayers((prev) => prev.filter((p) => p.id !== data.sessionPlayerId));
      },
      "session.chips_updated": (data) => {
        // Skip the echo of our own action — the UI already reflects it, and a
        // late echo could briefly overwrite a newer value.
        if (me && data.actorId === me.id) return;
        setPlayers((prev) =>
          prev.map((p) =>
            p.id === data.sessionPlayerId ? { ...p, chipsEnd: data.chipsEnd } : p,
          ),
        );
      },
      "session.locked": (data) => {
        if (!prevLockedRef.current) {
          setJustLocked(true);
          // Trigger haptic feedback for Jackpot payout if any
          if (data.results.some((r) => r.jackpotChange > 0)) {
            if (typeof window !== "undefined" && "vibrate" in navigator) {
              navigator.vibrate([100, 50, 100, 50, 200]);
            }
          }
        }
        prevLockedRef.current = true;
        setSelectedSpId(null);
        setManageTab(null);
        setLeaving(null);
        setMcOpen(false);
        setSession((prev) =>
          prev ? { ...prev, isLocked: true, lockedAt: new Date().toISOString() } : prev,
        );
        const byId = new Map(data.results.map((r) => [r.playerId, r]));
        setPlayers((prev) =>
          prev.map((p) => {
            const r = byId.get(p.playerId);
            if (!r) return p;
            return {
              ...p,
              eloBefore: r.eloBefore,
              eloAfter: r.eloAfter,
              streakBonus: r.streakBonus,
              jackpotPaid: r.jackpotChange < 0 ? Math.abs(r.jackpotChange) : 0,
              player: {
                ...p.player,
                jackpot: r.jackpotAfter,
              },
            };
          }),
        );
      },
      "session.highlights_ready": (data) => {
        setHighlights(data.highlights);
        setRegenerating(false);
      },
    }),
    [me],
  );

  useSseStream({
    path: id ? `/sessions/${id}/stream` : null,
    handlers: sseHandlers,
    onResync: fetchSession,
    enabled: !!id && !!me,
  });

  const joinSession = async () => {
    if (!session || !me || joining) return;
    setJoining(true);
    setActionError(null);
    try {
      await api.post(`/sessions/${session.id}/players`, { self: true });
    } catch (e) {
      setActionError(e instanceof Error ? e.message : String(e));
    }
    // The joiner's own SSE connection may have been opened after the server
    // published session.player_joined, so they'd miss their own join event.
    // Other tabs get the SSE patch; this tab needs a refetch to see itself.
    await fetchSession();
    setJoining(false);
  };

  const setSeatChips = (spId: string, chipsEnd: number | null) =>
    setPlayers((prev) => prev.map((p) => (p.id === spId ? { ...p, chipsEnd } : p)));

  /** Saves optimistically and rolls back (rethrowing) if the server refuses. */
  const confirmChips = async (spId: string, chips: number) => {
    if (!session) return;
    const previous = players.find((p) => p.id === spId)?.chipsEnd ?? null;
    setSeatChips(spId, chips);
    try {
      await api.patch(`/sessions/${session.id}/players/${spId}`, { chipsEnd: chips });
    } catch (e) {
      setSeatChips(spId, previous);
      throw e;
    }
  };

  const lockSession = async () => {
    if (!session) return;
    setLocking(true);
    try {
      await api.post(`/sessions/${session.id}/lock`, {
        personaId: selectedPersonaId,
      });
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Failed to lock session");
    }
    setLocking(false);
  };

  const regenerateHighlights = async (personaIdArg?: string | null) => {
    if (!session || regenerating) return;
    const pid = personaIdArg !== undefined ? personaIdArg : selectedPersonaId;
    if (personaIdArg !== undefined) setSelectedPersonaId(personaIdArg);
    setRegenerating(true);
    try {
      await api.post(`/sessions/${session.id}/highlights/regenerate`, {
        personaId: pid,
      });
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed to regenerate");
      setRegenerating(false);
      return;
    }
    // Stay in loading state until session.highlights_ready SSE event arrives;
    // that handler calls setHighlights() which flips the banner.
    setTimeout(() => setRegenerating(false), 15_000);
  };

  if (loading) {
    return <Loading fullscreen />;
  }

  if (loadError || !session) {
    return (
      <ErrorState
        fullscreen
        message={loadError?.message}
        status={loadError?.status}
        onRetry={() => {
          setLoading(true);
          fetchSession();
        }}
      />
    );
  }

  const locked = session.isLocked;
  const isCreator = session.createdBy === me?.id;
  const myRow = players.find((p) => p.playerId === me?.id);
  const canJoin = !myRow && !locked && !!me;

  const expectedTotal = session.buyIn * players.length;
  const actualTotal = players.reduce((sum, p) => sum + (p.chipsEnd ?? 0), 0);
  const enteredCount = players.filter((p) => p.chipsEnd != null).length;
  const allChipsEntered = players.length > 0 && enteredCount === players.length;
  const isValid = players.length >= 2 && allChipsEntered && actualTotal === expectedTotal;

  const otherCount = players.filter((p) => p.playerId !== session.createdBy).length;
  const seatsNeeded = Math.max(0, 3 - otherCount);
  const canManagePlayers = isCreator && !locked && seatsNeeded === 0;

  // Sorted by chipsEnd desc for results, by Elo desc for open sessions
  const seatedPlayers = locked
    ? [...players].sort((a, b) => (b.chipsEnd ?? 0) - (a.chipsEnd ?? 0))
    : [...players].sort((a, b) => b.player.elo - a.player.elo);

  const leavingRow = players.find((p) => p.id === leaving?.spId) ?? null;
  const selectedRow = players.find((p) => p.id === selectedSpId) ?? null;
  const nextPending =
    seatedPlayers.find((p) => p.chipsEnd == null && p.id !== selectedSpId) ?? null;

  const openManage = async (tab: ManageTab) => {
    setManageTab(tab);
    setActionError(null);
    if (tab !== "add") return;
    try {
      setDomainPlayers(await api.get<Player[]>("/players"));
    } catch (e) {
      setManageTab("seated");
      setActionError(e instanceof Error ? e.message : String(e));
    }
  };

  const addOtherPlayer = async (playerId: string) => {
    setActionError(null);
    try {
      await api.post(`/sessions/${session.id}/players`, { playerId });
      await fetchSession();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : String(e));
    }
  };

  const removePlayer = async (spId: string) => {
    await api.delete(`/sessions/${session.id}/players/${spId}`);
    setPlayers((prev) => prev.filter((p) => p.id !== spId));
    setManageTab(leaving?.back ?? null);
    setLeaving(null);
    await fetchSession();
  };

  const askLeave = (spId: string) => {
    setActionError(null);
    setLeaving({ spId, back: manageTab });
    setManageTab(null);
    setSelectedSpId(null);
  };

  const showLockError = (message: string) => {
    setActionError(message);
    setTimeout(() => setActionError(null), 3000);
  };

  const handleLockClick = () => {
    if (locking) return;
    if (!allChipsEntered) return showLockError(t("session.lockErrorNotReady"));
    if (!isValid) return showLockError(t("session.lockErrorInvalid"));
    setActionError(null);
    lockSession();
  };

  const localTime = new Date(session.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const dealerName = dealerSeatName ?? (isCreator ? me?.name : fetchedDealerName);

  const selectedPersona = personas.find((p) => p.id === selectedPersonaId);
  const mcLabel =
    personas.length > 0
      ? (selectedPersona?.displayName[locale] ??
        selectedPersona?.displayName.en ??
        t("session.mcPicker.random"))
      : null;

  // Share data — only meaningful once the session is locked. The text is
  // personalized to the current user's result (win/loss/even) when they're a
  // participant; non-participants get a generic spectator copy.
  const shareData = (() => {
    if (typeof window === "undefined" || !locked) return null;
    const url = window.location.href;
    const winner = seatedPlayers[0];
    const ogTitle = t("share.og.title")
      .replace("{date}", localDate(session.createdAt))
      .replace("{winner}", winner?.player.name ?? "?");

    let text: string;
    if (myRow && myRow.chipsEnd != null && myRow.eloAfter != null && myRow.eloBefore != null) {
      const chipDelta = myRow.chipsEnd - session.buyIn;
      const eloDelta = myRow.eloAfter - myRow.eloBefore;
      const chipStr = chipDelta > 0 ? `+${chipDelta}` : String(chipDelta);
      const eloStr = eloDelta > 0 ? `+${eloDelta}` : String(eloDelta);
      const key =
        chipDelta > 0 ? "share.recap.win" : chipDelta < 0 ? "share.recap.loss" : "share.recap.even";
      text = t(key).replace("{chips}", chipStr).replace("{elo}", eloStr);
    } else {
      text = t("share.recap.spectator");
    }

    return { title: ogTitle, text, url };
  })();

  return (
    <div className="mx-auto w-full max-w-lg space-y-4 px-6 pb-4 pt-16">
      <PageHeader
        back
        title={t("session.title")}
        subtitle={`${localDate(session.createdAt)} ${localTime} · ${t("session.buyIn")}: ${session.buyIn}`}
        actions={shareData && <ShareButton data={shareData} />}
      />

      <Card className="px-5 py-3">
        <div className="flex items-center gap-2">
          <DealerBadge />
          <span className="min-w-0 flex-1 truncate text-sm font-medium">{dealerName}</span>
          <StatusBadge ended={locked} />
        </div>
        {isCreator && !locked && (
          <div className="mt-3 flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold">{t(myRow ? "session.dealerSeated" : "session.dealerOnly")}</p>
              <p className="text-xs text-muted">{t(myRow ? "session.dealerSeatedHint" : "session.dealerOnlyHint")}</p>
            </div>
            {myRow ? (
              <button
                type="button"
                onClick={() => askLeave(myRow.id)}
                className="min-h-11 flex-shrink-0 rounded-full bg-danger-surface px-4 text-sm font-bold text-danger transition active:scale-[0.97]"
              >
                {t("session.leave")}
              </button>
            ) : (
              <Button onClick={joinSession} disabled={joining} className="flex-shrink-0">
                {t("session.sitDown")}
              </Button>
            )}
          </div>
        )}
      </Card>

      {/* Above the table, so it is visible however many seats there are. */}
      {!locked && players.length > 0 && (
        <PotMeter
          actual={actualTotal}
          expected={expectedTotal}
          entered={enteredCount}
          seats={players.length}
          allEntered={allChipsEntered}
          valid={isValid}
        />
      )}

      {!locked && players.length > 0 && (
        <StakesCard players={players} myId={me?.id} myElo={me?.elo ?? null} />
      )}

      {locked && (
        <ResultsTable
          players={seatedPlayers}
          buyIn={session.buyIn}
          justLocked={justLocked}
          onSelect={setSelectedSpId}
        />
      )}

      {locked && (
        <HighlightsBanner
          highlights={highlights}
          personas={personas}
          selectedPersonaId={selectedPersonaId}
          regenerating={regenerating}
          isCreator={isCreator}
          onOpen={() => setStoryOpen(true)}
          onRegenerate={regenerateHighlights}
        />
      )}

      {!locked && players.length > 0 && (
        <p className="flex items-center justify-between gap-3 text-xs text-muted">
          <span>{t("session.sheet.tapHint")}</span>
          <span className="flex-shrink-0 italic">{t("session.sortedByElo")}</span>
        </p>
      )}

      {isCreator && !locked && (
        <Button variant="secondary" onClick={() => openManage("seated")} className="w-full">
          {t("session.manage.title")}
        </Button>
      )}

      {!locked && (
        <SessionTable
          players={seatedPlayers}
          myId={me?.id}
          dealerId={session.createdBy}
          onSelect={setSelectedSpId}
          onAddPlayer={canManagePlayers ? () => openManage("add") : undefined}
        >
          <DealerBar
            canJoin={canJoin && !isCreator}
            isCreator={isCreator}
            needsMyChips={!isCreator && !!myRow && myRow.chipsEnd == null}
            showWaiting={!isCreator && !!myRow && myRow.chipsEnd != null}
            canLock={isCreator && players.length >= 2}
            lockReady={isValid}
            locking={locking}
            seatsNeeded={otherCount > 0 ? seatsNeeded : 0}
            error={actionError}
            mcLabel={mcLabel}
            onJoin={joinSession}
            onEnterMine={() => setSelectedSpId(myRow?.id ?? null)}
            onLock={handleLockClick}
            onPickMc={() => setMcOpen(true)}
          />
        </SessionTable>
      )}

      <PlayerSheet
        row={selectedRow}
        onClose={() => setSelectedSpId(null)}
        buyIn={session.buyIn}
        locked={locked}
        place={locked && selectedRow ? seatedPlayers.indexOf(selectedRow) + 1 : null}
        playerCount={players.length}
        canEdit={isCreator || selectedRow?.playerId === me?.id}
        isCreator={isCreator}
        remaining={expectedTotal - actualTotal + (selectedRow?.chipsEnd ?? 0)}
        onRemove={
          selectedRow && !locked && isCreator && (canManagePlayers || selectedRow.playerId === me?.id)
            ? () => askLeave(selectedRow.id)
            : undefined
        }
        removeLabel={t(selectedRow?.playerId === me?.id ? "session.leave" : "session.manage.remove")}
        next={nextPending}
        onNext={setSelectedSpId}
        onConfirm={async (chips) => {
          if (!selectedRow) return;
          await confirmChips(selectedRow.id, chips);
          // Players are done after their own count; the dealer keeps going.
          if (!isCreator) setSelectedSpId(null);
        }}
      />

      <ManagePlayersSheet
        tab={manageTab}
        onTab={openManage}
        onClose={() => setManageTab(null)}
        seated={seatedPlayers}
        candidates={domainPlayers?.filter((dp) => !players.some((p) => p.playerId === dp.id)) ?? null}
        myId={me?.id}
        seatsNeeded={seatsNeeded}
        error={actionError}
        onAdd={addOtherPlayer}
        onKick={askLeave}
        onLeave={() => myRow && askLeave(myRow.id)}
      />

      <ConfirmLeaveSheet
        row={leavingRow}
        isMe={leavingRow?.playerId === me?.id}
        onClose={() => {
          setManageTab(leaving?.back ?? null);
          setLeaving(null);
        }}
        onConfirm={removePlayer}
      />

      <McSheet
        open={mcOpen}
        onClose={() => setMcOpen(false)}
        personas={personas}
        selected={selectedPersonaId}
        onSelect={(personaId) => {
          setSelectedPersonaId(personaId);
          setMcOpen(false);
        }}
      />

      {storyOpen && highlights && (
        <HighlightsStory
          items={highlights.items}
          players={players}
          personaName={highlights.personaName}
          onClose={() => setStoryOpen(false)}
        />
      )}
    </div>
  );
}

export default SessionContent;
