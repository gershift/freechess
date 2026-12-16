import type { EvalScore } from "@/lib/types";

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function uid(prefix = "id"): string {
  const random = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2);
  return `${prefix}_${random}`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function formatMinutes(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

export function formatDate(ts: number): string {
  return new Intl.DateTimeFormat("es", { day: "numeric", month: "short" }).format(new Date(ts));
}

export function formatDateTime(ts: number): string {
  return new Intl.DateTimeFormat("es", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(ts));
}

export function formatRelative(ts: number): string {
  const diff = Date.now() - ts;
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return "ahora";
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.round(hours / 24);
  return `hace ${days} d`;
}

/** Convierte una evaluación UCI (perspectiva del bando que mueve) a número de blancas. */
export function evalToNumber(score: EvalScore | null | undefined, turn: "w" | "b"): number | null {
  if (!score) return null;
  const sign = turn === "w" ? 1 : -1;
  if (typeof score.mate === "number") {
    const mate = score.mate === 0 ? 1 : score.mate;
    return sign * (mate > 0 ? 10000 - mate : -10000 - mate);
  }
  if (typeof score.cp === "number") return sign * score.cp;
  return null;
}

export function scoreLabel(value: number | null): string {
  if (value === null) return "—";
  if (value >= 9000) return `+M${10000 - value || 1}`;
  if (value <= -9000) return `-M${10000 + value || 1}`;
  const cp = value / 100;
  return (cp >= 0 ? "+" : "") + cp.toFixed(2);
}

export function winPercent(whiteCp: number | null): number {
  if (whiteCp === null) return 50;
  if (whiteCp >= 9000) return 100;
  if (whiteCp <= -9000) return 0;
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * whiteCp)) - 1);
}

/**
 * Precisión por jugada según el modelo de porcentaje de victoria publicado
 * por Lichess. No es una escala universal: sirve para comparar partidas
 * dentro de FreeChess.
 */
export function moveAccuracy(evalBefore: number | null, evalAfter: number | null): number {
  if (evalBefore === null || evalAfter === null) return 100;
  const before = winPercent(evalBefore);
  const after = winPercent(evalAfter);
  const loss = Math.max(0, before - after);
  const accuracy = 103.1668 * Math.exp(-0.04354 * loss) - 3.1669;
  return clamp(accuracy, 0, 100);
}

export function phaseOfPly(ply: number): "opening" | "middlegame" | "endgame" {
  if (ply <= 20) return "opening";
  if (ply <= 60) return "middlegame";
  return "endgame";
}

export function phaseLabel(phase: "opening" | "middlegame" | "endgame"): string {
  switch (phase) {
    case "opening":
      return "Apertura";
    case "middlegame":
      return "Medio juego";
    default:
      return "Final";
  }
}

export function downloadText(filename: string, text: string, type = "text/plain") {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function parseTimeControl(value: string): { base: number; inc: number } | null {
  const match = /^(\d+)(?:\+(\d+))?$/.exec(value.trim());
  if (!match) return null;
  return { base: Number(match[1]) * 60, inc: Number(match[2] ?? 0) };
}

export function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(safe / 60);
  const rest = safe % 60;
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

export function isTouchDevice(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
}
