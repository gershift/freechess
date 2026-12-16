"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Chess, type Color, type Square } from "chess.js";
import { Board } from "@/components/board/Board";
import { Button } from "@/components/ui/Button";
import { Badge, Card } from "@/components/ui/Primitives";
import { Icon } from "@/components/ui/Icon";
import { useSettings } from "@/lib/hooks/useSettings";
import { useDbQuery } from "@/lib/hooks/useDbQuery";
import { getSrsItem, upsertSrsItem, recordActivity } from "@/lib/storage/db";
import { scheduleReview, srsStatusLabel } from "@/lib/srs/scheduler";
import { playSound } from "@/lib/audio";
import { formatMinutes } from "@/lib/utils";
import type { OpeningLine } from "@/lib/openings/data";

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

export function OpeningPractice({ line }: { line: OpeningLine }) {
  const router = useRouter();
  const { settings } = useSettings();
  const [side, setSide] = useState<Color>(line.color === "b" ? "b" : "w");
  const [fen, setFen] = useState(START_FEN);
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState<"idle" | "playing" | "wrong" | "done">("idle");
  const [mistakes, setMistakes] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [showIdea, setShowIdea] = useState(false);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: Square; to: Square } | null>(null);
  const startedAt = useRef(0);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const fenBeforeAttempt = useRef(START_FEN);
  const { data: srs } = useDbQuery(() => getSrsItem(`opening:${line.id}`), [line.id]);

  const moveColor = (moveIndex: number): Color => (moveIndex % 2 === 0 ? "w" : "b");
  const userTurn = index < line.moves.length && moveColor(index) === side;
  const progress = Math.round((index / Math.max(1, line.moves.length)) * 100);

  const completeLine = useCallback((nextAttempts: number, nextMistakes: number) => {
    setStatus("done");
    playSound("end", settings.volume);
    const correct = nextMistakes === 0;
    void getSrsItem(`opening:${line.id}`).then((item) =>
      upsertSrsItem(
        scheduleReview(item, `opening:${line.id}`, "opening", line.id, correct ? "correct" : "wrong"),
      ),
    );
    void recordActivity({
      type: "opening",
      refId: line.id,
      label: `Apertura practicada · ${line.name}`,
      durationSec: Math.round((Date.now() - startedAt.current) / 1000),
      at: Date.now(),
      meta: { mistakes: nextMistakes, attempts: nextAttempts },
    });
  }, [line.id, line.name, settings.volume]);

  useEffect(() => {
    if (status !== "playing") return;
    const id = window.setInterval(() => setSessionSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(id);
  }, [status]);

  useEffect(() => {
    if (status !== "playing" || index >= line.moves.length) return;
    if (moveColor(index) === side) return;
    const timer = window.setTimeout(() => {
      const chess = new Chess(fen);
      try {
        const move = chess.move(line.moves[index]);
        if (move) {
          setFen(move.after);
          setLastMove({ from: move.from, to: move.to });
          const nextIndex = index + 1;
          setIndex(nextIndex);
          playSound("move", settings.volume);
          if (nextIndex >= line.moves.length) completeLine(attempts, mistakes);
        }
      } catch {
        /* La línea está validada; no debería fallar. */
      }
    }, 480);
    return () => window.clearTimeout(timer);
  }, [status, index, fen, line.moves, side, settings.volume, attempts, mistakes, completeLine]);


  const start = (color: Color) => {
    setSide(color);
    setFen(START_FEN);
    setIndex(0);
    setStatus("playing");
    setMistakes(0);
    setAttempts(0);
    setMessage(null);
    setLastMove(null);
    fenBeforeAttempt.current = START_FEN;
    startedAt.current = Date.now();
    setSessionSeconds(0);
  };

  const handleMove = (from: Square, to: Square, promotion?: string) => {
    if (status !== "playing" || pendingPromotion) return;
    const chess = new Chess(fen);
    const piece = chess.get(from);
    if (piece?.type === "p" && (to[1] === "8" || to[1] === "1") && !promotion) {
      setPendingPromotion({ from, to });
      return;
    }
    let move;
    try {
      move = chess.move({ from, to, promotion });
    } catch {
      return;
    }
    if (!move) return;
    setAttempts((value) => value + 1);
    if (move.san === line.moves[index]) {
      setFen(move.after);
      setLastMove({ from: move.from, to: move.to });
      fenBeforeAttempt.current = move.after;
      const nextIndex = index + 1;
      setIndex(nextIndex);
      setMessage(null);
      playSound("move", settings.volume);
      if (nextIndex >= line.moves.length) completeLine(attempts + 1, mistakes);
    } else {
      setFen(move.after);
      setLastMove({ from: move.from, to: move.to });
      setMistakes((value) => value + 1);
      setStatus("wrong");
      setMessage(`Esa jugada no sigue la línea. La idea es ${line.moves[index]}.`);
      playSound("error", settings.volume);
    }
  };

  const retry = () => {
    setFen(fenBeforeAttempt.current);
    setStatus("playing");
    setMessage(null);
  };

  const reset = () => {
    setFen(START_FEN);
    setIndex(0);
    setStatus("idle");
    setMistakes(0);
    setAttempts(0);
    setMessage(null);
    setLastMove(null);
  };

  const statusText = srsStatusLabel(srs ?? undefined);
  const correctMoves = Math.max(0, attempts - mistakes);

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="mx-auto w-full max-w-[640px]">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {line.moves.map((san, moveIndex) => (
              <button
                key={`${san}-${moveIndex}`}
                type="button"
                onClick={() => {
                  if (status !== "playing") return;
                  const chess = new Chess(START_FEN);
                  for (let i = 0; i < moveIndex; i++) chess.move(line.moves[i]);
                  setFen(chess.fen());
                  setIndex(moveIndex);
                }}
                className={`rounded-md px-1.5 py-0.5 text-xs font-semibold ${
                  moveIndex === index
                    ? "bg-accent text-bg"
                    : moveIndex < index
                      ? "text-ink"
                      : "text-muted"
                }`}
              >
                {san}
              </button>
            ))}
          </div>
          <span className="shrink-0 text-xs text-muted tabular">{index}/{line.moves.length}</span>
        </div>

        <Board
          fen={fen}
          orientation={side}
          onMove={(from, to) => handleMove(from, to)}
          lastMove={lastMove}
          interactive={status === "playing"}
          showCoordinates={settings.showCoordinates}
          animations={settings.animations}
          ariaLabel="Tablero de práctica de apertura"
        />

        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-3">
          <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${progress}%` }} />
        </div>

        <div className="mt-3 rounded-xl border border-line bg-surface-2 p-3 text-sm">
          {status === "idle" ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-muted">Elige el bando que quieres practicar.</p>
              <div className="flex gap-2">
                <Button size="sm" variant="primary" icon="play" onClick={() => start("w")}>
                  Blancas
                </Button>
                <Button size="sm" variant="primary" icon="play" onClick={() => start("b")}>
                  Negras
                </Button>
              </div>
            </div>
          ) : null}
          {status === "playing" ? (
            <p>
              {userTurn ? "Tu turno: juega la jugada de la línea." : "El rival responde con la línea de estudio."}
            </p>
          ) : null}
          {status === "wrong" ? (
            <div className="space-y-2">
              <p className="font-semibold text-danger">{message}</p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" icon="rotate" onClick={retry}>Reintentar</Button>
                <Button size="sm" variant="ghost" icon="analysis" onClick={() => router.push(`/analizar?fen=${encodeURIComponent(fen)}`)}>
                  Analizar desviación
                </Button>
                <Button size="sm" variant="ghost" icon="play" onClick={() => router.push(`/jugar/motor?fen=${encodeURIComponent(fen)}`)}>
                  Jugar desde aquí
                </Button>
              </div>
            </div>
          ) : null}
          {status === "done" ? (
            <div className="space-y-2">
              <p className="font-semibold text-accent">Fin de la teoría. Has completado la línea.</p>
              <p className="text-xs text-muted">
                Aciertos: {correctMoves}/{attempts}. {mistakes === 0 ? "Sin errores: la línea queda programada para repaso." : "Repásala de nuevo para consolidarla."}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" icon="rotate" onClick={reset}>Repetir</Button>
                <Button size="sm" variant="primary" icon="play" onClick={() => router.push(`/jugar/motor?fen=${encodeURIComponent(fen)}`)}>
                  Continuar con el motor
                </Button>
              </div>
            </div>
          ) : null}
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
          <span>Práctica: {formatMinutes(sessionSeconds)}</span>
          <span>·</span>
          <span>Aciertos {correctMoves}/{attempts}</span>
          {srs ? <Badge>{statusText}</Badge> : null}
        </div>
      </div>

      <aside className="space-y-3">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold">Plan de la posición</p>
            <Button size="sm" variant="ghost" icon={showIdea ? "eye-off" : "eye"} onClick={() => setShowIdea((value) => !value)}>
              {showIdea ? "Ocultar" : "Ver idea"}
            </Button>
          </div>
          {showIdea ? (
            <div className="mt-2 space-y-2 text-sm leading-relaxed text-muted">
              <p>{line.plan}</p>
              <ul className="list-disc space-y-1 pl-4">
                {line.ideas.map((idea) => (
                  <li key={idea}>{idea}</li>
                ))}
              </ul>
              {line.trap ? (
                <p className="rounded-lg bg-warning/10 p-2 text-xs text-warning">
                  <b>Trampa:</b> {line.trap}
                </p>
              ) : null}
            </div>
          ) : (
            <p className="mt-2 text-xs text-muted">
              Estudia primero la idea y luego practica. Memorizar sin entender se olvida pronto.
            </p>
          )}
        </Card>

        <Card className="p-4">
          <p className="text-sm font-bold">Repaso espaciado</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Cada línea se repasa según tu rendimiento. Si aciertas, el intervalo crece; si fallas, vuelve a empezar.
          </p>
          {srs ? (
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <span className="text-muted">Estado</span>
              <span className="font-semibold">{statusText}</span>
              <span className="text-muted">Intervalo</span>
              <span className="font-semibold tabular">{srs.intervalDays} día(s)</span>
              <span className="text-muted">Repeticiones</span>
              <span className="font-semibold tabular">{srs.repetitions}</span>
            </div>
          ) : (
            <p className="mt-2 text-xs text-muted">Aún no has practicado esta línea.</p>
          )}
        </Card>

        <Card className="p-4 text-xs leading-relaxed text-muted">
          <p className="flex items-center gap-1.5 font-semibold text-ink">
            <Icon name="info" size={14} /> Sobre los datos
          </p>
          <p className="mt-1">
            Las líneas son un repertorio semilla curado. No se muestran frecuencias ni resultados de una base de
            partidas porque FreeChess no incluye una.
          </p>
        </Card>
      </aside>
    </div>
  );
}
