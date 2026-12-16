import { describe, expect, it } from "vitest";
import { computeStreak, puzzleStats, gameStats, activityByDay, weeklySummary } from "@/lib/stats";
import type { ActivityEvent, GameRecord, PuzzleAttempt } from "@/lib/types";

const DAY = 86_400_000;

function event(at: number, durationSec = 60): ActivityEvent {
  return { type: "puzzle", durationSec, at };
}

describe("estadísticas", () => {
  it("calcula la racha de días consecutivos", () => {
    const now = Date.now();
    const events = [event(now), event(now - DAY), event(now - 2 * DAY)];
    const streak = computeStreak(events, now);
    expect(streak.current).toBe(3);
    expect(streak.best).toBe(3);
    expect(streak.studiedToday).toBe(true);
  });

  it("conserva la racha si hoy aún no se ha estudiado", () => {
    const now = Date.now();
    const events = [event(now - DAY), event(now - 2 * DAY)];
    const streak = computeStreak(events, now);
    expect(streak.current).toBe(2);
    expect(streak.studiedToday).toBe(false);
  });

  it("agrupa puzles por tema", () => {
    const puzzles = [{ id: "a", themes: ["Horquilla"], rating: 1000 }];
    const attempts: PuzzleAttempt[] = [
      { puzzleId: "a", result: "correct", hintsUsed: 0, durationMs: 1000, at: 1, mode: "normal" },
      { puzzleId: "a", result: "wrong", hintsUsed: 1, durationMs: 1000, at: 2, mode: "normal" },
    ];
    const stats = puzzleStats(attempts, puzzles, Date.now());
    expect(stats.solved).toBe(1);
    expect(stats.failed).toBe(1);
    expect(stats.accuracy).toBe(50);
    expect(stats.byTheme[0].theme).toBe("Horquilla");
    expect(stats.byTheme[0].accuracy).toBe(50);
  });

  it("clasifica partidas por resultado y color", () => {
    const games: GameRecord[] = [
      { id: "1", mode: "engine", pgn: "", result: "1-0", playerColor: "w", createdAt: 1, updatedAt: 1, movesCount: 10 },
      { id: "2", mode: "engine", pgn: "", result: "0-1", playerColor: "w", createdAt: 1, updatedAt: 1, movesCount: 10 },
      { id: "3", mode: "local", pgn: "", result: "1/2-1/2", createdAt: 1, updatedAt: 1, movesCount: 10 },
    ];
    const stats = gameStats(games);
    expect(stats.total).toBe(3);
    expect(stats.wins).toBe(1);
    expect(stats.losses).toBe(1);
    expect(stats.draws).toBe(1);
  });

  it("agrupa actividad por día y resume la semana", () => {
    const now = Date.now();
    const events = [event(now - 2 * DAY, 120), event(now - DAY, 60)];
    const days = activityByDay(events, 7, now);
    expect(days).toHaveLength(7);
    expect(days.reduce((total, day) => total + day.seconds, 0)).toBe(180);

    const summary = weeklySummary(events, [], [], now);
    expect(summary.seconds).toBe(180);
    expect(summary.games).toBe(0);
  });
});
