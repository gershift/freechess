import type { PieceSet } from "@/lib/types";

/**
 * Rutas de imágenes de piezas por set.
 * - classic: el cburnett original (SVG, GPL) — nítido a cualquier tamaño.
 * - ivory / carbon / neon: variantes rasterizadas PNG de 192 px generadas a
 *   partir del mismo set con recoloreado (scripts/gen_pieces.js). Al ser PNG
 *   no dependen de SVG en runtime y son completamente offline.
 */
export const PIECE_SETS: { id: PieceSet; label: string; hint: string }[] = [
  { id: "classic", label: "Clásico", hint: "Líneas limpias (SVG)" },
  { id: "ivory", label: "Marfil", hint: "Tonos cálidos (PNG)" },
  { id: "carbon", label: "Carbono", hint: "Alto contraste (PNG)" },
  { id: "neon", label: "Neón", hint: "Azul de marca (PNG)" },
];

export const PIECE_SET_PATH: Record<PieceSet, (code: string) => string> = {
  classic: (code) => `/pieces/${code}.svg`,
  ivory: (code) => `/pieces-sets/ivory/${code}.png`,
  carbon: (code) => `/pieces-sets/carbon/${code}.png`,
  neon: (code) => `/pieces-sets/neon/${code}.png`,
};
