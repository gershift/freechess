"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Chess } from "chess.js";
import { Board } from "@/components/board/Board";
import { Button } from "@/components/ui/Button";
import { getSharedEngine } from "@/lib/engine/client";
import { evalText } from "@/lib/engine/uci";
import { uciToSanList } from "@/lib/chess/analysis-utils";
import { scoreLabel } from "@/lib/utils";
import type { EngineLine } from "@/lib/types";

export function AnalysisBoard({
  fen,
  orientation,
  onOrientationChange,
  lastMove,
  onMove,
  showCoordinates,
  animations,
}: {
  fen: string;
  orientation: "w" | "b";
  onOrientationChange: (color: "w" | "b") => void;
  lastMove?: { from: import("chess.js").Square; to: import("chess.js").Square } | null;
  onMove: (from: import("chess.js").Square, to: import("chess.js").Square) => void;
  showCoordinates: boolean;
  animations: boolean;
}) {
  return (
    <div>
      <Board
        fen={fen}
        orientation={orientation}
        onMove={onMove}
        lastMove={lastMove}
        showCoordinates={showCoordinates}
        animations={animations}
        ariaLabel="Tablero de análisis"
      />
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <Button size="sm" variant="ghost" icon="flip" onClick={() => onOrientationChange(orientation === "w" ? "b" : "w")}>
          Girar
        </Button>
        <Button size="sm" variant="ghost" icon="copy" onClick={() => void navigator.clipboard?.writeText(fen)}>
          Copiar FEN
        </Button>
      </div>
    </div>
  );
}

export function EnginePanel({
  fen,
  active,
  depth,
  multiPv,
  onPlayMove,
}: {
  fen: string;
  active: boolean;
  depth: number;
  multiPv: number;
  onPlayMove: (uci: string) => void;
}) {
  const [entries, setEntries] = useState<{ fen: string; line: EngineLine }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [bestEntry, setBestEntry] = useState<{ fen: string; move: string } | null>(null);
  const searching = active && bestEntry?.fen !== fen;
  const requestRef = useRef(0);
  const lines = entries.filter((entry) => entry.fen === fen).map((entry) => entry.line);

  useEffect(() => {
    if (!active) return;
    const engine = getSharedEngine();
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;
    const unsubscribe = engine.onInfo((line) => {
      if (line.depth >= depth - 2 || line.multipv === 1) {
        setEntries((prev) => {
          const next = prev.filter((entry) => !(entry.fen === fen && entry.line.multipv === line.multipv));
          return [...next, { fen, line }];
        });
      }
    });
    void engine
      .analyze(fen, { depth, multiPv })
      .then((bestMove) => {
        if (requestRef.current !== requestId) return;
        setBestEntry({ fen, move: bestMove });
      })
      .catch((error) => {
        if (requestRef.current !== requestId) return;
        setError(error instanceof Error ? error.message : "No se pudo analizar.");
      });
    return () => {
      unsubscribe();
      engine.cancel();
    };
  }, [fen, active, depth, multiPv]);

  const chess = useMemo(() => new Chess(fen), [fen]);
  const turn = chess.turn();

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-bold">Motor</p>
        <span className="text-xs text-muted">
          {searching ? "Calculando…" : lines[0] ? `Prof. ${lines[0].depth}` : "Inactivo"}
        </span>
      </div>

      {error ? (
        <p className="rounded-lg bg-danger/10 p-2 text-xs text-danger">{error}</p>
      ) : null}

      {active && lines.length === 0 && !error ? (
        <p className="text-xs text-muted">Esperando la primera línea…</p>
      ) : null}

      <div className="space-y-2">
        {lines.slice(0, 3).map((line) => {
          const san = uciToSanList(fen, line.pvUci);
          const score = line.score ? evalText(line.score, turn) : "—";
          return (
            <button
              key={line.multipv}
              type="button"
              onClick={() => {
                if (line.pvUci[0]) onPlayMove(line.pvUci[0]);
              }}
              className="w-full rounded-xl border border-line bg-surface-2 p-2.5 text-left transition-colors hover:border-accent/50"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-accent">{line.multipv === 1 ? "Principal" : `Línea ${line.multipv}`}</span>
                <span className="tabular text-xs font-bold">{score}</span>
              </div>
              <p className="mt-1 truncate text-xs text-ink">{san.slice(0, 8).join(" ")}</p>
            </button>
          );
        })}
      </div>

      {active && !searching && bestEntry?.fen === fen ? (
        <p className="text-xs text-muted">
          Mejor jugada: <span className="font-semibold text-ink">{uciToSanList(fen, [bestEntry.move])[0]}</span>
        </p>
      ) : null}

      <div className="rounded-xl bg-surface-2 p-3 text-xs leading-relaxed text-muted">
        <p>
          La evaluación se muestra desde la perspectiva de blancas. Un valor positivo indica ventaja blanca;
          «M3» indica mate en tres jugadas.
        </p>
      </div>
    </div>
  );
}

export function EvalBar({ value }: { value: number | null }) {
  const clamped = value === null ? 0 : Math.max(-1000, Math.min(1000, value));
  const whitePct = 50 + (clamped / 1000) * 50;
  return (
    <div className="flex h-full w-3 flex-col overflow-hidden rounded-full bg-surface-3" aria-hidden="true">
      <div className="w-full bg-white" style={{ height: `${whitePct}%` }} />
      <div className="w-full flex-1 bg-ink" />
      <span className="sr-only">{scoreLabel(value)}</span>
    </div>
  );
}
