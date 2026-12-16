import { Chess, type Square } from "chess.js";

export function uciToSanList(fen: string, pvUci: string[]): string[] {
  const chess = new Chess(fen);
  const out: string[] = [];
  for (const uci of pvUci) {
    if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) break;
    try {
      const move = chess.move({
        from: uci.slice(0, 2) as Square,
        to: uci.slice(2, 4) as Square,
        promotion: uci.slice(4) || undefined,
      });
      if (!move) break;
      out.push(move.san);
    } catch {
      break;
    }
  }
  return out;
}

export function applyUci(fen: string, uci: string): { fen: string; san: string } | null {
  const chess = new Chess(fen);
  try {
    const move = chess.move({
      from: uci.slice(0, 2) as Square,
      to: uci.slice(2, 4) as Square,
      promotion: uci.slice(4) || undefined,
    });
    return move ? { fen: move.after, san: move.san } : null;
  } catch {
    return null;
  }
}

export function moveNumberForPly(ply: number): number {
  return Math.ceil(ply / 2);
}
