"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Chess, type Color, type Square } from "chess.js";
import { Board } from "@/components/board/Board";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Icon } from "@/components/ui/Icon";
import { Select } from "@/components/ui/Controls";
import { Badge, Card } from "@/components/ui/Primitives";
import { useSettings } from "@/lib/hooks/useSettings";
import { useDbQuery } from "@/lib/hooks/useDbQuery";
import { PUZZLES, puzzleHints, type PuzzleData } from "@/lib/puzzles/data";
import { loadDailyPuzzle, dateKeyFor } from "@/lib/puzzles/daily";
import { selectPuzzles } from "@/lib/puzzles/session";
import { listAttempts, recordAttempt, recordActivity, upsertSrsItem, getSrsItem } from "@/lib/storage/db";
import { scheduleReview } from "@/lib/srs/scheduler";
import { playSound } from "@/lib/audio";
import { formatClock, formatMinutes } from "@/lib/utils";
import type { PuzzleMode } from "@/lib/types";

const DATE_FMT = new Intl.DateTimeFormat("es", { weekday: "long", day: "numeric", month: "long" });

const MODES: { id: PuzzleMode; label: string; icon: "puzzle" | "flame" | "clock" | "rotate" | "target" }[] = [
  { id: "normal", label: "Entrenamiento", icon: "puzzle" },
  { id: "streak", label: "Racha", icon: "flame" },
  { id: "storm", label: "Contrarreloj", icon: "clock" },
  { id: "woodpecker", label: "Woodpecker", icon: "rotate" },
  { id: "review", label: "Repasar errores", icon: "target" },
];

const THEMES = Array.from(new Set(PUZZLES.flatMap((puzzle) => puzzle.themes))).sort();
const RATINGS = [
  { value: "", label: "Todas" },
  { value: "600-1000", label: "600–1000" },
  { value: "1000-1400", label: "1000–1400" },
  { value: "1400-1800", label: "1400–1800" },
  { value: "1800-2400", label: "1800+" },
];

interface SessionConfig {
  mode: PuzzleMode;
  theme: string;
  rating: string;
}

