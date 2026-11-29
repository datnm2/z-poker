import type { CSSProperties, ReactNode } from "react";
import "./card-fx.css";

// Fixed layouts (no randomness) so server and client render the same markup.
const TOP_FLAMES = [6, 21, 36, 50, 65, 80, 94];
const SIDE_FLAMES = [32, 70];
const EMBERS = [18, 52, 80];

// Where each coin leaves the border (%) and how far it flies (px).
const COINS = [
  { x: 8, y: 0, dx: -8, dy: -14 },
  { x: 46, y: 0, dx: 3, dy: -16 },
  { x: 86, y: 0, dx: 9, dy: -12 },
  { x: 100, y: 62, dx: 12, dy: 4 },
  { x: 70, y: 100, dx: 5, dy: 11 },
  { x: 26, y: 100, dx: -5, dy: 11 },
  { x: 0, y: 40, dx: -12, dy: -3 },
];

const delay = (seconds: number): CSSProperties => ({ animationDelay: `${seconds}s` });

function FireBorder() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0">
      {TOP_FLAMES.map((left, i) => (
        <span key={left} className="absolute -top-1" style={{ left: `${left}%` }}>
          <span className={`fx-flame ${i % 3 === 1 ? "fx-flame--tall" : ""}`} style={delay(-i * 0.17)} />
        </span>
      ))}
      {SIDE_FLAMES.map((top, i) => (
        <span key={`l${top}`} className="absolute -left-0.5 -rotate-90" style={{ top: `${top}%` }}>
          <span className="fx-flame fx-flame--side" style={delay(-i * 0.23)} />
        </span>
      ))}
      {SIDE_FLAMES.map((top, i) => (
        <span key={`r${top}`} className="absolute -right-0.5 rotate-90" style={{ top: `${top}%` }}>
          <span className="fx-flame fx-flame--side" style={delay(-i * 0.31)} />
        </span>
      ))}
      {EMBERS.map((left, i) => (
        <span key={left} className="fx-ember" style={{ left: `${left}%`, ...delay(i * 0.35) }} />
      ))}
      <span className="fx-ring fx-ring--fire" />
    </span>
  );
}

function CoinBurst() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 z-10">
      {COINS.map((c, i) => (
        <span
          key={`${c.x}-${c.y}`}
          className="fx-coin"
          style={{ left: `${c.x}%`, top: `${c.y}%`, "--dx": `${c.dx}px`, "--dy": `${c.dy}px`, ...delay(i * 0.37) } as CSSProperties}
        />
      ))}
      <span className="fx-pot absolute -right-2 -top-3">💰</span>
    </span>
  );
}

interface Props {
  /** Label on the burning border, or null when there is no win streak. */
  fire: string | null;
  /** Label on the coin border, or null when no jackpot was paid. */
  jackpot: string | null;
  children: ReactNode;
}

/** Wraps a result card with border effects for hot streaks and jackpot payouts. */
export function CardFx({ fire, jackpot, children }: Props) {
  if (!fire && !jackpot) return <>{children}</>;

  return (
    <div className="relative isolate">
      {/* Behind the card, so only what sticks out past the edge shows. */}
      <span className="absolute inset-0 -z-10">
        {jackpot ? (
          <span aria-hidden className="fx-ring fx-ring--gold" />
        ) : (
          <FireBorder />
        )}
      </span>
      {children}
      {jackpot && <CoinBurst />}
      <span className="absolute -top-3 left-4 z-20 flex gap-1.5">
        {jackpot && (
          <span className="fx-tag fx-tag--gold">
            <span aria-hidden>💥 </span>
            {jackpot}
          </span>
        )}
        {fire && (
          <span className="fx-tag fx-tag--fire">
            <span aria-hidden>🔥 </span>
            {fire}
          </span>
        )}
      </span>
    </div>
  );
}
