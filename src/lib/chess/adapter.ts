import { Chess, validateFen as validateFenLib, type Move, type Square } from "chess.js";

/**
 * Envoltorio fino sobre chess.js. No reimplementa reglas: delega en la
 * biblioteca y añade utilidades de interfaz (destinos legales, FEN seguro).
 */
export function createChess(fen?: string): Chess {
  if (!fen) return new Chess();
  if (fen.trim() === "startpos") return new Chess();
  return new Chess(fen);
}

export function legalDestinations(chess: Chess, square: Square): Square[] {
  return chess
    .moves({ square, verbose: true })
    .map((move) => move.to)
    .filter((value, index, all) => all.indexOf(value) === index);
}

export function legalUciMoves(chess: Chess): string[] {
  return chess.moves({ verbose: true }).map((m) => m.lan);
}

export function applyMove(
  chess: Chess,
  from: Square,
  to: Square,
  promotion?: string,
): Move | null {
  try {
    return chess.move({ from, to, promotion }) ?? null;
  } catch {
    return null;
  }
}

export function moveToUci(move: { from: Square; to: Square; promotion?: string }): string {
  return `${move.from}${move.to}${move.promotion ?? ""}`;
}

export function parsePgn(pgn: string): { chess: Chess; error?: string } {
  const chess = new Chess();
  try {
    chess.loadPgn(pgn, { strict: false });
    return { chess };
  } catch (error) {
    return { chess, error: error instanceof Error ? error.message : "PGN inválido" };
  }
}


export function validateFen(fen: string): { ok: boolean; error?: string } {
  if (!fen.trim()) return { ok: false, error: "Introduce un FEN." };
  const result = validateFenLib(fen);
  if (!result.ok) return { ok: false, error: result.error ?? "FEN inválido." };
  try {
    new Chess(fen);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "FEN inválido." };
  }
}

export function positionFromMoves(moves: Move[]): { fen: string; chess: Chess } {
  const chess = new Chess();
  const clone = new Chess();
  for (const move of moves) {
    clone.move({ from: move.from, to: move.to, promotion: move.promotion });
  }
  return { fen: clone.fen(), chess };
}

export function pieceAt(chess: Chess, square: Square) {
  return chess.get(square);
}

/** Piezas que quedan tras una secuencia, para explicaciones materiales. */
export function materialBalance(fen: string): number {
  const chess = new Chess(fen);
  const values: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  let balance = 0;
  for (const row of chess.board()) {
    for (const piece of row) {
      if (!piece) continue;
      const value = values[piece.type] ?? 0;
      balance += piece.color === "w" ? value : -value;
    }
  }
  return balance;
}
