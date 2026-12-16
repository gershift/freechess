import type { SrsItem } from "@/lib/types";

/**
 * Repetición espaciada (variante documentada de SM-2).
 *
 * - Acierto: intervalo 1 día, luego 6 días, después intervalo × facilidad.
 * - Fallo: intervalo 1 día, facilidad −0,20 (mínimo 1,3) y reinicio de repeticiones.
 * - La facilidad sube +0,10 por acierto hasta un máximo de 2,5.
 * - La fecha de revisión es ahora + intervalo en días.
 *
 * El progreso se puede reiniciar por línea desde la interfaz.
 */
export function createSrsItem(key: string, kind: "opening" | "puzzle", refId: string): SrsItem {
  return {
    key,
    kind,
    refId,
    ease: 2.5,
    intervalDays: 0,
    repetitions: 0,
    lapses: 0,
    dueAt: Date.now(),
  };
}

export function scheduleReview(
  item: SrsItem | undefined,
  key: string,
  kind: "opening" | "puzzle",
  refId: string,
  result: "correct" | "wrong",
  now = Date.now(),
): SrsItem {
  const base: SrsItem = item ?? createSrsItem(key, kind, refId);
  let { ease, intervalDays, repetitions, lapses } = base;

  if (result === "correct") {
    repetitions += 1;
    if (repetitions === 1) intervalDays = 1;
    else if (repetitions === 2) intervalDays = 6;
    else intervalDays = Math.max(1, Math.round(intervalDays * ease));
    ease = Math.min(2.5, Math.round((ease + 0.1) * 100) / 100);
  } else {
    repetitions = 0;
    intervalDays = 1;
    lapses += 1;
    ease = Math.max(1.3, Math.round((ease - 0.2) * 100) / 100);
  }

  return {
    ...base,
    key,
    kind,
    refId,
    ease,
    intervalDays,
    repetitions,
    lapses,
    dueAt: now + intervalDays * 86_400_000,
    lastResult: result,
    lastAt: now,
  };
}

export function srsStatusLabel(item: SrsItem | undefined): string {
  if (!item || item.repetitions === 0) return "Nueva";
  if (item.dueAt <= Date.now()) return "Pendiente de repaso";
  if (item.intervalDays >= 21) return "Dominada";
  if (item.intervalDays >= 7) return "En consolidación";
  return "Aprendiendo";
}
