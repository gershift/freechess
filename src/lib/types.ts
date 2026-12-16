export type Color = "w" | "b";
export type GameMode = "engine" | "local";
export type GameResult = "1-0" | "0-1" | "1/2-1/2" | "*";
export type ThemeName = "dark" | "light" | "contrast";
export type BoardTheme =
  | "green"
  | "brown"
  | "wood"
  | "marble"
  | "blue"
  | "ice"
  | "purple"
  | "slate"
  | "coral";
/** Estilos de piezas: el clásico (cburnett, GPL) más variantes de tono. */
export type PieceSet = "classic" | "ivory" | "carbon" | "neon";
export type PuzzleMode = "normal" | "streak" | "storm" | "woodpecker" | "review" | "daily";
export type ExternalProvider = "lichess" | "chesscom";
/** Categoría de ritmo de la partida, como en chess.com/Lichess. */
export type GameCategory = "bullet" | "blitz" | "rapid" | "classical" | "daily";

export interface ExternalAccount {
  provider: ExternalProvider;
  username: string;
  linkedAt: number;
}
export type MoveClassification =
  | "book"
  | "best"
  | "excellent"
  | "good"
  | "inaccuracy"
  | "mistake"
  | "blunder";

export interface ReviewThresholds {
  excellent: number;
  good: number;
  inaccuracy: number;
  mistake: number;
}

export interface Settings {
  theme: ThemeName;
  boardTheme: BoardTheme;
  pieceSet: PieceSet;
  sound: boolean;
  volume: number;
  showCoordinates: boolean;
  animations: boolean;
  autoQueen: boolean;
  engineLevel: number;
  multiPv: number;
  analysisDepth: number;
  reviewDepth: number;
  thresholds: ReviewThresholds;
  dailyGoalMinutes: number;
  streakProtection: boolean;
  onboarded: boolean;
  /** Cuenta activa (la primera de la lista por defecto). */
  external: ExternalAccount | null;
  /** Todas las cuentas enlazadas: el historial permite cambiar entre ellas. */
  accounts: ExternalAccount[];
  profileName: string;
  avatar: string | null;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: "dark",
  boardTheme: "green",
  pieceSet: "classic",
  sound: true,
  volume: 0.5,
  showCoordinates: false,
  animations: true,
  autoQueen: false,
  engineLevel: 5,
  multiPv: 3,
  analysisDepth: 14,
  reviewDepth: 10,
  // Criterio de evaluación al estilo chess.com: la pérdida de evaluación se
  // mide en centipeones y los cortes clásicos son ~0.1 / 0.5 / 1 / 2 peones
  // para Excelente / Buena / Inexactitud / Error; más de 2 peones es Grave.
  thresholds: { excellent: 10, good: 50, inaccuracy: 100, mistake: 200 },
  dailyGoalMinutes: 10,
  streakProtection: true,
  onboarded: false,
  external: null,
  accounts: [],
  profileName: "Jugador",
  avatar: null,
};

export interface GameRecord {
  id: string;
  mode: GameMode;
  pgn: string;
  result: GameResult;
  playerColor?: Color;
  engineLevel?: number;
  timeControl?: string;
  initialFen?: string;
  createdAt: number;
  updatedAt: number;
  movesCount: number;
  title?: string;
  /** Origen de la partida: cuenta externa enlazada (importada con su PGN). */
  source?: ExternalProvider;
  /** Usuario de la cuenta dueña de la partida (para filtrar por cuenta). */
  account?: string;
  opponent?: string;
  opponentElo?: string;
  /** URL de la partida en la plataforma de origen, si la trae el PGN. */
  sourceUrl?: string;
  /** Categoría de ritmo deducida del control de tiempo (bala/blitz/rápido…). */
  category?: GameCategory;
  /** Nombre de la apertura (cabecera Opening) y su código ECO. */
  opening?: string;
  eco?: string;
  /** Elo del jugador en esa partida (su WhiteElo/BlackElo). */
  myElo?: number;
  /** Precisión del jugador tras revisar la partida con el motor (0–100). */
  accuracy?: number;
}

export interface PuzzleAttempt {
  id?: number;
  puzzleId: string;
  result: "correct" | "wrong";
  hintsUsed: number;
  durationMs: number;
  at: number;
  mode: PuzzleMode;
}

export interface SrsItem {
  key: string;
  kind: "opening" | "puzzle";
  refId: string;
  ease: number;
  intervalDays: number;
  repetitions: number;
  lapses: number;
  dueAt: number;
  lastResult?: "correct" | "wrong";
  lastAt?: number;
}

export interface SavedPosition {
  id: string;
  name: string;
  fen: string;
  note?: string;
  createdAt: number;
  updatedAt: number;
}

export interface SavedMistake {
  id: string;
  gamePgn?: string;
  fenBefore: string;
  playedUci: string;
  bestUci: string;
  sanPlayed: string;
  sanBest: string;
  evalBefore: number | null;
  evalAfter: number | null;
  reason?: string;
  createdAt: number;
}

export type ActivityType = "puzzle" | "game" | "review" | "lesson" | "opening" | "study";

export interface ActivityEvent {
  id?: number;
  type: ActivityType;
  refId?: string;
  label?: string;
  durationSec: number;
  at: number;
  meta?: Record<string, unknown>;
}

export interface EvalScore {
  cp?: number;
  mate?: number;
  bound?: "lower" | "upper";
}

export interface EngineLine {
  multipv: number;
  depth: number;
  seldepth?: number;
  score?: EvalScore;
  pvUci: string[];
  nodes?: number;
  nps?: number;
  time?: number;
}

export interface ReviewPly {
  id: string;
  ply: number;
  san: string;
  uci: string;
  color: Color;
  fenBefore: string;
  fenAfter: string;
  evalBefore: number | null;
  evalAfter: number | null;
  mateBefore: number | null;
  mateAfter: number | null;
  bestUci: string | null;
  bestSan: string | null;
  classification: MoveClassification;
  lossCp: number | null;
}

export interface ReviewResult {
  plies: ReviewPly[];
  accuracy: { white: number; black: number; overall: number };
  phaseAccuracy: {
    opening: { white: number; black: number };
    middlegame: { white: number; black: number };
    endgame: { white: number; black: number };
  };
  cpl: { white: number; black: number };
  critical: ReviewPly[];
  depth: number;
  completedAt: number;
}
