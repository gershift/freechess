import { describe, expect, it } from "vitest";
import { Chess } from "chess.js";
import { PUZZLES } from "@/lib/puzzles/data";
import { selectPuzzles } from "@/lib/puzzles/session";

describe("banco de puzles", () => {
  it("tiene una cantidad suficiente con identificadores únicos", () => {
    expect(PUZZLES.length).toBeGreaterThanOrEqual(100);
    const ids = new Set(PUZZLES.map((puzzle) => puzzle.id));
    expect(ids.size).toBe(PUZZLES.length);
  });

  it("todas las soluciones son legales desde el FEN inicial", () => {
    for (const puzzle of PUZZLES) {
      const chess = new Chess(puzzle.fen);
      for (const uci of puzzle.solution) {
        const move = chess.move({
          from: uci.slice(0, 2),
          to: uci.slice(2, 4),
          promotion: uci.slice(4) || undefined,
        });
        expect(move, `${puzzle.id}: jugada ilegal ${uci}`).toBeTruthy();
      }
    }
  });

  it("la primera jugada coincide con la mejor del motor o mantiene una ventaja clara", () => {
    for (const puzzle of PUZZLES) {
      const matchesBest = puzzle.solution[0] === puzzle.bestUci;
      const alternativeWorks = puzzle.altEval !== null && puzzle.altEval >= 100;
      expect(matchesBest || alternativeWorks, `${puzzle.id} no supera la validación`).toBe(true);
    }
  });

  it("registra fuente, licencia y temas", () => {
    for (const puzzle of PUZZLES) {
      expect(puzzle.license).toBe("CC0-1.0");
      expect(puzzle.source).toContain("Lichess");
      expect(puzzle.sourceUrl).toMatch(/^https:\/\/lichess\.org\//);
      expect(puzzle.themes.length).toBeGreaterThan(0);
      expect(puzzle.rating).toBeGreaterThan(0);
    }
  });

  it("filtra por tema y dificultad", () => {
    const theme = PUZZLES[0].themes[0];
    const filtered = selectPuzzles(PUZZLES, { mode: "normal", theme });
    expect(filtered.length).toBeGreaterThan(0);
    expect(filtered.every((puzzle) => puzzle.themes.includes(theme))).toBe(true);

    const rated = selectPuzzles(PUZZLES, { mode: "normal", ratingMin: 1000, ratingMax: 1500 });
    expect(rated.every((puzzle) => puzzle.rating >= 1000 && puzzle.rating <= 1500)).toBe(true);
  });
});
