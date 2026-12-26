// Pure season-recap aggregation, decoupled from the DB so it can be unit-tested.

import type { SeasonRecapProse } from "./season-recap.entity";

export const MIN_GAMES_FOR_WINRATE = 10;
export const TOP_N = 5;
export const MIN_GAMES_FOR_AVG = 5;

interface PlayerRef {
  playerId: string;
  playerName: string;
  avatarUrl: string | null;
}

export interface RecapRow {
  playerId: string;
  playerName: string;
  avatarUrl: string | null;
  sessionId: string;
  chipsEnd: number;
  buyIn: number;
  eloBefore: number | null;
  eloAfter: number | null;
  jackpotPaid?: number | null;
  lockedAt: Date;
  playedDate: string | Date;
}

export interface SeasonRecapDto {
  seasonKey: string;
  totalGames: number;
  hardest: (PlayerRef & { games: number })[];
  topWinrate: (PlayerRef & { wins: number; games: number; pct: number })[];
  totalPlayers: number;
  // Sum of positive chip deltas = chips that changed hands over the season.
  totalChipsMoved: number;
  topEarners: (PlayerRef & { net: number; games: number })[];
  // Net chips per game / buy-in, min MIN_GAMES_FOR_AVG games.
  topAvgBuyins: (PlayerRef & { avgBuyins: number; games: number })[];
  eloClimbers: (PlayerRef & { gain: number; games: number })[];
  bustKings: (PlayerRef & { busts: number; games: number })[];
  jackpots: (PlayerRef & { total: number; count: number })[];
  records: {
    biggestWin: (PlayerRef & { net: number; sessionId: string }) | null;
    chipRatio: (PlayerRef & { ratio: number; sessionId: string }) | null;
    biggestTable: { sessionId: string; playerCount: number; playedDate: string } | null;
    biggestEloGain: (PlayerRef & { gain: number; sessionId: string }) | null;
    longestWinStreak: (PlayerRef & { length: number }) | null;
    longestLossStreak: (PlayerRef & { length: number }) | null;
  };
  prose?: SeasonRecapProse | null;
  proseByPersona?: Record<string, SeasonRecapProse> | null;
}

function toDateStr(d: string | Date): string {
  if (d instanceof Date) return d.toISOString().slice(0, 10);
  return String(d).slice(0, 10);
}

