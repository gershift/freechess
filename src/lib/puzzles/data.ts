export interface PuzzleData {
  id: string;
  fen: string;
  setupFen: string;
  setupMove: string;
  solution: string[];
  solutionSan: string[];
  themes: string[];
  themesRaw: string[];
  rating: number;
  popularity: number;
  sourceUrl: string;
  source: string;
  license: string;
  openingTags: string[];
  bestUci: string;
  bestEval: number | null;
  altEval: number | null;
  engineDepth: number;
  validated: boolean;
  validationReason: string;
}

import raw from "./puzzle-data.json";

export const PUZZLES = raw as unknown as PuzzleData[];

export function findPuzzle(id: string): PuzzleData | undefined {
  return PUZZLES.find((puzzle) => puzzle.id === id);
}

export interface PuzzleHint {
  level: number;
  title: string;
  text: string;
}

const PIECE_ES: Record<string, string> = {
  p: "peón",
  n: "caballo",
  b: "alfil",
  r: "torre",
  q: "dama",
  k: "rey",
};

export function puzzleHints(puzzle: PuzzleData): PuzzleHint[] {
  const first = puzzle.solution[0] ?? "";
  const from = first.slice(0, 2);
  const to = first.slice(2, 4);
  return [
    { level: 1, title: "Motivo", text: `Busca una idea de ${puzzle.themes[0]?.toLowerCase() ?? "táctica"}.` },
    { level: 2, title: "Pieza", text: `La jugada empieza en ${from}. Revisa qué pieza puede moverse desde ahí.` },
    { level: 3, title: "Destino", text: `La jugada clave va de ${from} a ${to}.` },
    { level: 4, title: "Solución", text: `La línea es ${puzzle.solutionSan.join(" ")}.` },
  ];
}

export function pieceName(code: string): string {
  return PIECE_ES[code.toLowerCase()] ?? code;
}

