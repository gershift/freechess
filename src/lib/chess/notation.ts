import { Chess, type Move, type Square } from "chess.js";

/** Utilidades de notación y coordenadas. */

export const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;

export function squareName(file: number, rank: number): Square {
  return `${FILES[file]}${rank + 1}` as Square;
}

export function squareCoords(square: string): { file: number; rank: number } {
  const file = FILES.indexOf(square[0] as (typeof FILES)[number]);
  const rank = Number(square[1]) - 1;
  return { file, rank };
}

export function isLightSquare(square: string): boolean {
  const { file, rank } = squareCoords(square);
  return (file + rank) % 2 === 0;
}

export function pieceCode(piece: { type: string; color: string }): string {
  return `${piece.color}${piece.type.toUpperCase()}`;
}

export function moveToString(move: Move): string {
  return `${move.from}${move.to}${move.promotion ?? ""}`;
}

export function sanToUci(fen: string, san: string): string | null {
  const chess = new Chess(fen);
  for (const move of chess.moves({ verbose: true })) {
    if (move.san === san) return move.lan;
  }
  return null;
}

export function uciToSan(fen: string, uci: string): string | null {
  const chess = new Chess(fen);
  const from = uci.slice(0, 2) as Square;
  const to = uci.slice(2, 4) as Square;
  const promotion = uci.length > 4 ? uci.slice(4) : undefined;
  const move = chess.move({ from, to, promotion });
  return move ? move.san : null;
}

export function splitPgnGames(text: string): string[] {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const games: string[] = [];
  let current: string[] = [];
  let inMoves = false;

  const flush = () => {
    const joined = current.join("\n").trim();
    if (joined) games.push(joined);
    current = [];
    inMoves = false;
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (/^\[\w+\s+"/.test(trimmed)) {
      if (inMoves) flush();
      current.push(line);
    } else if (trimmed.length > 0) {
      inMoves = true;
      current.push(line);
    } else if (current.length > 0) {
      current.push("");
    }
  }
  flush();
  return games.filter((g) => g.replace(/\[[^\]]*\]/g, "").trim().length > 0);
}

export function resultLabel(result: string): string {
  switch (result) {
    case "1-0":
      return "Ganaron blancas";
    case "0-1":
      return "Ganaron negras";
    case "1/2-1/2":
      return "Tablas";
    default:
      return "Sin resultado";
  }
}

export function timeControlLabel(tc?: string): string {
  if (!tc) return "Sin reloj";
  const [base, inc] = tc.split("+");
  const minutes = Number(base);
  if (Number.isNaN(minutes)) return tc;
  return inc ? `${minutes} min + ${inc} s` : `${minutes} min`;
}

export function resultForGame(chess: Chess): string {
  if (chess.isCheckmate()) return chess.turn() === "w" ? "0-1" : "1-0";
  if (chess.isStalemate() || chess.isInsufficientMaterial() || chess.isThreefoldRepetition()) {
    return "1/2-1/2";
  }
  if (chess.isGameOver()) return "1/2-1/2";
  return "*";
}

export function statusLabel(chess: Chess): string | null {
  if (chess.isCheckmate()) return chess.turn() === "w" ? "Jaque mate: ganan negras" : "Jaque mate: ganan blancas";
  if (chess.isStalemate()) return "Ahogado: tablas";
  if (chess.isInsufficientMaterial()) return "Material insuficiente: tablas";
  if (chess.isThreefoldRepetition()) return "Triple repetición: tablas";
  if (chess.isDraw()) return "Tablas por regla de 50 movimientos";
  return null;
}

export function pgnHeaders(pgn: string): Record<string, string> {
  const headers: Record<string, string> = {};
  const regex = /^\[(\w+)\s+"(.*)"\]\s*$/gm;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(pgn))) headers[match[1]] = match[2];
  return headers;
}
