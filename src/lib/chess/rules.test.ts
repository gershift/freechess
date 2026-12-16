import { describe, expect, it } from "vitest";
import { Chess } from "chess.js";
import { validateFen } from "@/lib/chess/adapter";

function play(chess: Chess, moves: string[]) {
  for (const san of moves) {
    const move = chess.move(san);
    if (!move) throw new Error(`Jugada ilegal: ${san}`);
  }
}

describe("reglas de ajedrez", () => {
  it("genera 20 jugadas legales en la posición inicial", () => {
    const chess = new Chess();
    expect(chess.moves()).toHaveLength(20);
  });

  it("permite el enroque corto y conserva la posición del rey y la torre", () => {
    const chess = new Chess();
    play(chess, ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "O-O"]);
    expect(chess.get("g1")?.type).toBe("k");
    expect(chess.get("f1")?.type).toBe("r");
    expect(chess.get("e1")).toBeUndefined();
  });

  it("permite el enroque largo", () => {
    const chess = new Chess();
    play(chess, ["d4", "d5", "Nc3", "Nc6", "Bf4", "Bf5", "Qd2", "Qd7", "O-O-O"]);
    expect(chess.get("c1")?.type).toBe("k");
    expect(chess.get("d1")?.type).toBe("r");
  });

  it("ejecuta la captura al paso", () => {
    const chess = new Chess();
    play(chess, ["e4", "a6", "e5", "d5", "exd6"]);
    expect(chess.get("d5")).toBeUndefined();
    expect(chess.get("d6")?.type).toBe("p");
    expect(chess.get("d6")?.color).toBe("w");
  });

  it("corona con dama, torre, alfil o caballo", () => {
    const chess = new Chess("7k/P7/8/8/8/8/8/K7 w - - 0 1");
    const queen = chess.move({ from: "a7", to: "a8", promotion: "q" });
    expect(queen?.promotion).toBe("q");
    expect(chess.get("a8")?.type).toBe("q");
  });

  it("detecta jaque mate", () => {
    const chess = new Chess();
    play(chess, ["e4", "e5", "Bc4", "Nc6", "Qh5", "Nf6", "Qxf7#"]);
    expect(chess.isCheckmate()).toBe(true);
    expect(chess.isGameOver()).toBe(true);
  });

  it("detecta ahogado", () => {
    const chess = new Chess("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1");
    expect(chess.isStalemate()).toBe(true);
    expect(chess.isGameOver()).toBe(true);
  });

  it("detecta material insuficiente", () => {
    const chess = new Chess("7k/8/8/8/8/8/8/K7 w - - 0 1");
    expect(chess.isInsufficientMaterial()).toBe(true);
  });

  it("detecta triple repetición", () => {
    const chess = new Chess();
    play(chess, ["Nf3", "Nf6", "Ng1", "Ng8", "Nf3", "Nf6", "Ng1", "Ng8"]);
    expect(chess.isThreefoldRepetition()).toBe(true);
  });

  it("detecta tablas por la regla de los cincuenta movimientos", () => {
    const chess = new Chess("7k/8/8/8/8/8/8/K6R w - - 100 80");
    expect(chess.isDraw()).toBe(true);
  });

  it("valida FEN correctos y rechaza FEN inválidos", () => {
    expect(validateFen("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1").ok).toBe(true);
    expect(validateFen("8/8/8/8/8/8/8/8 w - - 0 1").ok).toBe(false);
    expect(validateFen("").ok).toBe(false);
  });

  it("exporta PGN con el historial completo", () => {
    const chess = new Chess();
    play(chess, ["e4", "e5", "Nf3", "Nc6"]);
    const pgn = chess.pgn();
    expect(pgn).toContain("1. e4 e5");
    expect(pgn).toContain("2. Nf3 Nc6");
    const copy = new Chess();
    copy.loadPgn(pgn);
    expect(copy.fen()).toBe(chess.fen());
  });
});
