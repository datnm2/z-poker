"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/providers/i18n-provider";

const HYPE_KEYS = [
  "session.hype1", "session.hype2", "session.hype3",
  "session.hype4", "session.hype5", "session.hype6",
] as const;

// Buttons on the felt: white for the main action, dark rim green otherwise.
const PILL = "min-h-12 w-full rounded-full px-5 text-sm font-bold uppercase tracking-wide transition active:scale-[0.97]";
const PILL_LIGHT = `${PILL} bg-white text-[#122715]`;
const PILL_DARK = `${PILL} bg-felt-rim text-white`;

function WaitingBanner() {
  const { t } = useI18n();
  const [idx, setIdx] = useState(() => Math.floor(Math.random() * HYPE_KEYS.length));
  const [fade, setFade] = useState(true);

  useEffect(() => {
    let swap: ReturnType<typeof setTimeout>;
    const interval = setInterval(() => {
      setFade(false);
      swap = setTimeout(() => {
        setIdx((prev) => (prev + 1) % HYPE_KEYS.length);
        setFade(true);
      }, 300);
    }, 4000);
    return () => {
      clearInterval(interval);
      clearTimeout(swap);
    };
  }, []);

  return (
    <div className="rounded-3xl bg-felt-rim px-4 py-3 text-white">
      <div className="flex items-center gap-3">
        <span className="poker-chip animate-chip-spin inline-block h-4 w-4 flex-shrink-0" />
        <p className="text-sm font-bold">{t("session.allChipsReady")}</p>
      </div>
      <p className={`mt-2 text-xs italic text-white/75 transition-opacity duration-300 ${fade ? "opacity-100" : "opacity-0"}`}>
        {t(HYPE_KEYS[idx])}
      </p>
    </div>
  );
}

interface Props {
  /** Players only; the dealer joins from the card at the top. */
  canJoin: boolean;
  isCreator: boolean;
  /** Non-dealer participant who still has to enter chips. */
  needsMyChips: boolean;
  showWaiting: boolean;
  /** Dealer may lock once two or more players are seated. */
  canLock: boolean;
  lockReady: boolean;
  locking: boolean;
  /** Seats still needed before the dealer can add or remove players. */
  seatsNeeded: number;
  error: string | null;
  /** Label of the selected MC persona, or null when there are no personas. */
  mcLabel: string | null;
  onJoin: () => void;
  onEnterMine: () => void;
  onLock: () => void;
  onPickMc: () => void;
}

export function DealerBar(p: Props) {
  const { t } = useI18n();

  return (
    <div className="space-y-2">
      {p.showWaiting && <WaitingBanner />}

      {p.error && (
        <p role="alert" className="animate-slide-in rounded-2xl bg-danger-surface px-4 py-2.5 text-center text-sm font-bold text-danger">
          {p.error}
        </p>
      )}

      {p.canJoin && (
        <div>
          <button type="button" onClick={p.onJoin} className={PILL_LIGHT}>
            {t("session.joinSession")}
          </button>
          <p className="mt-1.5 text-center text-xs italic text-white/80">
            {t("session.joinHype")}
          </p>
        </div>
      )}

      {p.needsMyChips && (
        <button type="button" onClick={p.onEnterMine} className={PILL_LIGHT}>
          {t("session.sheet.enterMine")}
        </button>
      )}

      {p.isCreator && p.seatsNeeded > 0 && (
        <p className="text-center text-xs text-white/80">
          {t("session.manage.need").replace("{n}", String(p.seatsNeeded))}
        </p>
      )}

      {p.canLock && (
        <>
          {p.mcLabel && (
            <button
              type="button"
              onClick={p.onPickMc}
              className="flex min-h-11 w-full items-center justify-between gap-2 rounded-full bg-black/30 px-5 text-left text-white transition active:scale-[0.98]"
            >
              <span className="text-xs text-white/75">{t("session.mcPicker.label")}</span>
              <span className="min-w-0 truncate text-sm font-bold">{p.mcLabel} ›</span>
            </button>
          )}
          <button
            type="button"
            onClick={p.onLock}
            disabled={p.locking}
            className={`${p.lockReady && !p.locking ? PILL_LIGHT : PILL_DARK} disabled:cursor-wait disabled:opacity-70`}
          >
            {p.locking ? t("session.calculating") : t("session.lockCalculate")}
          </button>
        </>
      )}
    </div>
  );
}
