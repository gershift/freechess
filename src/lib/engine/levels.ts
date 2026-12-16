export interface EngineLevel {
  level: number;
  label: string;
  skill: number;
  depth: number;
  limitStrength: boolean;
  description: string;
}

/**
 * Diez niveles honestos: los nueve primeros limitan la fuerza con Skill Level
 * y una profundidad máxima; el décimo usa el motor a máxima fuerza (lite).
 * No se simulan niveles que no están implementados.
 */
export const ENGINE_LEVELS: EngineLevel[] = [
  { level: 1, label: "1 · Inicial", skill: 0, depth: 1, limitStrength: true, description: "Jugadas básicas, errores frecuentes." },
  { level: 2, label: "2 · Muy fácil", skill: 1, depth: 2, limitStrength: true, description: "Apto para empezar." },
  { level: 3, label: "3 · Fácil", skill: 3, depth: 3, limitStrength: true, description: "Comete imprecisiones claras." },
  { level: 4, label: "4 · Principiante", skill: 5, depth: 4, limitStrength: true, description: "Ya defiende amenazas simples." },
  { level: 5, label: "5 · Aficionado", skill: 7, depth: 5, limitStrength: true, description: "Nivel de club aficionado." },
  { level: 6, label: "6 · Club", skill: 9, depth: 6, limitStrength: true, description: "Sólido en táctica básica." },
  { level: 7, label: "7 · Avanzado", skill: 11, depth: 8, limitStrength: true, description: "Castiga descuidos." },
  { level: 8, label: "8 · Fuerte", skill: 14, depth: 10, limitStrength: true, description: "Requiere cálculo cuidadoso." },
  { level: 9, label: "9 · Muy fuerte", skill: 17, depth: 13, limitStrength: true, description: "Muy difícil de batir." },
  { level: 10, label: "10 · Máximo", skill: 20, depth: 18, limitStrength: false, description: "Stockfish 19 Lite a plena fuerza." },
];

export function engineLevel(level: number): EngineLevel {
  return ENGINE_LEVELS.find((item) => item.level === level) ?? ENGINE_LEVELS[4];
}
