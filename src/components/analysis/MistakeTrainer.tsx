"use client";

import { useState } from "react";
import { Chess, type Square } from "chess.js";
import { Board } from "@/components/board/Board";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { ClassificationBadge } from "@/components/analysis/EvalChart";
import { explainMistake } from "@/lib/chess/explain";
import { saveMistake } from "@/lib/storage/db";
import { uid } from "@/lib/utils";
import { playSound } from "@/lib/audio";
import type { ReviewPly } from "@/lib/types";

export function MistakeTrainer({
  plies,
  onExit,
}: {
  plies: ReviewPly[];
  onExit: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [fen, setFen] = useState(plies[0]?.fenBefore ?? "");
  const [status, setStatus] = useState<"try" | "correct" | "wrong" | "revealed">("try");
  const [attempt, setAttempt] = useState<string | null>(null);
  const [hintLevel, setHintLevel] = useState(0);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: Square; to: Square } | null>(null);
  const ply = plies[index];

  if (!ply) {
    return (
      <div className="card p-6 text-center">
        <p className="font-display text-xl font-semibold">No hay errores que revisar.</p>
        <p className="mt-2 text-sm text-muted">Enhorabuena: la revisión no encontró errores claros.</p>
        <Button className="mt-4" onClick={onExit}>Volver al análisis</Button>
      </div>
    );
  }

  const chess = new Chess(fen);
  const bestSan = ply.bestSan ?? "";
  const explanation = explainMistake(ply);
  const hints = [
    `La evaluación antes de la jugada era ${ply.evalBefore === null ? "desconocida" : (ply.evalBefore / 100).toFixed(2)}.`,
    `La mejor jugada empieza en ${ply.bestUci?.slice(0, 2) ?? "?"}.`,
    `La jugada correcta es ${bestSan}.`,
  ];

  const resetAttempt = () => {
    setFen(ply.fenBefore);
    setStatus("try");
    setAttempt(null);
    setHintLevel(0);
  };

  const handleMove = (from: Square, to: Square, promotion?: string) => {
    const instance = new Chess(fen);
    const piece = instance.get(from);
    if (piece?.type === "p" && (to[1] === "8" || to[1] === "1") && !promotion) {
      setPendingPromotion({ from, to });
      return;
    }
    try {
      const move = instance.move({ from, to, promotion });
      if (!move) return;
      setFen(move.after);
      if (move.lan === ply.bestUci) {
        setStatus("correct");
        setAttempt(move.san);
        playSound("check");
        void saveMistake({
          id: uid("mistake"),
          gamePgn: undefined,
          fenBefore: ply.fenBefore,
          playedUci: move.lan,
          bestUci: ply.bestUci ?? "",
          sanPlayed: move.san,
          sanBest: ply.bestSan ?? "",
          evalBefore: ply.evalBefore,
          evalAfter: ply.evalAfter,
          reason: explanation,
          createdAt: Date.now(),
        });
      } else {
        setStatus("wrong");
        setAttempt(move.san);
        playSound("error");
      }
    } catch {
      /* jugada ilegal */
    }
  };

  const next = () => {
    if (index + 1 >= plies.length) {
      onExit();
      return;
    }
    setIndex(index + 1);
    const nextPly = plies[index + 1];
    setFen(nextPly.fenBefore);
    setStatus("try");
    setAttempt(null);
    setHintLevel(0);
  };

  return (
    <div className="page">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">
            Aprende de tus errores · {index + 1} / {plies.length}
          </p>
          <h1 className="font-display text-2xl font-semibold">Encuentra la jugada correcta</h1>
        </div>
        <Button variant="ghost" size="sm" icon="x" onClick={onExit}>Salir</Button>
      </div>

      <div className="mx-auto grid max-w-5xl gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="mx-auto w-full max-w-[620px]">
          <Board
            fen={fen}
            onMove={(from, to) => handleMove(from, to)}
            lastMove={null}
            interactive={status === "try"}
            ariaLabel="Tablero de entrenamiento de errores"
          />
          <div className="mt-3 rounded-xl border border-line bg-surface-2 p-3 text-sm">
            <p className="font-semibold">
              {status === "try" && "Tu turno: busca la mejor jugada."}
              {status === "correct" && "Correcto. Has encontrado la jugada del motor."}
              {status === "wrong" && `${attempt ?? "Esa jugada"} no es la mejor opción. Inténtalo de nuevo.`}
              {status === "revealed" && `Solución: ${bestSan}.`}
            </p>
            <p className="mt-1 text-xs text-muted">
              {status === "revealed" ? explanation : "Piensa antes de mover. Puedes pedir pistas graduales."}
            </p>
          </div>
        </div>

        <aside className="space-y-3">
          <div className="card p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-muted">Posición</p>
            <p className="mt-1 text-sm font-semibold">{ply.san} fue la jugada de la partida.</p>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              La evaluación pasó de {ply.evalBefore === null ? "—" : (ply.evalBefore / 100).toFixed(2)} a{" "}
              {ply.evalAfter === null ? "—" : (ply.evalAfter / 100).toFixed(2)}. Pérdida estimada:{" "}
              {ply.lossCp === null ? "—" : `${ply.lossCp} cp`}.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <ClassificationBadge classification={ply.classification} />
              {ply.bestSan ? <span className="chip">Mejor: {ply.bestSan}</span> : null}
            </div>
          </div>

          <div className="card p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold">Pistas</p>
              <span className="text-xs text-muted">{hintLevel} / 3</span>
            </div>
            {hintLevel === 0 ? (
              <p className="mt-2 text-xs text-muted">Pide una pista si te atascas. Se revelan de forma gradual.</p>
            ) : (
              <ul className="mt-2 space-y-1.5 text-xs text-muted">
                {hints.slice(0, hintLevel).map((hint, hintIndex) => (
                  <li key={hintIndex} className="rounded-lg bg-surface-2 p-2">
                    {hint}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-3 grid gap-2">
              {hintLevel < 3 ? (
                <Button size="sm" icon="info" onClick={() => setHintLevel(hintLevel + 1)}>
                  Pedir pista
                </Button>
              ) : null}
              {status === "try" ? (
                <Button
                  size="sm"
                  variant="ghost"
                  icon="eye"
                  onClick={() => {
                    setStatus("revealed");
                    if (ply.bestUci) {
                      const instance = new Chess(ply.fenBefore);
                      const move = instance.move({
                        from: ply.bestUci.slice(0, 2) as Square,
                        to: ply.bestUci.slice(2, 4) as Square,
                        promotion: ply.bestUci.slice(4) || undefined,
                      });
                      if (move) setFen(move.after);
                    }
                  }}
                >
                  Ver solución
                </Button>
              ) : null}
              {status === "wrong" ? (
                <Button size="sm" icon="rotate" onClick={resetAttempt}>
                  Reintentar
                </Button>
              ) : null}
              {status === "correct" || status === "revealed" ? (
                <Button size="sm" variant="primary" icon="arrow-right" onClick={next}>
                  {index + 1 >= plies.length ? "Terminar" : "Siguiente error"}
                </Button>
              ) : null}
            </div>
          </div>

          <div className="card-soft p-4 text-xs leading-relaxed text-muted">
            <p>
              El error se guarda en tu historial local cuando aciertas. La explicación se genera a partir de la
              evaluación del motor y heurísticas simples, no de un análisis humano.
            </p>
          </div>
        </aside>
      </div>

      <Modal open={Boolean(pendingPromotion)} onClose={() => setPendingPromotion(null)} title="Elige la coronación">
        <div className="grid grid-cols-4 gap-2">
          {["q", "r", "b", "n"].map((piece) => (
            <button
              key={piece}
              type="button"
              onClick={() => {
                if (pendingPromotion) handleMove(pendingPromotion.from, pendingPromotion.to, piece);
                setPendingPromotion(null);
              }}
              className="rounded-xl border border-line bg-surface-2 p-2"
            >
              <img src={`/pieces/${chess.turn()}${piece.toUpperCase()}.svg`} alt="" className="aspect-square w-full" />
            </button>
          ))}
        </div>
      </Modal>
    </div>
  );
}
