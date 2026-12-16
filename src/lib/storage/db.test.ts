import "fake-indexeddb/auto";
import { beforeAll, describe, expect, it } from "vitest";
import { getDb, getSettings, saveSettings, upsertGame, listGames, deleteGame, recordAttempt, listAttempts } from "@/lib/storage/db";
import { uid } from "@/lib/utils";

describe("persistencia local", () => {
  beforeAll(async () => {
    await getDb();
  });

  it("guarda y recupera preferencias", async () => {
    const settings = await getSettings();
    expect(settings.theme).toBeDefined();
    const updated = await saveSettings({ dailyGoalMinutes: 25 });
    expect(updated.dailyGoalMinutes).toBe(25);
    const reloaded = await getSettings();
    expect(reloaded.dailyGoalMinutes).toBe(25);
    await saveSettings({ dailyGoalMinutes: 10 });
  });

  it("guarda, lista y elimina partidas", async () => {
    const id = uid("testgame");
    await upsertGame({
      id,
      mode: "engine",
      pgn: "1. e4 e5 *",
      result: "*",
      playerColor: "w",
      createdAt: Date.now(),
      updatedAt: Date.now(),
      movesCount: 2,
    });
    const games = await listGames(50);
    expect(games.some((game) => game.id === id)).toBe(true);
    await deleteGame(id);
    const after = await listGames(50);
    expect(after.some((game) => game.id === id)).toBe(false);
  });

  it("registra intentos de puzles", async () => {
    const puzzleId = uid("puzzle");
    await recordAttempt({
      puzzleId,
      result: "correct",
      hintsUsed: 0,
      durationMs: 1200,
      at: Date.now(),
      mode: "normal",
    });
    const attempts = await listAttempts(200);
    expect(attempts.some((attempt) => attempt.puzzleId === puzzleId)).toBe(true);
  });
});
