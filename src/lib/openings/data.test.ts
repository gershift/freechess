import { describe, expect, it } from "vitest";
import { Chess } from "chess.js";
import { OPENINGS } from "@/lib/openings/data";
import { LESSONS } from "@/lib/lessons/data";

describe("repertorio de aperturas", () => {
  it("todas las líneas son legales y tienen metadatos", () => {
    const ids = new Set<string>();
    for (const line of OPENINGS) {
      expect(ids.has(line.id)).toBe(false);
      ids.add(line.id);
      expect(line.eco).toMatch(/^[A-E]\d{2}$/);
      expect(line.moves.length).toBeGreaterThan(0);
      expect(line.plan.length).toBeGreaterThan(20);
      expect(line.ideas.length).toBeGreaterThan(0);

      const chess = new Chess();
      for (const san of line.moves) {
        const move = chess.move(san);
        expect(move, `${line.id}: jugada ilegal ${san}`).toBeTruthy();
      }
    }
  });
});

describe("lecciones", () => {
  it("tienen contenido y FEN válidos", () => {
    const ids = new Set<string>();
    for (const lesson of LESSONS) {
      expect(ids.has(lesson.id)).toBe(false);
      ids.add(lesson.id);
      expect(lesson.sections.length).toBeGreaterThan(0);
      expect(lesson.title.length).toBeGreaterThan(3);
      for (const section of lesson.sections) {
        if (section.fen) {
          expect(() => new Chess(section.fen)).not.toThrow();
        }
      }
    }
  });
});
