"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/auth-provider";
import { useI18n } from "@/providers/i18n-provider";
import { BottomNav } from "@/components/bottom-nav";
import { Loading } from "@/components/loading";
import { ErrorState } from "@/components/error-state";
import { LandingContent } from "@/components/landing-content";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { useActiveSessions } from "@/hooks/use-active-sessions";
import type { Session } from "@/types/database";

const TILE =
  "flex min-h-[165px] flex-1 flex-col items-center justify-center gap-3 rounded-2xl bg-card px-4 py-3 text-center text-base font-medium transition active:scale-[0.97]";

function TileIcon({ src }: { src: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" width={70} height={70} className="h-[70px] w-[70px] object-cover" />;
}

function CreateSessionForm() {
  const { player, api } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const [buyInInput, setBuyInInput] = useState("100");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const buyIn = parseInt(buyInInput, 10);
  const valid = Number.isFinite(buyIn) && buyIn >= 1;

  const createSession = async (e: FormEvent) => {
    e.preventDefault();
    if (!player || !valid || creating) return;
    setCreating(true);
    setError(null);
    try {
      const data = await api.post<Session>("/sessions", { buyIn });
      router.push(`/session/${data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setCreating(false);
    }
  };

  return (
    <form onSubmit={createSession}>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border-2 border-accent bg-card p-3">
          <p className="text-sm font-bold">{t("leaderboard.modePhysical")}</p>
          <p className="mt-1 text-xs text-muted">{t("leaderboard.modePhysicalDesc")}</p>
        </div>
        <div aria-disabled="true" className="cursor-not-allowed rounded-2xl border-2 border-transparent bg-card p-3 opacity-40">
          <p className="text-sm font-bold">{t("leaderboard.modeOnline")}</p>
          <p className="mt-1 text-xs text-muted">{t("leaderboard.modeOnlineDesc")}</p>
        </div>
      </div>

      <label htmlFor="buy-in" className="mb-2 mt-5 block text-sm font-medium text-muted">
        {t("leaderboard.buyInLabel")}
      </label>
      <input
        id="buy-in"
        type="number"
        inputMode="numeric"
        value={buyInInput}
        onChange={(e) => setBuyInInput(e.target.value.replace(/[^0-9]/g, ""))}
        onBlur={() => {
          if (!buyInInput) setBuyInInput("100");
        }}
        min={1}
        className="w-full rounded-2xl border border-card-border bg-surface-input px-4 py-3 text-center text-3xl font-bold tabular-nums focus:border-accent focus:outline-none"
      />

      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-danger-surface px-3 py-2 text-center text-sm text-danger">
          {error}
        </p>
      )}

      <Button type="submit" disabled={!valid || creating} className="mt-4 w-full">
        {t("leaderboard.create")}
      </Button>
    </form>
  );
}

export default function PlayPage() {
  const { isLoggedIn } = useAuth();
  const { t } = useI18n();
  const { sessions, loading, error, retry } = useActiveSessions();
  const [createOpen, setCreateOpen] = useState(false);

  if (loading) {
    return <Loading fullscreen />;
  }

  if (!isLoggedIn) {
    return <LandingContent variant="public" />;
  }

  if (error) {
    return <ErrorState fullscreen message={error.message} status={error.status} onRetry={retry} />;
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-6 pb-6 pt-24">
      <header className="text-center">
        <h1 className="text-lg font-bold">{t("play.title")}</h1>
        <p className="mt-1 text-xs text-muted" aria-live="polite">
          {sessions.length > 0
            ? t("play.activeCount").replace("{n}", String(sessions.length))
            : t("play.emptyTitle")}
        </p>
      </header>

      <div className="mt-6 flex gap-3">
        <Link href="/sessions" className={TILE}>
          <TileIcon src="/figma/join-session.png" />
          <span className="max-w-[7rem]">{t("play.tileJoin")}</span>
        </Link>
        <button type="button" onClick={() => setCreateOpen(true)} className={TILE}>
          <TileIcon src="/figma/create-session.png" />
          <span className="max-w-[7rem]">{t("play.tileCreate")}</span>
        </button>
      </div>

      <BottomSheet open={createOpen} onClose={() => setCreateOpen(false)} title={t("play.tileCreate")}>
        <CreateSessionForm />
      </BottomSheet>

      <BottomNav />
    </div>
  );
}
