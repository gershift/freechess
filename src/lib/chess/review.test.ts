import { describe, expect, it } from "vitest";
import { classificationFor, lossForColor } from "@/lib/chess/review";
import { moveAccuracy, winPercent } from "@/lib/utils";
import { scheduleReview, createSrsItem } from "@/lib/srs/scheduler";

describe("clasificación de jugadas", () => {
  const thresholds = { excellent: 10, good: 25, inaccuracy: 60, mistake: 120 };

  it("clasifica según la pérdida de centipeones", () => {
    expect(classificationFor(0, true, false, thresholds)).toBe("best");
    expect(classificationFor(5, false, false, thresholds)).toBe("excellent");
    expect(classificationFor(20, false, false, thresholds)).toBe("good");
    expect(classificationFor(50, false, false, thresholds)).toBe("inaccuracy");
    expect(classificationFor(100, false, false, thresholds)).toBe("mistake");
    expect(classificationFor(300, false, false, thresholds)).toBe("blunder");
    expect(classificationFor(300, false, true, thresholds)).toBe("book");
  });

  it("calcula la pérdida desde la perspectiva del bando que mueve", () => {
    expect(lossForColor(100, 50, "w")).toBe(50);
    expect(lossForColor(-100, 100, "b")).toBe(200);
    expect(lossForColor(100, 150, "w")).toBe(0);
    expect(lossForColor(null, 0, "w")).toBeNull();
  });
});

describe("precisión y evaluación", () => {
  it("convierte centipeones a porcentaje de victoria", () => {
    expect(winPercent(null)).toBe(50);
    expect(winPercent(0)).toBe(50);
    expect(winPercent(10000)).toBe(100);
    expect(winPercent(-10000)).toBe(0);
    expect(winPercent(100)).toBeGreaterThan(50);
  });

  it("reduce la precisión cuando aumenta la pérdida", () => {
    const good = moveAccuracy(0, 0);
    const bad = moveAccuracy(0, -500);
    expect(good).toBeGreaterThan(bad);
    expect(bad).toBeGreaterThanOrEqual(0);
    expect(bad).toBeLessThanOrEqual(100);
  });
});

describe("repeticiones espaciadas", () => {
  it("programa intervalos crecientes tras aciertos", () => {
    let item = createSrsItem("opening:test", "opening", "test");
    item = scheduleReview(item, "opening:test", "opening", "test", "correct", 1_000_000);
    expect(item.intervalDays).toBe(1);
    item = scheduleReview(item, "opening:test", "opening", "test", "correct", 1_000_000);
    expect(item.intervalDays).toBe(6);
    item = scheduleReview(item, "opening:test", "opening", "test", "correct", 1_000_000);
    expect(item.intervalDays).toBeGreaterThan(6);
    expect(item.repetitions).toBe(3);
  });

  it("reinicia el intervalo y baja la facilidad tras un fallo", () => {
    let item = createSrsItem("opening:test", "opening", "test");
    item = scheduleReview(item, "opening:test", "opening", "test", "correct", 1_000_000);
    item = scheduleReview(item, "opening:test", "opening", "test", "correct", 1_000_000);
    const easeBefore = item.ease;
    item = scheduleReview(item, "opening:test", "opening", "test", "wrong", 2_000_000);
    expect(item.intervalDays).toBe(1);
    expect(item.repetitions).toBe(0);
    expect(item.lapses).toBe(1);
    expect(item.ease).toBeLessThan(easeBefore);
    expect(item.dueAt).toBe(2_000_000 + 86_400_000);
  });
});
