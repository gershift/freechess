import { describe, expect, it } from "vitest";
import { parseInfoLine, scoreToWhiteCp, evalText } from "@/lib/engine/uci";

describe("parseo UCI", () => {
  it("lee una línea info con evaluación y variante principal", () => {
    const line = parseInfoLine(
      "info depth 15 seldepth 21 multipv 1 score cp 34 nodes 123456 nps 500000 time 240 pv e2e4 e7e5 g1f3",
    );
    expect(line?.depth).toBe(15);
    expect(line?.seldepth).toBe(21);
    expect(line?.multipv).toBe(1);
    expect(line?.score?.cp).toBe(34);
    expect(line?.pvUci).toEqual(["e2e4", "e7e5", "g1f3"]);
  });

  it("lee evaluaciones de mate", () => {
    const line = parseInfoLine("info depth 12 multipv 1 score mate 3 pv h5h7");
    expect(line?.score?.mate).toBe(3);
  });

  it("ignora líneas informativas sin evaluación", () => {
    expect(parseInfoLine("info string Network replica 1")).toBeNull();
  });

  it("convierte la evaluación a la perspectiva de blancas", () => {
    expect(scoreToWhiteCp({ cp: 100 }, "w")).toBe(100);
    expect(scoreToWhiteCp({ cp: 100 }, "b")).toBe(-100);
    expect(scoreToWhiteCp({ mate: 2 }, "w")).toBe(9998);
    expect(scoreToWhiteCp({ mate: -2 }, "w")).toBe(-9998);
    expect(scoreToWhiteCp(undefined, "w")).toBeNull();
  });

  it("formatea evaluaciones", () => {
    expect(evalText({ cp: 125 }, "w")).toBe("+1.25");
    expect(evalText({ cp: -50 }, "w")).toBe("-0.50");
    expect(evalText({ mate: 3 }, "w")).toBe("M3");
  });
});
