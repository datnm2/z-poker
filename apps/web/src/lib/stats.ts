/** History rows requested when computing a player's record. */
export const HISTORY_LIMIT = 90;

export interface ChipResult {
  chipsEnd: number | null;
  session: { buyIn: number; isLocked: boolean };
}

/** Wins are locked sessions finished with more chips than the buy-in. */
export function winRecord(history: ChipResult[]): { wins: number; total: number } {
  const finished = history.filter((s) => s.session.isLocked && s.chipsEnd != null);
  return {
    wins: finished.filter((s) => s.chipsEnd! > s.session.buyIn).length,
    total: finished.length,
  };
}

export function winPercent(wins: number, total: number): number {
  return total > 0 ? Math.round((wins / total) * 100) : 0;
}