// `rows` MUST be ordered chronologically (locked_at ASC) for streak computation.
export function computeRecap(seasonKey: string, rows: RecapRow[]): SeasonRecapDto {
  const refOf = (r: RecapRow): PlayerRef => ({
    playerId: r.playerId,
    playerName: r.playerName,
    avatarUrl: r.avatarUrl,
  });

  const totalGames = new Set(rows.map((r) => r.sessionId)).size;

  const byPlayer = new Map<
    string,
    {
      ref: PlayerRef;
      games: number;
      wins: number;
      net: number;
      netBuyins: number;
      elo: number;
      busts: number;
      jackpotTotal: number;
      jackpotCount: number;
      rows: RecapRow[];
    }
  >();
  let totalChipsMoved = 0;
  for (const r of rows) {
    let agg = byPlayer.get(r.playerId);
    if (!agg) {
      agg = {
        ref: refOf(r),
        games: 0,
        wins: 0,
        net: 0,
        netBuyins: 0,
        elo: 0,
        busts: 0,
        jackpotTotal: 0,
        jackpotCount: 0,
        rows: [],
      };
      byPlayer.set(r.playerId, agg);
    }
    const delta = Number(r.chipsEnd) - Number(r.buyIn);
    agg.games += 1;
    if (delta > 0) {
      agg.wins += 1;
      totalChipsMoved += delta;
    }
    agg.net += delta;
    agg.netBuyins += delta / Number(r.buyIn);
    if (r.eloBefore != null && r.eloAfter != null) {
      agg.elo += Number(r.eloAfter) - Number(r.eloBefore);
    }
    if (Number(r.chipsEnd) === 0) agg.busts += 1;
    const jp = Number(r.jackpotPaid ?? 0);
    if (jp > 0) {
      agg.jackpotTotal += jp;
      agg.jackpotCount += 1;
    }
    agg.rows.push(r);
  }

  const aggs = [...byPlayer.values()];

  const hardest = aggs
    .slice()
    .sort((a, b) => b.games - a.games)
    .slice(0, TOP_N)
    .map((a) => ({ ...a.ref, games: a.games }));

  const topWinrate = aggs
    .filter((a) => a.games >= MIN_GAMES_FOR_WINRATE)
    .map((a) => ({ ...a.ref, wins: a.wins, games: a.games, pct: a.wins / a.games }))
    .sort((a, b) => b.pct - a.pct || b.games - a.games)
    .slice(0, TOP_N);

  const topEarners = aggs
    .filter((a) => a.net > 0)
    .sort((a, b) => b.net - a.net)
    .slice(0, TOP_N)
    .map((a) => ({ ...a.ref, net: a.net, games: a.games }));

  const topAvgBuyins = aggs
    .filter((a) => a.games >= MIN_GAMES_FOR_AVG && a.netBuyins > 0)
    .map((a) => ({ ...a.ref, avgBuyins: a.netBuyins / a.games, games: a.games }))
    .sort((a, b) => b.avgBuyins - a.avgBuyins)
    .slice(0, TOP_N);

  const eloClimbers = aggs
    .filter((a) => a.elo > 0)
    .sort((a, b) => b.elo - a.elo)
    .slice(0, TOP_N)
    .map((a) => ({ ...a.ref, gain: a.elo, games: a.games }));

  const bustKings = aggs
    .filter((a) => a.busts > 0)
    .sort((a, b) => b.busts - a.busts || a.games - b.games)
    .slice(0, TOP_N)
    .map((a) => ({ ...a.ref, busts: a.busts, games: a.games }));

  const jackpots = aggs
    .filter((a) => a.jackpotTotal > 0)
    .sort((a, b) => b.jackpotTotal - a.jackpotTotal)
    .slice(0, TOP_N)
    .map((a) => ({ ...a.ref, total: a.jackpotTotal, count: a.jackpotCount }));

  let biggestWin: SeasonRecapDto["records"]["biggestWin"] = null;
  let chipRatio: SeasonRecapDto["records"]["chipRatio"] = null;
  let biggestEloGain: SeasonRecapDto["records"]["biggestEloGain"] = null;
  for (const r of rows) {
    const net = Number(r.chipsEnd) - Number(r.buyIn);
    if (net > 0 && (!biggestWin || net > biggestWin.net)) {
      biggestWin = { ...refOf(r), net, sessionId: r.sessionId };
    }
    const ratio = Number(r.chipsEnd) / Number(r.buyIn);
    if (!chipRatio || ratio > chipRatio.ratio) {
      chipRatio = { ...refOf(r), ratio, sessionId: r.sessionId };
    }
    if (r.eloBefore != null && r.eloAfter != null) {
      const gain = Number(r.eloAfter) - Number(r.eloBefore);
      if (!biggestEloGain || gain > biggestEloGain.gain) {
        biggestEloGain = { ...refOf(r), gain, sessionId: r.sessionId };
      }
    }
  }

  const tableCount = new Map<string, { count: number; playedDate: string }>();
  for (const r of rows) {
    const entry = tableCount.get(r.sessionId);
    if (entry) entry.count += 1;
    else tableCount.set(r.sessionId, { count: 1, playedDate: toDateStr(r.playedDate) });
  }
  let biggestTable: SeasonRecapDto["records"]["biggestTable"] = null;
  for (const [sessionId, v] of tableCount) {
    if (!biggestTable || v.count > biggestTable.playerCount) {
      biggestTable = { sessionId, playerCount: v.count, playedDate: v.playedDate };
    }
  }

  let longestWinStreak: SeasonRecapDto["records"]["longestWinStreak"] = null;
  let longestLossStreak: SeasonRecapDto["records"]["longestLossStreak"] = null;
  for (const agg of aggs) {
    let win = 0;
    let loss = 0;
    let maxWin = 0;
    let maxLoss = 0;
    for (const r of agg.rows) {
      const diff = Number(r.chipsEnd) - Number(r.buyIn);
      if (diff > 0) {
        win += 1;
        loss = 0;
      } else if (diff < 0) {
        loss += 1;
        win = 0;
      } else {
        win = 0;
        loss = 0;
      }
      if (win > maxWin) maxWin = win;
      if (loss > maxLoss) maxLoss = loss;
    }
    if (maxWin > 0 && (!longestWinStreak || maxWin > longestWinStreak.length)) {
      longestWinStreak = { ...agg.ref, length: maxWin };
    }
    if (maxLoss > 0 && (!longestLossStreak || maxLoss > longestLossStreak.length)) {
      longestLossStreak = { ...agg.ref, length: maxLoss };
    }
  }

  return {
    seasonKey,
    totalGames,
    hardest,
    topWinrate,
    totalPlayers: aggs.length,
    totalChipsMoved,
    topEarners,
    topAvgBuyins,
    eloClimbers,
    bustKings,
    jackpots,
    records: {
      biggestWin,
      chipRatio,
      biggestTable,
      biggestEloGain,
      longestWinStreak,
      longestLossStreak,
    },
  };
}
