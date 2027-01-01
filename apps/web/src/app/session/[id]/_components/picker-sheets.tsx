"use client";

import { useI18n } from "@/providers/i18n-provider";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import type { Persona } from "./types";

const OPTION = "flex w-full items-start gap-3 rounded-2xl border-2 bg-card px-4 py-3 text-left transition active:scale-[0.98]";

export function McSheet({
  open,
  onClose,
  personas,
  selected,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  personas: Persona[];
  /** null = random. */
  selected: string | null;
  onSelect: (personaId: string | null) => void;
}) {
  const { t, locale } = useI18n();
  const options = [
    { id: null, icon: "🎲", name: t("session.mcPicker.random"), hint: t("session.mcPicker.randomHint") },
    ...personas.map((p) => ({
      id: p.id,
      icon: "🎤",
      name: p.displayName[locale] ?? p.displayName.en,
      hint: `“${p.sample}”`,
    })),
  ];

  return (
    <BottomSheet open={open} onClose={onClose} title={t("session.mcPicker.label")}>
      <div className="space-y-2">
        {options.map((o) => (
          <button
            key={o.id ?? "random"}
            type="button"
            aria-pressed={selected === o.id}
            onClick={() => onSelect(o.id)}
            className={`${OPTION} ${selected === o.id ? "border-accent" : "border-transparent"}`}
          >
            <span aria-hidden className="text-base leading-none">{o.icon}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold">{o.name}</span>
              <span className="line-clamp-2 text-[11px] italic text-muted">{o.hint}</span>
            </span>
          </button>
        ))}
      </div>
    </BottomSheet>
  );
}
