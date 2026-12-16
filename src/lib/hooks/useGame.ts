"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Chess, type Color, type Move, type Square } from "chess.js";
import { getSharedEngine } from "@/lib/engine/client";
import { engineLevel } from "@/lib/engine/levels";
import { playSound } from "@/lib/audio";
import type { GameResult } from "@/lib/types";
import { resultForGame, statusLabel } from "@/lib/chess/notation";

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

export interface UseGameOptions {
  mode: "engine" | "local";
  playerColor: Color;
  engineSkillLevel: number;
  timeControl?: string;
  initialFen?: string;
  initialMoves?: Move[];
  sound?: boolean;
  volume?: number;
  autoSave?: boolean;
  onGameEnd?: (record: { pgn: string; result: GameResult; moves: number }) => void;
}

export interface UseGameResult {
  fen: string;
  chess: Chess;
  moves: Move[];
  turn: Color;
  playerColor: Color;
  orientation: Color;
  setOrientation: (color: Color) => void;
  selectedPromotion: { from: Square; to: Square } | null;
  playMove: (from: Square, to: Square, promotion?: string) => boolean;
  choosePromotion: (piece: string) => void;
  cancelPromotion: () => void;
  undo: () => void;
  reset: () => void;
  resign: () => void;
  agreeDraw: () => void;
  result: GameResult;
  gameOver: boolean;
  status: string | null;
  thinking: boolean;
  engineLevelLabel: string;
  remaining: { w: number; b: number };
  lowTime: Color | null;
  lastMove: { from: Square; to: Square } | null;
  history: Move[];
}

function parseTimeControl(value?: string): { base: number; inc: number } | null {
  if (!value) return null;
  const match = /^(\d+)(?:\+(\d+))?$/.exec(value);
  if (!match) return null;
  return { base: Number(match[1]) * 60, inc: Number(match[2] ?? 0) };
}