function formatDate(now: number): string {
  const text = DATE_FMT.format(new Date(now));
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function PuzzleSession({ daily = false }: { daily?: boolean }) {
  const router = useRouter();
  const { settings } = useSettings();
  const { data: attempts } = useDbQuery(() => listAttempts(300), []);
  const [stage, setStage] = useState<"setup" | "playing" | "results">("setup");
  const [config, setConfig] = useState<SessionConfig>({ mode: "normal", theme: "", rating: "" });
  const [queue, setQueue] = useState<PuzzleData[]>([]);
  const [dailyPuzzle, setDailyPuzzle] = useState<PuzzleData | null>(null);
  const [index, setIndex] = useState(0);
  const [fen, setFen] = useState(PUZZLES[0]?.fen ?? "");
  const [step, setStep] = useState(0);
  /** Orientación fija del puzle: el bando que mueve al inicio. Nunca se voltea. */
  const [orientation, setOrientation] = useState<Color>("w");
  const [status, setStatus] = useState<"try" | "correct" | "wrong" | "solved">("try");
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [failedMove, setFailedMove] = useState<{ from: Square; to: Square } | null>(null);
  const [hintLevel, setHintLevel] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [solved, setSolved] = useState(0);
  const [failed, setFailed] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [stormRemaining, setStormRemaining] = useState(180);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: Square; to: Square } | null>(null);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [lastMessage, setLastMessage] = useState<string | null>(null);
  const startedAt = useRef(0);
  const puzzleStartedAt = useRef(0);
  const nextTimer = useRef<number | null>(null);

  const puzzle = queue[index];
  const isDaily = daily || config.mode === "daily";
  const themeOptions = useMemo(
    () => [{ value: "", label: "Todos los temas" }, ...THEMES.map((theme) => ({ value: theme, label: theme }))],
    [],
  );

  const reviewPuzzles = useMemo(() => {
    if (!attempts) return [];
    const failedIds = [...new Set(attempts.filter((attempt) => attempt.result === "wrong").map((attempt) => attempt.puzzleId))];
    return failedIds.map((id) => PUZZLES.find((item) => item.id === id)).filter(Boolean) as PuzzleData[];
  }, [attempts]);

  useEffect(() => {
    return () => {
      if (nextTimer.current) window.clearTimeout(nextTimer.current);
    };
  }, []);

  useEffect(() => {
    if (stage !== "playing") return;
    const id = window.setInterval(() => setSessionSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(id);
  }, [stage]);

  useEffect(() => {
    if (stage !== "playing" || config.mode !== "storm") return;
    if (stormRemaining <= 0) {
      endSession();
      return;
    }
    const id = window.setInterval(() => setStormRemaining((value) => value - 1), 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- endSession se define abajo y no debe reprogramar el timer
  }, [stage, config.mode, stormRemaining]);

  const loadPuzzle = (next: PuzzleData) => {
    setFen(next.fen);
    puzzleStartedAt.current = Date.now();
    setStep(0);
    setStatus("try");
    setHintLevel(0);
    setHintsUsed(0);
    setLastMove(null);
    setFailedMove(null);
    setOrientation(new Chess(next.fen).turn());
  };

  useEffect(() => {
    if (!daily) return;
    let active = true;
    void loadDailyPuzzle().then((value) => {
      if (!active) return;
      setDailyPuzzle(value.puzzle);
    });
    return () => {
      active = false;
    };
  }, [daily]);

  const start = () => {
    let list: PuzzleData[];
    if (daily) {
      if (!dailyPuzzle) return;
      setConfig((prev) => ({ ...prev, mode: "daily" }));
      list = [dailyPuzzle];
    } else if (config.mode === "review") list = reviewPuzzles.slice(0, 12);
    else {
      const [min, max] = config.rating ? config.rating.split("-").map(Number) : [undefined, undefined];
      list = selectPuzzles(PUZZLES, {
        mode: config.mode,
        theme: config.theme || undefined,
        ratingMin: min,
        ratingMax: max,
      });
    }
    if (config.mode === "woodpecker" && list.length) list = [...list, ...list];
    if (!list.length) {
      setLastMessage(
        config.mode === "review"
          ? "No tienes puzles fallados todavía."
          : "No hay puzles con esos filtros.",
      );
      return;
    }
    setQueue(list);
    setIndex(0);
    setSolved(0);
    setFailed(0);
    setStreak(0);
    setBestStreak(0);
    setSessionSeconds(0);
    setStormRemaining(180);
    startedAt.current = Date.now();
    setStage("playing");
    loadPuzzle(list[0]);
  };

  const record = (result: "correct" | "wrong") => {
    if (!puzzle) return;
    void recordAttempt({
      puzzleId: puzzle.id,
      result,
      hintsUsed,
      durationMs: Date.now() - puzzleStartedAt.current,
      at: Date.now(),
      mode: config.mode,
    });
  };

  const finishPuzzle = () => {
    if (!puzzle) return;
    record("correct");
    setSolved((value) => value + 1);
    setStreak((value) => {
      const nextValue = value + 1;
      setBestStreak((best) => Math.max(best, nextValue));
      return nextValue;
    });
    setStatus("solved");
    playSound("success", settings.volume);
    nextTimer.current = window.setTimeout(() => nextPuzzle(), 1100);
  };

  const failPuzzle = () => {
    record("wrong");
    setFailed((value) => value + 1);
    setStreak(0);
    setStatus("wrong");
    playSound("error", settings.volume);
    void getSrsItem(`puzzle:${puzzle?.id}`).then((item) => {
      if (!puzzle) return;
      return upsertSrsItem(scheduleReview(item, `puzzle:${puzzle.id}`, "puzzle", puzzle.id, "wrong"));
    });
  };

  const nextPuzzle = () => {
    if (index + 1 >= queue.length) {
      endSession();
      return;
    }
    const nextIndex = index + 1;
    setIndex(nextIndex);
    loadPuzzle(queue[nextIndex]);
  };

  /** Muestra la solución completa y avanza (el fallo ya quedó registrado). */
  const showSolution = () => {
    if (!puzzle) return;
    setStatus("solved");
    const moves = puzzle.solution.slice(step);
    moves.forEach((uci, i) => {
      window.setTimeout(() => {
        const instance = new Chess(fenRef.current);
        try {
          const move = instance.move({
            from: uci.slice(0, 2) as Square,
            to: uci.slice(2, 4) as Square,
            promotion: uci.slice(4) || undefined,
          });
          fenRef.current = move.after;
          setFen(move.after);
          setLastMove({ from: move.from, to: move.to });
          playSound(move.captured ? "capture" : "move", settings.volume);
        } catch {
          /* La solución está validada. */
        }
        if (i === moves.length - 1) {
          window.setTimeout(() => nextPuzzle(), 900);
        }
      }, 420 * (i + 1));
    });
  };

  const fenRef = useRef("");
  useEffect(() => {
    fenRef.current = fen;
  }, [fen]);

  function endSession() {
    setStage("results");
    void recordActivity({
      type: "puzzle",
      label: isDaily ? `Ejercicio diario · ${dateKeyFor()}` : `Sesión de puzles · ${config.mode}`,
      durationSec: Math.round((Date.now() - startedAt.current) / 1000),
      at: Date.now(),
      meta: { solved, failed, mode: daily ? "daily" : config.mode },
    });
  }

  const handleMove = (from: Square, to: Square, promotion?: string) => {
    if (!puzzle || status === "solved" || status === "wrong" || pendingPromotion) return;
    const instance = new Chess(fen);
    const piece = instance.get(from);
    if (piece?.type === "p" && (to[1] === "8" || to[1] === "1") && !promotion) {
      setPendingPromotion({ from, to });
      return;
    }
    let move;
    try {
      move = instance.move({ from, to, promotion });
    } catch {
      return;
    }
    if (!move) return;
    const expected = puzzle.solution[step];
    if (move.lan === expected) {
      setFen(move.after);
      setLastMove({ from: move.from, to: move.to });
      playSound(move.captured ? "capture" : "move", settings.volume);
      if (step === puzzle.solution.length - 1) {
        finishPuzzle();
        return;
      }
      const reply = puzzle.solution[step + 1];
      const replyChess = new Chess(move.after);
      try {
        const replyMove = replyChess.move({
          from: reply.slice(0, 2) as Square,
          to: reply.slice(2, 4) as Square,
          promotion: reply.slice(4) || undefined,
        });
        if (replyMove) {
          window.setTimeout(() => {
            setFen(replyMove.after);
            setStep((value) => value + 2);
            setLastMove({ from: replyMove.from, to: replyMove.to });
            playSound(replyMove.captured ? "capture" : "move", settings.volume);
          }, 500);
        }
      } catch {
        /* La solución está validada; no debería ocurrir. */
      }
    } else {
      // Jugada incorrecta: se rechaza (la pieza vuelve a su casilla), destello
      // rojo en el tablero y vibración, como en chess.com.
      setFailedMove({ from, to });
      window.setTimeout(() => setFailedMove(null), 500);
      failPuzzle();
    }
  };

  const retry = () => {
    if (!puzzle) return;
    setFen(puzzle.fen);
    setStep(0);
    setStatus("try");
    setHintLevel(0);
    setLastMove(null);
    setFailedMove(null);
    puzzleStartedAt.current = Date.now();
  };

  const hints = puzzle ? puzzleHints(puzzle) : [];
  const sessionPuzzles = queue.length;

  if (stage === "results") {
    return (
      <div className="page">
        <div className="mx-auto max-w-xl space-y-4">
          <Card className="p-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-success/15 text-success">
              <Icon name={isDaily ? "calendar" : "trophy"} size={28} />
            </div>
            <h1 className="mt-3 font-display text-2xl font-semibold">
              {isDaily ? "Ejercicio completado" : "Sesión completada"}
            </h1>
            <div className="mt-5 grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-surface-2 p-3">
                <p className="tabular text-2xl font-bold">{solved}</p>
                <p className="text-[0.65rem] uppercase tracking-wide text-muted">Resueltos</p>
              </div>
              <div className="rounded-xl bg-surface-2 p-3">
                <p className="tabular text-2xl font-bold">{failed}</p>
                <p className="text-[0.65rem] uppercase tracking-wide text-muted">Fallos</p>
              </div>
              <div className="rounded-xl bg-surface-2 p-3">
                <p className="tabular text-2xl font-bold">{bestStreak}</p>
                <p className="text-[0.65rem] uppercase tracking-wide text-muted">Mejor racha</p>
              </div>
            </div>
            <p className="mt-4 text-xs text-muted">{formatMinutes(sessionSeconds)}</p>
            <div className="mt-5 grid gap-2">
              {isDaily ? (
                <>
                  <Button variant="primary" icon="home" onClick={() => router.push("/")}>
                    Volver al inicio
                  </Button>
                  <Button variant="ghost" icon="puzzle" onClick={() => router.push("/entrenar/puzles")}>
                    Más puzles
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="primary" icon="rotate" onClick={() => { setStage("setup"); setQueue([]); }}>
                    Nueva sesión
                  </Button>
                  <Button variant="ghost" icon="chart" onClick={() => router.push("/progreso")}>
                    Ver progreso
                  </Button>
                </>
              )}
            </div>
          </Card>
        </div>
      </div>
    );
  }

  if (stage === "playing" && puzzle) {
    const turnNow = new Chess(fen).turn();
    const statusLabel =
      status === "solved" || status === "correct"
        ? "¡Correcto!"
        : status === "wrong"
          ? "Incorrecto"
          : turnNow === orientation
            ? "Tu turno"
            : "Respondiendo…";
    const statusTone =
      status === "solved" || status === "correct" ? "success" : status === "wrong" ? "danger" : "try";

    return (
      <div className="page">
        {/* Encabezado compacto */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {config.mode === "storm" ? (
              <Badge tone="warning" className="tabular">
                <Icon name="clock" size={13} /> {formatClock(stormRemaining)}
              </Badge>
            ) : null}
            {!isDaily ? (
              <span className="text-xs font-bold uppercase tracking-[0.12em] text-muted tabular">
                {index + 1} / {sessionPuzzles}
              </span>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <Badge tone="accent" className="tabular">
              <Icon name="flame" size={13} /> {streak}
            </Badge>
            <Badge className="tabular">{puzzle.rating}</Badge>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
          {/* Tablero como protagonista */}
          <div className="mx-auto w-full max-w-[560px]">
            <div className="relative">
              <Board
                fen={fen}
                orientation={orientation}
                onMove={(from, to) => handleMove(from, to)}
                interactive={status === "try"}
                lastMove={lastMove}
                failedMove={failedMove}
                showCoordinates={settings.showCoordinates}
                animations={settings.animations}
                ariaLabel="Tablero de puzle"
              />
              {status !== "try" ? (
                <div
                  className="pointer-events-none absolute inset-x-0 top-2 mx-auto flex w-fit items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold shadow-lg"
                  role="status"
                  aria-live="polite"
                  style={
                    statusTone === "success"
                      ? { background: "color-mix(in srgb, var(--success) 88%, transparent)", color: "#0a3d20" }
                      : { background: "color-mix(in srgb, var(--danger) 88%, transparent)", color: "#420d0d" }
                  }
                >
                  <Icon name={statusTone === "success" ? "check" : "x"} size={14} />
                  {statusLabel}
                </div>
              ) : null}
            </div>
            <p className="mt-2 text-center text-xs font-semibold text-muted" aria-hidden="true">
              {status === "try"
                ? turnNow === orientation
                  ? "Tu turno"
                  : "Respondiendo…"
                : `juegan ${turnNow === "w" ? "blancas" : "negras"}`}
            </p>
          </div>

          {/* Panel lateral mínimo */}
          <aside className="space-y-3">
            <Card className="p-4">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="tabular text-xl font-bold">{solved}</p>
                  <p className="text-[0.625rem] font-bold uppercase tracking-wide text-muted">Resueltos</p>
                </div>
                <div>
                  <p className="tabular text-xl font-bold">{failed}</p>
                  <p className="text-[0.625rem] font-bold uppercase tracking-wide text-muted">Fallos</p>
                </div>
                <div>
                  <p className="tabular text-xl font-bold">{streak}</p>
                  <p className="text-[0.625rem] font-bold uppercase tracking-wide text-muted">Racha</p>
                </div>
              </div>
              <div className="mt-3 grid gap-2">
                {hintLevel < hints.length && status !== "solved" ? (
                  <Button size="sm" icon="info" onClick={() => {
                    setHintLevel((value) => value + 1);
                    setHintsUsed((value) => value + 1);
                  }}>
                    Pista
                  </Button>
                ) : null}
                {status === "wrong" ? (
                  <>
                    <Button size="sm" variant="primary" icon="rotate" onClick={retry}>
                      Reintentar
                    </Button>
                    <Button size="sm" variant="ghost" icon="eye" onClick={showSolution}>
                      Ver solución
                    </Button>
                    {!isDaily ? (
                      <Button size="sm" variant="ghost" icon="arrow-right" onClick={nextPuzzle}>
                        Siguiente puzle
                      </Button>
                    ) : null}
                  </>
                ) : null}
              </div>
              {hintLevel > 0 ? (
                <div className="mt-3 space-y-1.5 text-xs text-muted">
                  {hints.slice(0, hintLevel).map((hint) => (
                    <p key={hint.level} className="rounded-lg bg-surface-2 p-2">
                      <span className="font-semibold text-ink">{hint.title}: </span>
                      {hint.text}
                    </p>
                  ))}
                </div>
              ) : null}
            </Card>

            <Button size="sm" variant="ghost" className="w-full" icon="x" onClick={endSession}>
              Terminar
            </Button>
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
                <img src={`/pieces/${new Chess(fen).turn()}${piece.toUpperCase()}.svg`} alt="" className="aspect-square w-full" />
              </button>
            ))}
          </div>
        </Modal>
      </div>
    );
  }

  /* ── Configuración ── */
  return (
    <div className="page space-y-4">
      {daily ? (
        <Card className="relative overflow-hidden p-5">
          <div className="absolute -right-10 -top-12 h-36 w-36 rounded-full bg-gold/10 blur-3xl" />
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-muted">
                <Icon name="calendar" size={14} className="text-gold" />
                Puzle de hoy
              </p>
              <h1 className="mt-1 font-display text-xl font-semibold">{formatDate(Date.now())}</h1>
              {dailyPuzzle ? (
                <p className="mt-2 text-sm font-semibold text-muted tabular">
                  Dificultad {dailyPuzzle.rating}
                </p>
              ) : (
                <div className="mt-2 flex items-center gap-2 text-sm text-muted">
                  <span className="skeleton h-5 w-16" />
                </div>
              )}
            </div>
            <Button variant="primary" icon="play" onClick={start} disabled={!dailyPuzzle}>
              Jugar
            </Button>
          </div>
        </Card>
      ) : (
        <>
          <div>
            <h1 className="page-title">Puzles</h1>
          </div>

          {lastMessage ? <Card className="border-warning/40 p-3 text-sm text-warning">{lastMessage}</Card> : null}

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {MODES.map((mode) => {
              const active = config.mode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setConfig((prev) => ({ ...prev, mode: mode.id }))}
                  className={`card card-hover flex flex-col items-center gap-2 px-3 py-4 text-center ${
                    active ? "border-[color-mix(in_srgb,var(--c-puzzle)_60%,var(--line))] bg-[color-mix(in_srgb,var(--c-puzzle)_12%,transparent)]" : ""
                  }`}
                >
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-xl"
                    style={{
                      background: "color-mix(in srgb, var(--c-puzzle) 15%, transparent)",
                      color: "var(--c-puzzle)",
                    }}
                  >
                    <Icon name={mode.icon} size={20} />
                  </span>
                  <span className="text-sm font-bold leading-tight">{mode.label}</span>
                </button>
              );
            })}
          </div>

          <Card className="p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Select
                label="Tema"
                value={config.theme}
                onChange={(theme) => setConfig((prev) => ({ ...prev, theme }))}
                options={themeOptions}
              />
              <Select
                label="Dificultad"
                value={config.rating}
                onChange={(rating) => setConfig((prev) => ({ ...prev, rating }))}
                options={RATINGS}
              />
            </div>
            <div className="mt-4 flex items-center justify-between gap-3">
              <span className="text-xs text-muted tabular">
                {config.mode === "review" ? `${reviewPuzzles.length} disponibles` : ""}
              </span>
              <Button variant="primary" icon="play" onClick={start}>
                Empezar
              </Button>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
