import { describe, expect, it } from "vitest";
import { splitPgnGames, pgnHeaders, resultLabel, sanToUci, uciToSan } from "@/lib/chess/notation";

describe("notación y PGN", () => {
  it("divide un archivo con varias partidas", () => {
    const text = `[Event "A"]
[Result "1-0"]

1. e4 e5 2. Nf3 *

[Event "B"]
[Result "0-1"]

1. d4 d5 *`;
    const games = splitPgnGames(text);
    expect(games).toHaveLength(2);
    expect(games[0]).toContain("1. e4");
    expect(games[1]).toContain("1. d4");
  });

  it("lee encabezados PGN", () => {
    const headers = pgnHeaders(`[Event "FreeChess"]
[White "Jugador"]
[Black "Motor"]
[Result "1/2-1/2"]

1. e4 e5 *`);
    expect(headers.Event).toBe("FreeChess");
    expect(headers.White).toBe("Jugador");
    expect(headers.Result).toBe("1/2-1/2");
  });

  it("traduce SAN y UCI", () => {
    const fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
    expect(sanToUci(fen, "Nf3")).toBe("g1f3");
    expect(uciToSan(fen, "g1f3")).toBe("Nf3");
  });

  it("etiqueta resultados", () => {
    expect(resultLabel("1-0")).toBe("Ganaron blancas");
    expect(resultLabel("0-1")).toBe("Ganaron negras");
    expect(resultLabel("1/2-1/2")).toBe("Tablas");
  });
});
