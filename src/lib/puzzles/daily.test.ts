import { describe, expect, it } from "vitest";
import { PUZZLES } from "@/lib/puzzles/data";
import { dailyStreak, dateKeyFor, isDailySolved, localDailyPuzzle } from "@/lib/puzzles/daily";
import type { PuzzleAttempt } from "@/lib/types";

const DAY = 86400000;

function attempt(at: number, result: "correct" | "wrong", mode: PuzzleAttempt["mode"] = "daily"): PuzzleAttempt {
  return { puzzleId: "x", result, hintsUsed: 0, durationMs: 1000, at, mode };
}

describe("dateKeyFor", () => {
  it("usa la fecha local", () => {
    const key = dateKeyFor(new Date(2026, 11, 16, 23, 30).getTime());
    expect(key).toBe("2026-12-16");
  });
});

describe("localDailyPuzzle", () => {
  it("es determinista para el mismo día", () => {
    const morning = new Date(2026, 11, 16, 8, 0).getTime();
    const night = new Date(2026, 11, 16, 22, 30).getTime();
    expect(localDailyPuzzle(morning).id).toBe(localDailyPuzzle(night).id);
  });

  it("devuelve un puzle de la base local", () => {
    const puzzle = localDailyPuzzle(Date.now());
    expect(PUZZLES.some((item) => item.id === puzzle.id)).toBe(true);
  });

  it("recorre días distintos", () => {
    const ids = new Set<string>();
    for (let day = 0; day < 12; day += 1) {
      ids.add(localDailyPuzzle(Date.now() + day * DAY).id);
    }
    expect(ids.size).toBeGreaterThan(1);
  });
});

describe("isDailySolved", () => {
  it("cuenta solo los aciertos de hoy", () => {
    const todayNoon = new Date();
    todayNoon.setHours(12, 0, 0, 0);
    const yesterday = todayNoon.getTime() - DAY;
    expect(isDailySolved([attempt(todayNoon.getTime() - 3600000, "correct")], todayNoon.getTime())).toBe(true);
    expect(isDailySolved([attempt(yesterday, "correct")], todayNoon.getTime())).toBe(false);
    expect(isDailySolved([attempt(todayNoon.getTime(), "wrong")], todayNoon.getTime())).toBe(false);
  });

  it("ignora puzles de otros modos", () => {
    const now = Date.now();
    expect(isDailySolved([attempt(now, "correct", "normal")], now)).toBe(false);
  });
});

describe("dailyStreak", () => {
  it("cuenta días consecutivos hasta hoy", () => {
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    const attempts = [
      attempt(today.getTime() - DAY * 2, "correct"),
      attempt(today.getTime() - DAY, "correct"),
      attempt(today.getTime(), "correct"),
    ];
    expect(dailyStreak(attempts, today.getTime())).toBe(3);
  });

  it("se corta si falta un día", () => {
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    const attempts = [
      attempt(today.getTime() - DAY * 3, "correct"),
      attempt(today.getTime(), "correct"),
    ];
    expect(dailyStreak(attempts, today.getTime())).toBe(1);
  });

  it("sin aciertos devuelve 0", () => {
    expect(dailyStreak([], Date.now())).toBe(0);
  });
});
