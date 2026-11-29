"use client";

import { useI18n } from "@/providers/i18n-provider";
import { Card } from "@/components/ui/card";
import type { SessionHighlights } from "@/types/database";
import type { Persona } from "./types";

interface Props {
  highlights: SessionHighlights | null;
  personas: Persona[];
  selectedPersonaId: string | null;
  regenerating: boolean;
  isCreator: boolean;
  onOpen: () => void;
  /** Pick a persona and regenerate. null = random, undefined = keep selection. */
  onRegenerate: (personaId?: string | null) => void;
}

const Spinner = () => (
  <span className="inline-block h-2.5 w-2.5 animate-spin rounded-full border border-accent border-t-transparent" />
);

export function HighlightsBanner({
  highlights,
  personas,
  selectedPersonaId,
  regenerating,
  isCreator,
  onOpen,
  onRegenerate,
}: Props) {
  const { t, locale } = useI18n();

  if (!highlights) {
    return (
      <Card className="flex items-center gap-3 px-4 py-3">
        <div className="flex h-9 w-9 animate-pulse items-center justify-center rounded-full bg-accent/20 text-lg">🤖</div>
        <div className="flex-1">
          <p className="text-sm font-bold">{t("session.highlights.loading")}</p>
          <p className="text-xs text-muted">{t("session.highlights.loadingHint")}</p>
        </div>
        {isCreator ? (
          <button
            type="button"
            onClick={() => onRegenerate()}
            disabled={regenerating}
            className="min-h-11 rounded-full bg-accent/20 px-4 text-xs font-bold text-accent transition active:scale-95 disabled:opacity-50"
          >
            {regenerating ? "..." : t("session.highlights.regenerate")}
          </button>
        ) : (
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-muted border-t-transparent" />
        )}
      </Card>
    );
  }

  const options = [
    { id: null, label: "🎲 Random", active: !highlights.personaId && !selectedPersonaId },
    ...personas.map((p) => ({
      id: p.id,
      label: p.displayName[locale] ?? p.displayName.en,
      active: highlights.personaId ? highlights.personaId === p.id : selectedPersonaId === p.id,
    })),
  ];

  return (
    <div>
      <button
        type="button"
        onClick={onOpen}
        className="flex w-full items-center gap-3 overflow-hidden rounded-2xl border border-accent/50 bg-card px-4 py-3 text-left transition active:scale-[0.98]"
      >
        <div className="flex -space-x-2">
          {highlights.items.slice(0, 3).map((it, i) => (
            <span key={i} className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-card bg-black/40 text-lg">
              {it.emoji}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">{t("session.highlights.title")}</p>
          <p className="text-xs text-muted">{t("session.highlights.cta")}</p>
          {highlights.personaName && (
            <p className="mt-1 text-[11px] font-bold uppercase tracking-wide text-accent">
              {t("session.highlights.hostedBy")} &ldquo;{highlights.personaName[locale] ?? highlights.personaName.en}&rdquo;
            </p>
          )}
        </div>
        <span className="text-muted">›</span>
      </button>

      {personas.length > 0 && (
        <div className="scrollbar-none mt-2 flex gap-1.5 overflow-x-auto pb-1">
          {options.map((o) => (
            <button
              key={o.id ?? "random"}
              type="button"
              disabled={regenerating}
              onClick={() => onRegenerate(o.id)}
              className={`min-h-9 whitespace-nowrap rounded-full border px-3 text-[11px] font-bold transition active:scale-95 disabled:opacity-40 ${
                o.active ? "border-accent bg-accent/20 text-accent" : "border-transparent bg-card text-muted"
              }`}
            >
              {regenerating && o.active ? <Spinner /> : o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
