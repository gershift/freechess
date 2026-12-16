import { Chess } from "chess.js";
import { PUZZLES, type PuzzleData } from "@/lib/puzzles/data";
import type { PuzzleAttempt } from "@/lib/types";

/**
 * Ejercicio diario: un puzle por día.
 *
 * - Con conexión se usa el puzle del día público de Lichess (CC0), igual que
 *   el de https://lichess.org/training/daily.
 * - Sin conexión (o si la API falla) se elige de forma determinista un puzle
 *   de la base local (misma base de Lichess, ya validada con el motor), de
 *   modo que todo el mundo resuelve el mismo puzle ese día.
 * - El resultado del día se guarda en los intentos con modo "daily".
 */

const CACHE_KEY = "freechess:daily-puzzle";
const DAY_MS = 86400000;

export interface DailyPuzzle {
  puzzle: PuzzleData;
  origin: "lichess" | "local";
}

export function dateKeyFor(now = Date.now()): string {
  const date = new Date(now);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function localEpochDay(now: number): number {
  const local = new Date(now);
  const midnight = Date.UTC(local.getFullYear(), local.getMonth(), local.getDate());
  return Math.floor(midnight / DAY_MS);
}

export function localDailyPuzzle(now = Date.now()): PuzzleData {
  const pool = [...PUZZLES].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const index = Math.abs(localEpochDay(now)) % pool.length;
  return pool[index];
}

interface LichessDailyResponse {
  puzzle?: {
    id?: string;
    fen?: string;
    solution?: string[];
    rating?: number;
    plays?: number;
    themes?: string[];
  };
  game?: { pgn?: string; id?: string };
}

/** Traduce los temas crudos de Lichess a los nombres en español usados en la base local. */
const THEME_ES: Record<string, string> = {
  mateIn1: "Mate en 1",
  mateIn2: "Mate en 2",
  mateIn3: "Mate en 3",
  mate: "Jaque mate",
  mateIn4: "Mate en 4",
  mateIn5: "Mate en 5",
  fork: "Horquilla",
  pin: "Clavada",
  skewer: "Ensartada",
  xRayAttack: "Ataque de rayos X",
  discoveredAttack: "Ataque descubierto",
  deflection: "Desviación",
  attraction: "Atracción",
  sacrifice: "Sacrificio",
  quietMove: "Jugada tranquila",
  defensiveMove: "Defensa",
  trappedPiece: "Pieza atrapada",
  overloadedPiece: "Pieza sobrecargada",
  advancedPawn: "Peón avanzado",
  promotion: "Coronación",
  conversion: "Conversión de ventaja",
  advantage: "Ventaja",
  crushing: "Golpe decisivo",
  equality: "Igualdad",
  endgame: "Final",
  middlegame: "Medio juego",
  opening: "Apertura",
  interference: "Interferencia",
  intermezzo: "Jugada intermedia",
  kingsideAttack: "Ataque al flanco de rey",
  queensideAttack: "Ataque al flanco de dama",
  backRankMate: "Mate del pasillo",
  doubleCheck: "Jaque doble",
  hangingPiece: "Pieza colgada",
  exposedKing: "Rey expuesto",
  capturingDefender: "Capturar al defensor",
  attackingDefender: "Atacar al defensor",
  long: "Línea larga",
  short: "Línea corta",
  veryLong: "Línea muy larga",
  oneMove: "Jugada única",
  hidden: "Oculta",
};

function themesInSpanish(themes: string[] | undefined): string[] {
  if (!themes) return [];
  return themes
    .filter((theme) => theme !== "hidden" && theme !== "oneMove" && theme !== "equality")
    .slice(0, 4)
    .map((theme) => THEME_ES[theme] ?? theme);
}

function uciListToSan(fen: string, uciMoves: string[]): string[] {
  const chess = new Chess(fen);
  const sans: string[] = [];
  for (const uci of uciMoves) {
    try {
      const move = chess.move({
        from: uci.slice(0, 2) as never,
        to: uci.slice(2, 4) as never,
        promotion: uci.slice(4) || undefined,
      });
      if (move) sans.push(move.san);
    } catch {
      break;
    }
  }
  return sans;
}

async function fetchLichessDaily(): Promise<PuzzleData | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch("https://lichess.org/api/puzzle/daily", {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const data = (await response.json()) as LichessDailyResponse;
    const puzzle = data.puzzle;
    const fen = puzzle?.fen;
    const solution = puzzle?.solution ?? [];
    if (!fen || solution.length === 0) return null;
    const sans = uciListToSan(fen, solution);
    if (sans.length !== solution.length) return null; // posición o jugadas inválidas: fallback
    return {
      id: `daily-${puzzle?.id ?? dateKeyFor()}`,
      fen,
      setupFen: fen,
      setupMove: "",
      solution,
      solutionSan: sans,
      themes: themesInSpanish(puzzle?.themes),
      themesRaw: puzzle?.themes ?? [],
      rating: puzzle?.rating ?? 1500,
      popularity: puzzle?.plays ?? 0,
      sourceUrl: `https://lichess.org/training/${puzzle?.id ?? "daily"}`,
      source: "lichess-daily",
      license: "CC0 (base de puzles de Lichess)",
      openingTags: [],
      bestUci: solution[0] ?? "",
      bestEval: null,
      altEval: null,
      engineDepth: 0,
      validated: true,
      validationReason: "Puzle oficial del día de Lichess",
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

interface DailyCache {
  dateKey: string;
  puzzle: PuzzleData | null;
  origin: "lichess" | "local";
}

function readCache(dateKey: string): DailyCache | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DailyCache;
    if (parsed.dateKey !== dateKey) return null;
    if (!parsed.puzzle) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(cache: DailyCache): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    /* almacenamiento lleno o no disponible: no es crítico */
  }
}

/**
 * Devuelve el puzle del día. Primero la caché del día; si no hay, prueba con
 * el puzle del día de Lichess (solo con conexión) y si falla usa el puzle
 * local determinista. El resultado queda cacheado para todo el día.
 */
export async function loadDailyPuzzle(now = Date.now()): Promise<DailyPuzzle> {
  const dateKey = dateKeyFor(now);
  const cached = readCache(dateKey);
  if (cached?.puzzle) return { puzzle: cached.puzzle, origin: cached.origin };

  let puzzle: PuzzleData | null = null;
  let origin: "lichess" | "local" = "local";
  if (typeof navigator === "undefined" || navigator.onLine !== false) {
    puzzle = await fetchLichessDaily();
    if (puzzle) origin = "lichess";
  }
  if (!puzzle) puzzle = localDailyPuzzle(now);
  writeCache({ dateKey, puzzle, origin });
  return { puzzle, origin };
}

function startOfDay(now: number): number {
  const date = new Date(now);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

export function isDailySolved(attempts: PuzzleAttempt[], now = Date.now()): boolean {
  const from = startOfDay(now);
  return attempts.some((attempt) => attempt.mode === "daily" && attempt.result === "correct" && attempt.at >= from);
}

/** Días consecutivos (hasta hoy, ambos incluidos) con el diario resuelto. */
export function dailyStreak(attempts: PuzzleAttempt[], now = Date.now()): number {
  const days = new Set(
    attempts
      .filter((attempt) => attempt.mode === "daily" && attempt.result === "correct")
      .map((attempt) => dateKeyFor(attempt.at)),
  );
  if (days.size === 0) return 0;
  let streak = 0;
  const cursor = new Date(startOfDay(now));
  for (;;) {
    const key = dateKeyFor(cursor.getTime());
    if (days.has(key)) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export function todayStart(now = Date.now()): number {
  return startOfDay(now);
}
