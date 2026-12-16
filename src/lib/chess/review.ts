import type { Color, MoveClassification, ReviewPly, ReviewResult, ReviewThresholds } from "@/lib/types";
import { moveAccuracy, phaseOfPly, winPercent } from "@/lib/utils";
import { uciToSan } from "@/lib/chess/notation";
import type { AnalysisTree } from "@/lib/chess/tree";

export function classificationFor(
  lossCp: number | null,
  isBest: boolean,
  isBook: boolean,
  thresholds: ReviewThresholds,
): MoveClassification {
  if (isBook) return "book";
  if (lossCp === null) return "good";
  if (isBest) return "best";
  if (lossCp <= thresholds.excellent) return "excellent";
  if (lossCp <= thresholds.good) return "good";
  if (lossCp <= thresholds.inaccuracy) return "inaccuracy";
  if (lossCp <= thresholds.mistake) return "mistake";
  return "blunder";
}

export function lossForColor(evalBefore: number | null, evalAfter: number | null, color: Color): number | null {
  if (evalBefore === null || evalAfter === null) return null;
  const loss = color === "w" ? evalBefore - evalAfter : evalAfter - evalBefore;
  return Math.max(0, Math.round(loss));
}

export interface ReviewContext {
  evals: Map<string, number | null>;
  bests: Map<string, string | null>;
  book: Set<string>;
  thresholds: ReviewThresholds;
}

export function buildReview(tree: AnalysisTree, context: ReviewContext): ReviewResult {
  const line = tree.mainline();
  const plies: ReviewPly[] = [];

  for (let index = 1; index < line.length; index++) {
    const node = line[index];
    const parent = line[index - 1];
    if (!node.move) continue;
    const color = node.move.color as Color;
    const evalBefore = context.evals.get(parent.id) ?? null;
    const evalAfter = context.evals.get(node.id) ?? null;
    const bestUci = context.bests.get(parent.id) ?? null;
    const bestSan = bestUci ? uciToSan(parent.fen, bestUci) : null;
    const isBest = Boolean(bestUci && node.uci === bestUci);
    const isBook = context.book.has(node.fen) || context.book.has(parent.fen);
    const lossCp = lossForColor(evalBefore, evalAfter, color);
    const classification = classificationFor(lossCp, isBest, isBook, context.thresholds);
    plies.push({
      id: node.id,
      ply: node.ply,
      san: node.san ?? "",
      uci: node.uci ?? "",
      color,
      fenBefore: parent.fen,
      fenAfter: node.fen,
      evalBefore,
      evalAfter,
      mateBefore: evalBefore !== null && Math.abs(evalBefore) >= 9000 ? evalBefore : null,
      mateAfter: evalAfter !== null && Math.abs(evalAfter) >= 9000 ? evalAfter : null,
      bestUci,
      bestSan,
      classification,
      lossCp,
    });
  }

  const accuracyFor = (color: Color) => {
    const moves = plies.filter((ply) => ply.color === color && ply.evalBefore !== null && ply.evalAfter !== null);
    if (moves.length === 0) return 0;
    const total = moves.reduce((sum, ply) => {
      const before = color === "w" ? (ply.evalBefore ?? 0) : -(ply.evalBefore ?? 0);
      const after = color === "w" ? (ply.evalAfter ?? 0) : -(ply.evalAfter ?? 0);
      return sum + moveAccuracy(before, after);
    }, 0);
    return Math.round(total / moves.length);
  };

  const cplFor = (color: Color) => {
    const losses = plies.filter((ply) => ply.color === color && ply.classification !== "book" && ply.lossCp !== null);
    if (losses.length === 0) return 0;
    return Math.round(losses.reduce((sum, ply) => sum + (ply.lossCp ?? 0), 0) / losses.length);
  };

  const phaseAccuracy = (color: Color, phase: "opening" | "middlegame" | "endgame") => {
    const moves = plies.filter((ply) => ply.color === color && phaseOfPly(ply.ply) === phase);
    if (moves.length === 0) return 0;
    return Math.round(
      moves.reduce((sum, ply) => {
        const before = color === "w" ? (ply.evalBefore ?? 0) : -(ply.evalBefore ?? 0);
        const after = color === "w" ? (ply.evalAfter ?? 0) : -(ply.evalAfter ?? 0);
        return sum + moveAccuracy(before, after);
      }, 0) / moves.length,
    );
  };

  const whiteAccuracy = accuracyFor("w");
  const blackAccuracy = accuracyFor("b");
  const critical = plies
    .filter((ply) => ply.classification === "mistake" || ply.classification === "blunder")
    .sort((a, b) => (b.lossCp ?? 0) - (a.lossCp ?? 0));

  return {
    plies,
    accuracy: {
      white: whiteAccuracy,
      black: blackAccuracy,
      overall: Math.round((whiteAccuracy + blackAccuracy) / 2),
    },
    phaseAccuracy: {
      opening: { white: phaseAccuracy("w", "opening"), black: phaseAccuracy("b", "opening") },
      middlegame: { white: phaseAccuracy("w", "middlegame"), black: phaseAccuracy("b", "middlegame") },
      endgame: { white: phaseAccuracy("w", "endgame"), black: phaseAccuracy("b", "endgame") },
    },
    cpl: { white: cplFor("w"), black: cplFor("b") },
    critical,
    depth: 0,
    completedAt: Date.now(),
  };
}

export function accuracyFromWinPercentLoss(loss: number): number {
  return Math.round(103.1668 * Math.exp(-0.04354 * loss) - 3.1669);
}

export function winPercentLabel(whiteCp: number | null): string {
  if (whiteCp === null) return "—";
  return `${Math.round(winPercent(whiteCp))}%`;
}
