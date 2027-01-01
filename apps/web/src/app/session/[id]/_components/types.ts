import type {
  LocalizedText,
  Player,
  Session,
  SessionHighlights,
  SessionPlayer,
} from "@/types/database";

export interface PlayerRow extends SessionPlayer {
  player: Pick<Player, "id" | "name" | "elo" | "avatarUrl" | "email" | "jackpot">;
}

export interface SessionDetail {
  session: Session;
  players: PlayerRow[];
  highlights: SessionHighlights | null;
}

export interface Persona {
  id: string;
  displayName: LocalizedText;
  sample: string;
}
