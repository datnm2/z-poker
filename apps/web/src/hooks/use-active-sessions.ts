"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/providers/auth-provider";
import { useSseStream, type SseHandlers } from "@/hooks/use-sse-stream";
import { ApiError } from "@/lib/api";
import type { Session } from "@/types/database";

export interface ActiveSession extends Session {
  creator: { id: string; name: string } | null;
  playerIds: string[];
}

/** Open sessions in the user's domain, kept live over the domain SSE stream. */
export function useActiveSessions({ onLocked }: { onLocked?: () => void } = {}) {
  const { api, isLoggedIn, isLoading: authLoading } = useAuth();
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<{ message: string; status?: number } | null>(null);

  const onLockedRef = useRef(onLocked);
  useEffect(() => {
    onLockedRef.current = onLocked;
  }, [onLocked]);

  const reload = useCallback(async () => {
    try {
      const data = await api.get<ActiveSession[]>("/sessions?active=true");
      setSessions(data);
      setError(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const status = err instanceof ApiError ? err.status : undefined;
      setError({ message, status });
    } finally {
      setLoaded(true);
    }
  }, [api]);

  useEffect(() => {
    if (!authLoading && isLoggedIn) void reload();
  }, [authLoading, isLoggedIn, reload]);

  const retry = useCallback(() => {
    setLoaded(false);
    void reload();
  }, [reload]);

  const handlers = useMemo<SseHandlers>(() => {
    const updatePlayers = (sessionId: string, next: (ids: string[]) => string[]) =>
      setSessions((prev) =>
        prev.map((s) => (s.id === sessionId ? { ...s, playerIds: next(s.playerIds ?? []) } : s)),
      );

    return {
      "session.created": (data) => {
        setSessions((prev) =>
          prev.some((s) => s.id === data.session.id) ? prev : [data.session, ...prev],
        );
      },
      "session.player_joined": (data) => {
        const { playerId } = data.sessionPlayer;
        updatePlayers(data.sessionId, (ids) => (ids.includes(playerId) ? ids : [...ids, playerId]));
      },
      "session.player_removed": (data) => {
        updatePlayers(data.sessionId, (ids) => ids.filter((id) => id !== data.playerId));
      },
      "session.locked": (data) => {
        setSessions((prev) => prev.filter((s) => s.id !== data.sessionId));
        onLockedRef.current?.();
      },
    };
  }, []);

  useSseStream({
    path: isLoggedIn ? "/sessions/stream" : null,
    handlers,
    onResync: reload,
    enabled: isLoggedIn,
  });

  return { sessions, loading: authLoading || (isLoggedIn && !loaded), error, retry };
}
