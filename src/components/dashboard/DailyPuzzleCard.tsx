"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Chess } from "chess.js";
import { Board } from "@/components/board/Board";
import { Icon } from "@/components/ui/Icon";
import { Card } from "@/components/ui/Primitives";
import { useDbQuery } from "@/lib/hooks/useDbQuery";
import { useNow } from "@/lib/hooks/useNow";
import { listAttempts } from "@/lib/storage/db";
import { dailyStreak, isDailySolved, loadDailyPuzzle, type DailyPuzzle } from "@/lib/puzzles/daily";
import { cn } from "@/lib/utils";

/** Puzle diario de la portada: solo el tablero, la fecha y un botón. */
export function DailyPuzzleCard() {
  const { data: attempts } = useDbQuery(() => listAttempts(400), []);
  const [daily, setDaily] = useState<DailyPuzzle | null>(null);
  const now = useNow();
  const solved = attempts ? isDailySolved(attempts, now) : false;
  const streak = attempts ? dailyStreak(attempts, now) : 0;

  useEffect(() => {
    let active = true;
    void loadDailyPuzzle().then((value) => {
      if (active) setDaily(value);
    });
    return () => {
      active = false;
    };
  }, []);

  const puzzle = daily?.puzzle;
  // La vista previa se muestra desde el bando que mueve, como en la sesión.
  const previewOrientation = puzzle ? new Chess(puzzle.fen).turn() : "w";
  const today = new Intl.DateTimeFormat("es", { day: "numeric", month: "short" }).format(new Date(now));

  return (
    <Card className="texture-card p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-9 w-9 items-center justify-center rounded-xl"
            style={{ background: "color-mix(in srgb, var(--gold) 15%, transparent)", color: "var(--gold)" }}
          >
            <Icon name="calendar" size={18} />
          </span>
          <div>
            <p className="text-sm font-bold leading-tight">Puzle de hoy</p>
            <p className="text-xs text-muted tabular">{today}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {streak > 0 ? (
            <span className="chip border-gold/40 bg-gold/10 text-gold">
              <Icon name="flame" size={13} />
              <span className="tabular">{streak}</span>
            </span>
          ) : null}
          {puzzle ? <span className="chip tabular">{puzzle.rating}</span> : null}
        </div>
      </div>

      <div className="mt-4 flex items-center gap-4">
        <div className="board-frame shrink-0 !p-1" style={{ width: 168 }}>
          <Board
            fen={puzzle?.fen ?? "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"}
            orientation={previewOrientation}
            interactive={false}
            showCoordinates={false}
            ariaLabel="Vista previa del puzle del día"
            className={cn("w-full transition-opacity", !puzzle && "opacity-40")}
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-3 self-stretch py-1">
          {solved ? (
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-success/15 text-success animate-pop self-start">
              <Icon name="check" size={17} />
            </span>
          ) : (
            <span
              className="flex h-9 w-9 items-center justify-center rounded-full self-start"
              style={{ background: "color-mix(in srgb, var(--c-puzzle) 15%, transparent)", color: "var(--c-puzzle)" }}
            >
              <Icon name="puzzle" size={17} />
            </span>
          )}
          <p className="text-sm font-semibold leading-snug">
            {solved ? "Resuelto. ¡Vuelve mañana!" : "Encuentra la mejor jugada."}
          </p>
          <Link
            href="/entrenar/puzles/dia"
            className={cn("btn mt-auto w-full", solved ? "" : "btn-primary")}
            aria-label="Resolver el ejercicio diario"
          >
            {solved ? "Jugar otra vez" : "Resolver"}
          </Link>
        </div>
      </div>
    </Card>
  );
}
