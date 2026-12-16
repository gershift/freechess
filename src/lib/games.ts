import { Chess, type Color, type Move } from "chess.js";
import type { GameMode, GameRecord } from "@/lib/types";
import { uid } from "@/lib/utils";

export interface GameRecordInput {
  mode: GameMode;
  pgn: string;
  result: string;
  playerColor?: Color;
  engineLevel?: number;
  timeControl?: string;
  initialFen?: string;
  movesCount: number;
}

export function createGameRecord(input: GameRecordInput): GameRecord {
  const now = Date.now();
  const title =
    input.mode === "engine"
      ? `Contra el motor · Nivel ${input.engineLevel ?? "—"}`
      : "Partida local";
  return {
    id: uid("game"),
    mode: input.mode,
    pgn: input.pgn,
    result: input.result as GameRecord["result"],
    playerColor: input.playerColor,
    engineLevel: input.engineLevel,
    timeControl: input.timeControl,
    initialFen: input.initialFen,
    createdAt: now,
    updatedAt: now,
    movesCount: input.movesCount,
    title,
  };
}

export function pgnFromChess(chess: Chess, result: string, playerColor?: Color): string {
  chess.header(
    "Event",
    "FreeChess",
    "Site",
    "Local",
    "Date",
    new Date().toISOString().slice(0, 10).replace(/-/g, "."),
    "White",
    playerColor === "w" ? "Jugador" : playerColor === "b" ? "Motor" : "Blancas",
    "Black",
    playerColor === "b" ? "Jugador" : playerColor === "w" ? "Motor" : "Negras",
    "Result",
    result,
  );
  return chess.pgn();
}

export function parseSavedGame(pgn: string): { moves: Move[]; fen?: string } {
  const chess = new Chess();
  chess.loadPgn(pgn);
  const fenHeader = /^\[FEN\s+"(.*)"\]/m.exec(pgn)?.[1];
  return { moves: chess.history({ verbose: true }), fen: fenHeader };
}
