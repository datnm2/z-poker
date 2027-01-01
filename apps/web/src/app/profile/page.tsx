"use client";

import { useState } from "react";
import { useAuth } from "@/providers/auth-provider";
import { useI18n } from "@/providers/i18n-provider";
import { AuthGuard } from "@/components/auth-guard";
import { BottomNav } from "@/components/bottom-nav";
import { PlayerProfile } from "@/components/player-profile";
import { Loading } from "@/components/loading";
import { PageHeader } from "@/components/ui/page-header";

function ProfileContent() {
  const { player, signOut, updatePlayerName } = useAuth();
  const { t } = useI18n();
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  if (!player) {
    return <Loading fullscreen />;
  }

  const startEdit = () => {
    setNameInput(player.name);
    setEditingName(true);
  };

  const saveName = async () => {
    const trimmed = nameInput.trim();
    if (!trimmed || trimmed === player.name) { setEditingName(false); return; }
    setSaving(true);
    setSaveError(null);
    try {
      await updatePlayerName(trimmed);
      setEditingName(false);
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-lg px-6 pb-safe-nav pt-16">
      <PageHeader
        title={t("nav.profile")}
        className="mb-4 min-h-11"
        actions={
          !editingName && (
            <button
              type="button"
              onClick={startEdit}
              className="flex min-h-11 items-center gap-1.5 rounded-full bg-card px-4 text-xs font-bold transition active:scale-[0.97]"
            >
              <svg className="h-3.5 w-3.5 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536M9 11l6-6 3 3-6 6H9v-3z" />
              </svg>
              {t("profile.editName")}
            </button>
          )
        }
      />

      {/* Inline name editor */}
      {editingName && (
        <div className="mb-4">
          <div className="flex items-center gap-2">
            <input
              autoFocus
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") saveName(); if (e.key === "Escape") setEditingName(false); }}
              placeholder={t("profile.namePlaceholder")}
              aria-label={t("profile.namePlaceholder")}
              className="min-h-11 min-w-0 flex-1 rounded-full border border-accent bg-surface-input px-4 text-sm font-medium focus:outline-none"
            />
            <button
              type="button"
              onClick={saveName}
              disabled={saving || !nameInput.trim()}
              className="min-h-11 rounded-full bg-accent px-4 text-xs font-bold text-accent-contrast active:scale-95 disabled:opacity-40"
            >
              {saving ? "…" : t("profile.saveName")}
            </button>
            <button
              type="button"
              onClick={() => setEditingName(false)}
              className="min-h-11 rounded-full bg-card px-4 text-xs text-muted active:scale-95"
            >
              {t("cancel")}
            </button>
          </div>
          {saveError && (
            <p role="alert" className="mt-2 rounded-xl bg-danger-surface px-3 py-2 text-center text-sm text-danger">
              {saveError}
            </p>
          )}
        </div>
      )}

      <PlayerProfile playerId={player.id} name={player.name} />
      <button
        type="button"
        onClick={signOut}
        className="mt-6 min-h-12 w-full rounded-full bg-danger-surface text-sm font-bold text-danger transition active:scale-[0.97]"
      >
        {t("profile.signOut")}
      </button>
      <BottomNav />
    </div>
  );
}

export default function ProfilePage() {
  return (
    <AuthGuard>
      <ProfileContent />
    </AuthGuard>
  );
}
