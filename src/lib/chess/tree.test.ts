import { describe, expect, it } from "vitest";
import { Chess } from "chess.js";
import { AnalysisTree, buildBookPositions, buildTreeFromPgn } from "@/lib/chess/tree";

function play(tree: AnalysisTree, san: string) {
  const chess = new Chess(tree.current.fen);
  const move = chess.move(san);
  if (!move) throw new Error(`Jugada ilegal: ${san}`);
  tree.play(move);
}

describe("árbol de análisis", () => {
  it("mantiene la línea principal y permite volver tras una variante", () => {
    const tree = new AnalysisTree();
    play(tree, "e4");
    play(tree, "e5");
    play(tree, "Nf3");
    expect(tree.mainline().length).toBe(4);

    tree.back();
    play(tree, "Nc3");
    expect(tree.current.san).toBe("Nc3");
    expect(tree.mainline().some((node) => node.san === "Nc3")).toBe(false);

    tree.goToMainlinePly(3);
    expect(tree.current.san).toBe("Nf3");
  });

  it("construye un árbol desde PGN", () => {
    const pgn = `[Event "Test"]
[Result "*"]

1. e4 e5 2. Nf3 Nc6 *`;
    const { tree, error } = buildTreeFromPgn(pgn);
    expect(error).toBeUndefined();
    expect(tree.mainline().length).toBe(5);
    expect(tree.mainline()[4].san).toBe("Nc6");
  });

  it("genera posiciones de libro desde el repertorio", () => {
    const book = buildBookPositions();
    expect(book.has("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1")).toBe(true);
    expect(book.size).toBeGreaterThan(20);
  });
});
