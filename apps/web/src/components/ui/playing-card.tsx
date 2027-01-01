import "@/components/playing-cards.css";

const RED = "#dc2626";
const BLACK = "#122715";

const SUITS = [
  { symbol: "♣", color: BLACK },
  { symbol: "♥", color: RED },
  { symbol: "♠", color: BLACK },
  { symbol: "♦", color: RED },
];

const MEDALS = [
  { letter: "A", symbol: "♥", color: RED, border: "#d4a017" },
  { letter: "K", symbol: "♠", color: BLACK, border: "#8492a6" },
  { letter: "Q", symbol: "♦", color: RED, border: "#c9621f" },
];

/** A rank below the podium, as a small playing card. */
export function NumberCard({ rank }: { rank: number }) {
  const suit = SUITS[rank % SUITS.length];
  return (
    <span className="lbc-mini" style={{ color: suit.color }} role="img" aria-label={`#${rank}`}>
      {rank}
      <span>{suit.symbol}</span>
    </span>
  );
}

/** First, second or third place as the ace, king or queen. */
export function MedalCard({ place, fontSize = 10, className = "" }: { place: number; fontSize?: number; className?: string }) {
  const medal = MEDALS[place - 1];
  if (!medal) return null;
  return (
    <span
      className={`medal-card ${className}`}
      style={{ color: medal.color, borderColor: medal.border, fontSize }}
      aria-hidden
    >
      <span>
        {medal.letter}
        <br />
        {medal.symbol}
      </span>
    </span>
  );
}
