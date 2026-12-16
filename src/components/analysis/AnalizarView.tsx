"use client";

import { useSearchParams } from "next/navigation";
import { AnalysisWorkspace } from "@/components/analysis/AnalysisWorkspace";
import { HistoryHub } from "@/components/analysis/HistoryHub";

/**
 * /analizar tiene dos vistas:
 * - Sin parámetros: el historial de partidas (cuentas enlazadas + locales)
 *   desde el que se lanzan las revisiones, como el game review de chess.com.
 * - Con ?game / ?fen / ?libre / ?importe: el tablero de análisis clásico.
 */
export function AnalizarView() {
  const params = useSearchParams();
  const hasParam = Boolean(
    params.get("game") ||
      params.get("fen") ||
      params.get("libre") ||
      params.get("importe") ||
      params.get("review"),
  );
  return hasParam ? <AnalysisWorkspace /> : <HistoryHub />;
}
