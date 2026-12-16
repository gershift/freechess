import type { ActivityEvent, GameRecord, PuzzleAttempt } from "@/lib/types";

export interface StreakResult {
  current: number;
  best: number;
  studiedToday: boolean;
  todaySeconds: number;
}

export function dayKey(ts: number): string {
  const date = new Date(ts);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(key: string, days: number): string {
  const [year, month, day] = key.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);
  return dayKey(date.getTime());
}

export function computeStreak(events: ActivityEvent[], now = Date.now()): StreakResult {
  const days = new Set(events.map((event) => dayKey(event.at)));
  const today = dayKey(now);
  let current = 0;
  let cursor = days.has(today) ? today : addDays(today, -1);
  while (days.has(cursor)) {
    current += 1;
    cursor = addDays(cursor, -1);
  }

  let best = 0;
  let running = 0;
  let previous: string | null = null;
  for (const key of [...days].sort()) {
    if (previous && addDays(previous, 1) === key) running += 1;
    else running = 1;
    best = Math.max(best, running);
    previous = key;
  }

  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const todaySeconds = events
    .filter((event) => event.at >= start.getTime())
    .reduce((total, event) => total + event.durationSec, 0);

  return {
    current,
    best,
    studiedToday: days.has(today),
    todaySeconds,
  };
}

export function studySecondsSince(events: ActivityEvent[], since: number): number {
  return events.filter((event) => event.at >= since).reduce((total, event) => total + event.durationSec, 0);
}

export interface DayActivity {
  key: string;
  label: string;
  seconds: number;
  count: number;
}

export function activityByDay(events: ActivityEvent[], days = 14, now = Date.now()): DayActivity[] {
  const out: DayActivity[] = [];
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (days - 1));
  for (let index = 0; index < days; index++) {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    const key = dayKey(date.getTime());
    const dayEvents = events.filter((event) => dayKey(event.at) === key);
    out.push({
      key,
      label: new Intl.DateTimeFormat("es", { day: "numeric", month: "short" }).format(date),
      seconds: dayEvents.reduce((total, event) => total + event.durationSec, 0),
      count: dayEvents.length,
    });
  }
  return out;
}

export interface PuzzleThemeStat {
  theme: string;
  solved: number;
  failed: number;
  accuracy: number;
}

export interface PuzzleStats {
  solved: number;
  failed: number;
  accuracy: number;
  todaySolved: number;
  streak: number;
  byTheme: PuzzleThemeStat[];
  ratingTrend: { date: string; rating: number }[];
}

export function puzzleStats(
  attempts: PuzzleAttempt[],
  puzzles: { id: string; themes: string[]; rating: number }[],
  now = Date.now(),
): PuzzleStats {
  const byId = new Map(puzzles.map((puzzle) => [puzzle.id, puzzle]));
  const solved = attempts.filter((attempt) => attempt.result === "correct").length;
  const failed = attempts.length - solved;
  const today = dayKey(now);
  const todaySolved = attempts.filter(
    (attempt) => attempt.result === "correct" && dayKey(attempt.at) === today,
  ).length;

  const themeMap = new Map<string, { solved: number; failed: number }>();
  for (const attempt of attempts) {
    const puzzle = byId.get(attempt.puzzleId);
    if (!puzzle) continue;
    for (const theme of puzzle.themes) {
      const entry = themeMap.get(theme) ?? { solved: 0, failed: 0 };
      if (attempt.result === "correct") entry.solved += 1;
      else entry.failed += 1;
      themeMap.set(theme, entry);
    }
  }

  const byTheme = [...themeMap.entries()]
    .map(([theme, value]) => ({
      theme,
      ...value,
      accuracy: value.solved + value.failed > 0 ? Math.round((value.solved / (value.solved + value.failed)) * 100) : 0,
    }))
    .sort((a, b) => b.solved + b.failed - (a.solved + a.failed));

  const sorted = [...attempts].sort((a, b) => a.at - b.at);
  let streak = 0;
  for (let index = sorted.length - 1; index >= 0; index--) {
    if (sorted[index].result === "correct") streak += 1;
    else break;
  }

  const ratingTrend = sorted
    .filter((attempt) => attempt.result === "correct")
    .slice(-20)
    .map((attempt) => ({
      date: new Intl.DateTimeFormat("es", { day: "numeric", month: "short" }).format(new Date(attempt.at)),
      rating: byId.get(attempt.puzzleId)?.rating ?? 0,
    }));

  return {
    solved,
    failed,
    accuracy: attempts.length ? Math.round((solved / attempts.length) * 100) : 0,
    todaySolved,
    streak,
    byTheme,
    ratingTrend,
  };
}

export interface GameStats {
  total: number;
  engine: number;
  local: number;
  wins: number;
  draws: number;
  losses: number;
  analyzed: number;
}

export function gameStats(games: GameRecord[]): GameStats {
  let wins = 0;
  let draws = 0;
  let losses = 0;
  for (const game of games) {
    if (game.result === "1/2-1/2") draws += 1;
    else if (game.result === "1-0" || game.result === "0-1") {
      const winner = game.result === "1-0" ? "w" : "b";
      if (!game.playerColor) draws += 1;
      else if (game.playerColor === winner) wins += 1;
      else losses += 1;
    }
  }
  return {
    total: games.length,
    engine: games.filter((game) => game.mode === "engine").length,
    local: games.filter((game) => game.mode === "local").length,
    wins,
    draws,
    losses,
    analyzed: games.filter((game) => game.pgn && game.movesCount > 0).length,
  };
}

export interface WeeklySummary {
  seconds: number;
  puzzles: number;
  games: number;
  reviews: number;
  topTheme: string | null;
}

export function weeklySummary(
  events: ActivityEvent[],
  attempts: PuzzleAttempt[],
  puzzles: { id: string; themes: string[] }[],
  now = Date.now(),
): WeeklySummary {
  const since = now - 7 * 86_400_000;
  const weekEvents = events.filter((event) => event.at >= since);
  const weekAttempts = attempts.filter((attempt) => attempt.at >= since && attempt.result === "correct");
  const themeCount = new Map<string, number>();
  const byId = new Map(puzzles.map((puzzle) => [puzzle.id, puzzle]));
  for (const attempt of weekAttempts) {
    const puzzle = byId.get(attempt.puzzleId);
    for (const theme of puzzle?.themes ?? []) {
      themeCount.set(theme, (themeCount.get(theme) ?? 0) + 1);
    }
  }
  const topTheme = [...themeCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  return {
    seconds: weekEvents.reduce((total, event) => total + event.durationSec, 0),
    puzzles: weekAttempts.length,
    games: weekEvents.filter((event) => event.type === "game").length,
    reviews: weekEvents.filter((event) => event.type === "review").length,
    topTheme,
  };
}
