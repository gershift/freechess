"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Chess, type Color, type Move, type Square } from "chess.js";
import { Board } from "@/components/board/Board";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Icon } from "@/components/ui/Icon";
import { useGame } from "@/lib/hooks/useGame";
import { useSettings } from "@/lib/hooks/useSettings";
import { Avatar } from "@/components/profile/Avatar";
import { OverflowMenu } from "@/components/ui/Menu";
import { materialBalance } from "@/lib/chess/adapter";
import { resultLabel, timeControlLabel } from "@/lib/chess/notation";
import { createGameRecord, pgnFromChess } from "@/lib/games";
import { upsertGame } from "@/lib/storage/db";
import { recordActivity } from "@/lib/storage/db";
import { downloadText, formatClock } from "@/lib/utils";
import { engineLevel } from "@/lib/engine/levels";
import type { GameResult } from "@/lib/types";

interface GameScreenProps {
  mode: "engine" | "local";
  playerColor: Color;
  engineSkillLevel: number;
  timeControl?: string;
  initialFen?: string;
  initialMoves?: Move[];
  onExit?: () => void;
}

function PlayerBar({
  name,
  color,
  remaining,
  active,
  low,
  material,
  showClock,
  avatar,
  bot,
}: {
  name: string;
  color: Color;
  remaining?: number;
  active: boolean;
  low?: boolean;
  material: number;
  showClock: boolean;
  avatar?: string | null;
  bot?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between rounded-xl border px-3 py-2 transition-colors ${
        active ? "border-accent/40 bg-accent-soft" : "border-line bg-surface-2"
      }`}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        {bot ? (
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
            style={{ background: "color-mix(in srgb, var(--c-play) 16%, var(--surface-2))" }}
            aria-hidden="true"
          >
            <img src={`/pieces/${color === "w" ? "w" : "b"}N.svg`} alt="" className="h-5 w-5" />
          </span>
        ) : avatar ? (
          <Avatar src={avatar} name={name} size={30} />
        ) : (
          <span
            className={`h-2.5 w-2.5 shrink-0 rounded-full ${
              color === "w" ? "bg-white" : "bg-ink"
            } ring-1 ring-black/30`}
            aria-hidden="true"
          />
        )}
        <span className="truncate text-sm font-semibold">{name}</span>
        {material > 0 ? (
          <span className="chip py-0 text-[0.65rem] text-accent">+{material}</span>
        ) : null}
      </div>
      {showClock && typeof remaining === "number" ? (
        <span
          className={`tabular rounded-lg px-2 py-1 text-sm font-bold ${
            low ? "bg-danger/15 text-danger" : active ? "text-accent" : "text-muted"
          }`}
        >
          {formatClock(remaining)}
        </span>
      ) : null}
    </div>
  );
}

export function GameScreen({
  mode,
  playerColor,
  engineSkillLevel,
  timeControl,
  initialFen,
  initialMoves,
  onExit,
}: GameScreenProps) {
  const router = useRouter();
  const { settings } = useSettings();
  const [resignOpen, setResignOpen] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [savedPgn, setSavedPgn] = useState<string>("");
  const startedAt = useRef(0);
  useEffect(() => { startedAt.current = Date.now(); }, []);

  const game = useGame({
    mode,
    playerColor,
    engineSkillLevel,
    timeControl,
    initialFen,
    initialMoves,
    sound: settings.sound,
    volume: settings.volume,
    onGameEnd: ({ pgn, result, moves }) => {
      const record = createGameRecord({
        mode,
        pgn,
        result,
        playerColor: mode === "engine" ? playerColor : undefined,
        engineLevel: mode === "engine" ? engineSkillLevel : undefined,
        timeControl,
        initialFen,
        movesCount: moves,
      });
      setSavedId(record.id);
      setSavedPgn(pgn);
      void upsertGame(record);
      void recordActivity({
        type: "game",
        refId: record.id,
        label: mode === "engine" ? `Partida contra el motor (${engineLevel(engineSkillLevel).label})` : "Partida local",
        durationSec: Math.round((Date.now() - startedAt.current) / 1000),
        at: Date.now(),
        meta: { result },
      });
    },
  });

  const balance = useMemo(() => materialBalance(game.fen), [game.fen]);
  const whiteMaterial = Math.max(0, balance);
  const blackMaterial = Math.max(0, -balance);
  const showClock = Boolean(timeControl);
  const playerIsWhite = playerColor === "w";
  const opponentName = mode === "engine" ? "Motor · Stockfish 19" : playerIsWhite ? "Negras" : "Blancas";
  const playerName = mode === "engine" ? settings.profileName : playerIsWhite ? "Blancas" : "Negras";

  const saveAndAnalyze = async () => {
    const pgn = pgnFromChess(game.chess, game.result, mode === "engine" ? playerColor : undefined);
    const record = createGameRecord({
      mode,
      pgn,
      result: game.result,
      playerColor: mode === "engine" ? playerColor : undefined,
      engineLevel: mode === "engine" ? engineSkillLevel : undefined,
      timeControl,
      initialFen,
      movesCount: game.moves.length,
    });
    await upsertGame(record);
    router.push(`/analizar?game=${record.id}`);
  };

  const downloadPgn = () => {
    const pgn = pgnFromChess(game.chess, game.result, mode === "engine" ? playerColor : undefined);
    downloadText(`freechess-${new Date().toISOString().slice(0, 10)}.pgn`, pgn, "application/x-chess-pgn");
  };

  const statusText = game.gameOver
    ? resultLabel(game.result)
    : game.status ?? (game.thinking ? "El motor está pensando…" : game.turn === "w" ? "Turno de blancas" : "Turno de negras");

  return (
    <div className="page">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          {onExit ? (
            <Button size="icon" variant="ghost" onClick={onExit} aria-label="Volver">
              <Icon name="arrow-left" />
            </Button>
          ) : null}
          <div className="min-w-0">
            <h1 className="truncate font-display text-xl font-semibold">
              {mode === "engine" ? "Contra el motor" : "Dos jugadores"}
            </h1>
            <p className="truncate text-xs text-muted">
              {mode === "engine" ? game.engineLevelLabel : "Mismo dispositivo"}
              {showClock ? ` · ${timeControlLabel(timeControl)}` : " · Sin reloj"}
            </p>
          </div>
        </div>
        {savedId ? (
          <Button size="sm" variant="ghost" icon="analysis" onClick={() => void saveAndAnalyze()}>
            Analizar
          </Button>
        ) : null}
      </div>

      <div className="mx-auto grid max-w-6xl gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="mx-auto w-full max-w-[640px]">
          <div className="mb-2">
            <PlayerBar
              name={opponentName}
              color={playerIsWhite ? "b" : "w"}
              remaining={playerIsWhite ? game.remaining.b : game.remaining.w}
              active={!game.gameOver && game.turn === (playerIsWhite ? "b" : "w")}
              low={game.lowTime === (playerIsWhite ? "b" : "w")}
              material={playerIsWhite ? blackMaterial : whiteMaterial}
              showClock={showClock}
              bot={mode === "engine"}
            />
          </div>

          <Board
            fen={game.fen}
            orientation={game.orientation}
            onMove={(from, to) => void game.playMove(from, to)}
            lastMove={game.lastMove}
            showCoordinates={settings.showCoordinates}
            animations={settings.animations}
            interactive={!game.gameOver}
            ariaLabel="Tablero de partida"
          />

          <div className="mt-2">
            <PlayerBar
              name={playerName}
              color={playerColor}
              remaining={playerIsWhite ? game.remaining.w : game.remaining.b}
              active={!game.gameOver && game.turn === playerColor}
              low={game.lowTime === playerColor}
              material={playerIsWhite ? whiteMaterial : blackMaterial}
              showClock={showClock}
              avatar={mode === "engine" ? settings.avatar : null}
            />
          </div>

          <div
            className={`mt-3 rounded-xl border px-3 py-2 text-sm font-semibold ${
              game.gameOver
                ? "border-accent/40 bg-accent-soft text-accent"
                : game.thinking
                  ? "border-info/30 bg-info/10 text-info"
                  : "border-line bg-surface-2 text-ink"
            }`}
            role="status"
          >
            {statusText}
            {game.gameOver && game.status ? ` · ${game.status}` : ""}
          </div>
        </div>

        <aside className="space-y-3">
          <div className="card p-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">Jugadas</h2>
              <span className="text-xs text-muted tabular">{game.moves.length} jugadas</span>
            </div>
            <MoveList moves={game.moves} />
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="grid flex-1 grid-cols-2 gap-2">
              <Button icon="undo" onClick={game.undo} disabled={game.moves.length === 0 || game.thinking}>
                Deshacer
              </Button>
              <Button icon="flip" onClick={() => game.setOrientation(game.orientation === "w" ? "b" : "w")}>
                Girar
              </Button>
              <Button
                icon="flag"
                variant="danger"
                onClick={() => setResignOpen(true)}
                disabled={game.gameOver || game.moves.length === 0}
              >
                Rendirse
              </Button>
              <Button
                icon="rotate"
                variant="ghost"
                onClick={() => {
                  startedAt.current = Date.now();
                  setSavedId(null);
                  game.reset();
                }}
              >
                Nueva
              </Button>
            </div>
            <OverflowMenu
              items={[
                { label: "Copiar FEN", icon: "copy", onClick: () => void navigator.clipboard?.writeText(game.fen) },
                { label: "Descargar PGN", icon: "download", onClick: downloadPgn },
              ]}
            />
          </div>

          {mode === "local" && !game.gameOver ? (
            <Button className="w-full" icon="scale" onClick={game.agreeDraw}>
              Acordar tablas
            </Button>
          ) : null}

          {game.gameOver ? (
            <div className="card border-accent/30 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-muted">Partida terminada</p>
              <p className="mt-1 font-display text-2xl font-semibold">{resultLabel(game.result)}</p>
              <p className="mt-1 text-sm text-muted">
                {game.status ?? (game.result === "1/2-1/2" ? "Tablas acordadas" : "Resultado registrado")}
              </p>
              <div className="mt-3 grid gap-2">
                <Button variant="primary" icon="analysis" onClick={() => void saveAndAnalyze()}>
                  Revisar con el motor
                </Button>
                <Button icon="play" onClick={() => game.reset()}>
                  Revancha
                </Button>
              </div>
              {savedPgn ? (
                <p className="mt-3 text-[0.6875rem] text-muted">
                  La partida se guardó en tu historial.
                </p>
              ) : null}
            </div>
          ) : null}
        </aside>
      </div>

      <Modal
        open={Boolean(game.selectedPromotion)}
        onClose={game.cancelPromotion}
        title="Elige la coronación"
      >
        <div className="grid grid-cols-4 gap-2">
          {["q", "r", "b", "n"].map((piece) => (
            <button
              key={piece}
              type="button"
              onClick={() => game.choosePromotion(piece)}
              className="rounded-xl border border-line bg-surface-2 p-2 transition-colors hover:border-accent"
              aria-label={`Coronar con ${piece === "q" ? "dama" : piece === "r" ? "torre" : piece === "b" ? "alfil" : "caballo"}`}
            >
              <img
                src={`/pieces/${playerColor}${piece.toUpperCase()}.svg`}
                alt=""
                className="aspect-square w-full"
              />
            </button>
          ))}
        </div>
      </Modal>

      <Modal
        open={resignOpen}
        onClose={() => setResignOpen(false)}
        title="¿Rendirse?"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setResignOpen(false)}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={() => { game.resign(); setResignOpen(false); }}>
              Rendirse
            </Button>
          </div>
        }
      >
        <p className="text-sm text-muted">La partida se registrará como derrota y se guardará en tu historial.</p>
      </Modal>
    </div>
  );
}

function MoveList({ moves }: { moves: Move[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const pairs = useMemo(() => {
    const out: { number: number; white?: Move; black?: Move }[] = [];
    for (let index = 0; index < moves.length; index += 2) {
      out.push({ number: Math.floor(index / 2) + 1, white: moves[index], black: moves[index + 1] });
    }
    return out;
  }, [moves]);

  if (moves.length === 0) {
    return <p className="mt-2 text-xs text-muted">Aún no hay jugadas. Mueve una pieza para empezar.</p>;
  }

  return (
    <div
      ref={ref}
      className="mt-2 flex gap-2 overflow-x-auto pb-1"
      aria-label="Historial de jugadas"
    >
      {pairs.map((pair) => (
        <div key={pair.number} className="flex shrink-0 items-center gap-1.5 rounded-lg bg-surface-2 px-2 py-1 text-xs">
          <span className="text-muted tabular">{pair.number}.</span>
          <span className="font-semibold">{pair.white?.san}</span>
          {pair.black ? <span className="font-semibold">{pair.black.san}</span> : null}
        </div>
      ))}
    </div>
  );
}

export type { GameResult, Square, Chess };
