import { Chess, type Square } from "chess.js";
import type { ReviewPly } from "@/lib/types";
import { scoreLabel } from "@/lib/utils";

const VALUES: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** Heurística deliberadamente conservadora: marca piezas que quedan atacadas. */
export function movedPieceIsExposed(fenAfter: string, toSquare: string): boolean {
  try {
    const chess = new Chess(fenAfter);
    const target = chess.get(toSquare as Square);
    if (!target) return false;
    const attackers = chess.moves({ verbose: true }).filter((move) => move.to === toSquare);
    if (attackers.length === 0) return false;
    return attackers.some((move) => {
      const captured = move.captured ? VALUES[move.captured] ?? 0 : 0;
      const attackerValue = VALUES[move.piece] ?? 0;
      return captured >= 3 && attackerValue <= captured;
    });
  } catch {
    return false;
  }
}

export function explainMistake(ply: ReviewPly): string {
  const before = scoreLabel(ply.evalBefore);
  const after = scoreLabel(ply.evalAfter);
  const parts = [
    `La evaluación pasó de ${before} a ${after} tras ${ply.san}.`,
  ];
  if (ply.bestSan) parts.push(`El motor prefería ${ply.bestSan}.`);
  if (ply.lossCp !== null && ply.lossCp >= 120) {
    parts.push("La pérdida es suficientemente grande como para cambiar el rumbo de la partida.");
  }
  if (movedPieceIsExposed(ply.fenAfter, ply.uci.slice(2, 4))) {
    parts.push("Posible motivo: la pieza movida queda expuesta a una captura ventajosa.");
  }
  if (ply.mateAfter !== null) {
    parts.push("La jugada permite una secuencia de mate forzado.");
  }
  return parts.join(" ");
}
