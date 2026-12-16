import type { PuzzleAttempt, PuzzleMode } from "@/lib/types";

export interface PuzzleSessionConfig {
  mode: PuzzleMode;
  theme?: string;
  ratingMin?: number;
  ratingMax?: number;
}

export interface PuzzleProgress {
  solved: number;
  failed: number;
  streak: number;
  bestStreak: number;
  startTime: number;
}

export function selectPuzzles<T extends { id: string; themes: string[]; rating: number }>(
  puzzles: T[],
  config: PuzzleSessionConfig,
  exclude: Set<string> = new Set(),
): T[] {
  const pool = puzzles.filter((puzzle) => {
    if (exclude.has(puzzle.id)) return false;
    if (config.theme && !puzzle.themes.includes(config.theme)) return false;
    if (config.ratingMin !== undefined && puzzle.rating < config.ratingMin) return false;
    if (config.ratingMax !== undefined && puzzle.rating > config.ratingMax) return false;
    return true;
  });
  if (pool.length === 0) return [];
  const sorted = [...pool].sort((a, b) => a.rating - b.rating);
  if (config.mode === "streak") return sorted;
  if (config.mode === "storm") {
    const shuffled = [...sorted].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, Math.min(30, shuffled.length));
  }
  return sorted.slice(0, Math.min(12, sorted.length));
}

export function isSolutionCorrect(
  attemptUci: string,
  solution: string[],
  step: number,
): boolean {
  return attemptUci === solution[step];
}

export function sessionDurationMs(startedAt: number, now = Date.now()): number {
  return Math.max(0, now - startedAt);
}

export function modeLabel(mode: PuzzleMode): string {
  switch (mode) {
    case "streak":
      return "Racha";
    case "storm":
      return "Contrarreloj";
    case "woodpecker":
      return "Woodpecker";
    case "review":
      return "Repaso de errores";
    default:
      return "Entrenamiento";
  }
}

export function attemptSummary(attempts: PuzzleAttempt[]): string {
  const solved = attempts.filter((attempt) => attempt.result === "correct").length;
  return `${solved} / ${attempts.length} aciertos`;
}