export function useGame(options: UseGameOptions): UseGameResult {
  const { mode, playerColor, engineSkillLevel, timeControl, initialFen } = options;
  const [moves, setMoves] = useState<Move[]>(options.initialMoves ?? []);
  const [orientation, setOrientation] = useState<Color>(playerColor);
  const [selectedPromotion, setSelectedPromotion] = useState<{ from: Square; to: Square } | null>(null);
  const [result, setResult] = useState<GameResult>("*");
  const generation = useRef(0);
  const finalizedRef = useRef(false);
  const soundOn = options.sound !== false;
  const volume = options.volume ?? 0.5;

  const chess = useMemo(() => {
    const instance = new Chess();
    if (initialFen) {
      try {
        instance.load(initialFen);
      } catch {
        /* FEN inválido: se usa la posición inicial. */
      }
    }
    for (const move of moves) {
      try {
        instance.move({ from: move.from, to: move.to, promotion: move.promotion });
      } catch {
        break;
      }
    }
    return instance;
  }, [initialFen, moves]);

  const turn = chess.turn();
  const gameOverBase = chess.isGameOver();
  const gameOver = gameOverBase || result !== "*";
  const status = result !== "*" ? null : statusLabel(chess);

  const clock = useMemo(() => parseTimeControl(timeControl), [timeControl]);
  const [remaining, setRemaining] = useState<{ w: number; b: number }>({
    w: clock?.base ?? 0,
    b: clock?.base ?? 0,
  });
  const remainingRef = useRef<{ w: number; b: number }>({
    w: clock?.base ?? 0,
    b: clock?.base ?? 0,
  });
  const lastTick = useRef(0);

  const addIncrement = useCallback(
    (color: Color) => {
      const increment = clock?.inc ?? 0;
      if (!increment) return;
      const next = { ...remainingRef.current, [color]: remainingRef.current[color] + increment };
      remainingRef.current = next;
      setRemaining(next);
    },
    [clock],
  );

  useEffect(() => {
    if (!clock || gameOver) return;
    lastTick.current = Date.now();
    const id = window.setInterval(() => {
      const now = Date.now();
      const elapsed = (now - lastTick.current) / 1000;
      lastTick.current = now;
      const next = { ...remainingRef.current };
      next[turn] = Math.max(0, next[turn] - elapsed);
      remainingRef.current = next;
      setRemaining(next);
      if (next[turn] <= 0) {
        window.clearInterval(id);
        setResult(turn === "w" ? "0-1" : "1-0");
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [clock, gameOver, turn, moves.length]);

  const finalize = useCallback(
    (chessInstance: Chess, movesCount: number) => {
      const resultValue = resultForGame(chessInstance) as GameResult;
      chessInstance.header(
        "Event",
        "FreeChess",
        "Site",
        "Local",
        "Date",
        new Date().toISOString().slice(0, 10).replace(/-/g, "."),
        "White",
        playerColor === "w" ? "Jugador" : "Motor",
        "Black",
        playerColor === "b" ? "Jugador" : "Motor",
        "Result",
        resultValue,
      );
      if (options.onGameEnd) {
        options.onGameEnd({
          pgn: chessInstance.pgn(),
          result: resultValue,
          moves: movesCount,
        });
      }
      if (soundOn) {
        if (resultValue === "1/2-1/2") playSound("end", volume);
        else if (resultValue === "1-0" || resultValue === "0-1") {
          const winner = resultValue === "1-0" ? "w" : "b";
          playSound(winner === playerColor ? "win" : "lose", volume);
        } else playSound("end", volume);
      }
    },
    [options, playerColor, soundOn, volume],
  );

  useEffect(() => {
    if (!gameOverBase || result !== "*" || finalizedRef.current) return;
    finalizedRef.current = true;
    generation.current += 1;
    finalize(chess, moves.length);
  }, [gameOverBase, result, chess, moves.length, finalize]);

  const soundForMove = useCallback(
    (move: Move) => {
      if (move.san.startsWith("O-O")) return "castle" as const;
      if (move.captured) return "capture" as const;
      if (move.san.includes("+")) return "check" as const;
      return "move" as const;
    },
    [],
  );

  const applyUci = useCallback(
    (uci: string): Move | null => {
      const from = uci.slice(0, 2) as Square;
      const to = uci.slice(2, 4) as Square;
      const promotion = uci.length > 4 ? uci.slice(4) : undefined;
      try {
        const move = chess.move({ from, to, promotion });
        if (move) {
          setMoves((prev) => [...prev, move]);
          addIncrement(move.color);
          if (soundOn) playSound(soundForMove(move), volume);
        }
        return move;
      } catch {
        return null;
      }
    },
    [chess, addIncrement, soundOn, volume, soundForMove],
  );

  const playMove = useCallback(
    (from: Square, to: Square, promotion?: string): boolean => {
      if (gameOver) return false;
      const legal = chess.moves({ verbose: true }).find(
        (move) => move.from === from && move.to === to && (!promotion || move.promotion === promotion),
      );
      if (!legal) return false;
      if (chess.get(from)?.type === "p" && (to[1] === "8" || to[1] === "1") && !promotion) {
        setSelectedPromotion({ from, to });
        return true;
      }
      const move = chess.move({ from, to, promotion });
      if (!move) return false;
      setMoves((prev) => [...prev, move]);
      addIncrement(move.color);
      if (soundOn) playSound(soundForMove(move), volume);
      return true;
    },
    [chess, addIncrement, gameOver, soundOn, volume, soundForMove],
  );

  const choosePromotion = useCallback(
    (piece: string) => {
      if (!selectedPromotion) return;
      playMove(selectedPromotion.from, selectedPromotion.to, piece);
      setSelectedPromotion(null);
    },
    [playMove, selectedPromotion],
  );

  const cancelPromotion = useCallback(() => setSelectedPromotion(null), []);

  const undo = useCallback(() => {
    if (moves.length === 0) return;
    generation.current += 1;
    finalizedRef.current = false;
    const removeCount = mode === "engine" && moves.length >= 2 ? 2 : 1;
    setMoves((prev) => prev.slice(0, Math.max(0, prev.length - removeCount)));
    setResult("*");
  }, [mode, moves.length]);

  const reset = useCallback(() => {
    generation.current += 1;
    finalizedRef.current = false;
    getSharedEngine().cancel();
    setMoves([]);
    setResult("*");
    setSelectedPromotion(null);
    if (clock) {
      const next = { w: clock.base, b: clock.base };
      remainingRef.current = next;
      setRemaining(next);
    }
  }, [clock]);

  const resign = useCallback(() => {
    generation.current += 1;
    finalizedRef.current = true;
    if (soundOn) playSound("lose", volume);
    setResult(playerColor === "w" ? "0-1" : "1-0");
  }, [playerColor, soundOn, volume]);

  const agreeDraw = useCallback(() => {
    generation.current += 1;
    finalizedRef.current = true;
    if (soundOn) playSound("end", volume);
    setResult("1/2-1/2");
  }, [soundOn, volume]);

  useEffect(() => {
    if (mode !== "engine" || gameOver || result !== "*" || turn === playerColor) return;
    const engine = getSharedEngine();
    const level = engineLevel(engineSkillLevel);
    const currentGeneration = generation.current;
    void engine
      .analyze(
        chess.fen(),
        {
          depth: level.depth,
          multiPv: 1,
          skillLevel: level.skill,
          limitStrength: level.limitStrength,
        },
      )
      .then((best) => {
        if (currentGeneration !== generation.current) return;
        if (best && best !== "(none)") applyUci(best);
      })
      .catch(() => {
        /* El motor no pudo responder; el jugador puede continuar o reiniciar. */
      });
    return () => {
      engine.cancel();
    };
  }, [mode, gameOver, result, turn, playerColor, engineSkillLevel, chess, applyUci]);

  useEffect(() => {
    return () => {
      generation.current += 1;
      getSharedEngine().cancel();
    };
  }, []);

  const thinking = mode === "engine" && !gameOver && result === "*" && turn !== playerColor;
  const lowTime = clock ? (remaining.w <= 30 ? "w" : remaining.b <= 30 ? "b" : null) : null;
  const lastMove = moves.length ? { from: moves[moves.length - 1].from, to: moves[moves.length - 1].to } : null;

  return {
    fen: chess.fen(),
    chess,
    moves,
    turn,
    playerColor,
    orientation,
    setOrientation,
    selectedPromotion,
    playMove,
    choosePromotion,
    cancelPromotion,
    undo,
    reset,
    resign,
    agreeDraw,
    result: result === "*" && gameOverBase ? (resultForGame(chess) as GameResult) : result,
    gameOver,
    status,
    thinking,
    engineLevelLabel: engineLevel(engineSkillLevel).label,
    remaining,
    lowTime,
    lastMove,
    history: moves,
  };
}

export { START_FEN };
