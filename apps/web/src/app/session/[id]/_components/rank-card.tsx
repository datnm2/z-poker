"use client";

import type { ReactNode } from "react";
import { useI18n } from "@/providers/i18n-provider";
import { Avatar } from "@/components/ui/avatar";
import { getDivisionInfo, getEloTier } from "@/lib/ranks";
import { CardFx } from "./card-fx";

// Top three: pale metal fills with dark text, the same in both themes since
// they sit on the felt.
// Everyone else gets the darker green card with light text.
const PODIUM = [
  { medal: "🥇", metal: "elo-metal elo-metal--gold", card: "bg-gradient-to-r from-[#f5eccd] to-[#e7d7a5] text-amber-950 shadow-md shadow-black/20" },
  { medal: "🥈", metal: "elo-metal elo-metal--silver", card: "bg-gradient-to-r from-[#ebefed] to-[#d4dbd7] text-slate-900 shadow-md shadow-black/20" },
  { medal: "🥉", metal: "elo-metal elo-metal--bronze", card: "bg-gradient-to-r from-[#f0decf] to-[#dec1aa] text-orange-950 shadow-md shadow-black/20" },
];

/** Colours that stay legible on the card for a given 1-based place. */
export function rankTone(place: number) {
  const podium = PODIUM[place - 1];
  return {
    podium: !!podium,
    /** Gradient text class in the metal of the place, empty below the podium. */
    metal: podium?.metal ?? "",
    muted: podium ? "font-bold opacity-80" : "text-white/80",
    up: podium ? "text-green-800" : "text-[#c4ffc0]",
    down: podium ? "text-red-700" : "text-[#ffc9c9]",
  };
}

/** "Thần Bài - Vua Trò Chơi" → "Thần Bài", so the pill fits on one line. */
const shortTitle = (title: string) => title.split(/ - |! /)[0];

interface RankPillProps {
  elo: number;
  place: number;
  /** Set when the title changed: true for up, false for down. */
  change?: boolean | null;
}

/** Rank title with division stars, in a dark pill so its colour reads on metal. */
export function RankPill({ elo, place, change = null }: RankPillProps) {
  const { t } = useI18n();
  const tier = getEloTier(elo);
  const { stars } = getDivisionInfo(elo);
  const title = String(t(tier.key));
  return (
    <span
      title={title}
      className={`flex h-5 min-w-0 items-center gap-1 rounded-full pr-2 text-[10px] font-bold ${
        change == null ? "pl-2" : "pl-1.5"
      } ${rankTone(place).podium ? "bg-black/75" : "bg-black/50"} ${tier.colorClass}`}
    >
      {change != null && <RankChange up={change} />}
      <span className="truncate">
        {tier.icon} {shortTitle(title)}
        {stars > 0 && ` ${"★".repeat(stars)}`}
      </span>
    </span>
  );
}

/** Moved up or down a rank title: stacked chevrons, as on a rank badge. */
function RankChange({ up }: { up: boolean }) {
  const { t } = useI18n();
  const label = String(t(up ? "session.rankedUp" : "session.rankedDown"));
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={`flex flex-shrink-0 ${up ? "text-green-400" : "text-red-400"}`}
    >
      <svg
        className={`h-3 w-2.5 ${up ? "" : "rotate-180"}`}
        viewBox="3 2 18 21"
        preserveAspectRatio="none"
        fill="none"
        stroke="currentColor"
        strokeWidth={3.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M5 12l7-7 7 7M5 20l7-7 7 7" />
      </svg>
    </span>
  );
}

interface Props {
  /** 1-based position: decides the surface, avatar size and medal. */
  place: number;
  name: string;
  avatarUrl: string | null;
  /** Line under the name. */
  subtitle: ReactNode;
  /** Big figure on the right, with an optional line under it. */
  value: ReactNode;
  valueNote?: ReactNode;
  /** Both ends of the bottom row. */
  footerStart: ReactNode;
  footerEnd?: ReactNode;
  /** Border effect labels, see CardFx. */
  fire?: string | null;
  jackpot?: string | null;
  onClick: () => void;
}

/** One player's card in the standings of a finished session. */
export function RankCard(p: Props) {
  const podium = PODIUM[p.place - 1];
  const first = p.place === 1;
  const tone = rankTone(p.place);
  const valueSize = first ? "text-2xl font-black" : podium ? "text-lg font-bold" : "text-base font-bold";
  // The winner's figure drifts in a purple gradient.
  const valueColor = first ? "elo-metal elo-metal--purple" : podium ? "" : "text-[#ffe9a0]";

  return (
    <CardFx fire={p.fire ?? null} jackpot={p.jackpot ?? null}>
      <button
        type="button"
        onClick={p.onClick}
        className={`block w-full rounded-2xl px-4 text-left transition active:scale-[0.98] ${
          podium ? podium.card : "bg-result-card text-white"
        } ${first ? "py-4" : "py-3"}`}
      >
        <span className="flex items-center gap-3">
          <span className="relative flex-shrink-0">
            <Avatar
              name={p.name || "?"}
              src={p.avatarUrl}
              size={first ? 52 : podium ? 44 : 40}
              className={podium ? "ring-2 ring-white" : ""}
            />
            {podium && (
              <span
                aria-hidden
                className={`absolute -bottom-2 -right-2.5 leading-none drop-shadow ${first ? "text-3xl" : "text-2xl"}`}
              >
                {podium.medal}
              </span>
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className={`block truncate ${first ? "text-base font-black" : podium ? "text-sm font-bold" : "text-sm font-semibold"}`}>
              {p.name}
            </span>
            <span className={`mt-0.5 block text-xs leading-4 ${tone.muted}`}>{p.subtitle}</span>
          </span>
          <span className="flex flex-shrink-0 flex-col items-end">
            <span className={`leading-tight tabular-nums ${valueSize} ${valueColor}`}>{p.value}</span>
            {p.valueNote}
          </span>
        </span>

        <span
          className={`mt-3 flex items-center justify-between gap-2 border-t pt-2 ${
            podium ? "border-black/15" : "border-white/20"
          }`}
        >
          <span className="flex min-w-0 items-center gap-1.5">{p.footerStart}</span>
          {p.footerEnd}
        </span>
      </button>
    </CardFx>
  );
}
