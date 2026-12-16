"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { Chess, type Square } from "chess.js";
import { cn } from "@/lib/utils";
import { isLightSquare, pieceCode, squareCoords, squareName } from "@/lib/chess/notation";
import { PIECE_SET_PATH } from "@/lib/chess/piece-sets";
import { useSettings } from "@/lib/hooks/useSettings";
import type { PieceSet } from "@/lib/types";

interface BoardProps {
  fen: string;
  orientation?: "w" | "b";
  /** Set de piezas (clásico SVG o variantes rasterizadas PNG). */
  pieceSet?: PieceSet;
  onMove?: (from: Square, to: Square) => void;
  onSquareClick?: (square: Square) => void;
  interactive?: boolean;
  showCoordinates?: boolean;
  lastMove?: { from: Square; to: Square } | null;
  /** Jugada rechazada (p.ej. fallo en puzle): destello rojo y vibración. */
  failedMove?: { from: Square; to: Square } | null;
  animations?: boolean;
  className?: string;
  ariaLabel?: string;
}

const PIECE_NAMES: Record<string, string> = {
  p: "peón",
  n: "caballo",
  b: "alfil",
  r: "torre",
  q: "dama",
  k: "rey",
};

export function Board({
  fen,
  orientation = "w",
  pieceSet,
  onMove,
  onSquareClick,
  interactive = true,
  showCoordinates = false,
  lastMove,
  failedMove,
  animations = true,
  className,
  ariaLabel = "Tablero de ajedrez",
}: BoardProps) {
  const boardRef = useRef<HTMLDivElement>(null);
  // El set de piezas sale de los ajustes del usuario salvo override explícito.
  const { settings } = useSettings();
  const set: PieceSet = pieceSet ?? settings.pieceSet ?? "classic";
  const chess = useMemo(() => {
    try {
      return new Chess(fen);
    } catch {
      return new Chess();
    }
  }, [fen]);

  const [selected, setSelected] = useState<Square | null>(null);
  const [cursor, setCursor] = useState<Square | null>(null);
  const [drag, setDrag] = useState<{ from: Square; x: number; y: number } | null>(null);
  const [anim, setAnim] = useState<{ from: Square; to: Square; code: string } | null>(null);
  const dragRef = useRef<{ from: Square; startX: number; startY: number; moved: boolean; pointerId: number } | null>(null);
  const lastAnimKey = useRef<string>("");
  const suppressClick = useRef(false);

  const turn = chess.turn();
  const inCheck = chess.inCheck();
  const kingSquare = useMemo<Square | null>(() => {
    if (!inCheck) return null;
    for (const row of chess.board()) {
      for (const piece of row) {
        if (piece && piece.type === "k" && piece.color === turn) {
          return piece.square as Square;
        }
      }
    }
    return null;
  }, [chess, inCheck, turn]);

  const fileOrder = useMemo(
    () => (orientation === "w" ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0]),
    [orientation],
  );
  const rankOrder = useMemo(
    () => (orientation === "w" ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7]),
    [orientation],
  );

  const displaySquares = useMemo(
    () => rankOrder.flatMap((rank) => fileOrder.map((file) => squareName(file, rank))),
    [fileOrder, rankOrder],
  );

  const positionOf = useCallback(
    (square: Square) => {
      const { file, rank } = squareCoords(square);
      const col = fileOrder.indexOf(file);
      const row = rankOrder.indexOf(rank);
      return { left: col * 12.5, top: row * 12.5, col, row };
    },
    [fileOrder, rankOrder],
  );

  const squareAtPoint = useCallback(
    (clientX: number, clientY: number): Square | null => {
      const rect = boardRef.current?.getBoundingClientRect();
      if (!rect) return null;
      const x = (clientX - rect.left) / rect.width;
      const y = (clientY - rect.top) / rect.height;
      if (x < 0 || x >= 1 || y < 0 || y >= 1) return null;
      const col = Math.floor(x * 8);
      const row = Math.floor(y * 8);
      return squareName(fileOrder[col], rankOrder[row]);
    },
    [fileOrder, rankOrder],
  );

  const selectedPiece = selected ? chess.get(selected) : null;
  const effectiveSelected = selectedPiece && selectedPiece.color === turn ? selected : null;

  const targets = useMemo(() => {
    if (!effectiveSelected) return [] as Square[];
    try {
      return chess
        .moves({ square: effectiveSelected, verbose: true })
        .map((move) => move.to)
        .filter((value, index, all) => all.indexOf(value) === index);
    } catch {
      return [];
    }
  }, [chess, effectiveSelected]);

  const handleTap = useCallback(
    (square: Square) => {
      if (onSquareClick) {
        onSquareClick(square);
        return;
      }
      if (!interactive) return;
      if (effectiveSelected && targets.includes(square)) {
        const from = effectiveSelected;
        setSelected(null);
        onMove?.(from, square);
        return;
      }
      const piece = chess.get(square);
      if (piece && piece.color === turn) {
        setSelected(square);
        return;
      }
      setSelected(null);
    },
    [chess, interactive, onMove, onSquareClick, effectiveSelected, targets, turn],
  );

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!interactive || onSquareClick) return;
    if (event.button !== 0 && event.pointerType === "mouse") return;
    const square = (event.currentTarget as HTMLElement).dataset.square as Square | undefined;
    if (!square) return;
    const piece = chess.get(square);
    if (!piece || piece.color !== turn) return;
    event.preventDefault();
    setSelected(square);
    dragRef.current = {
      from: square,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
      pointerId: event.pointerId,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const info = dragRef.current;
    if (!info) return;
    const dx = event.clientX - info.startX;
    const dy = event.clientY - info.startY;
    if (!info.moved && Math.hypot(dx, dy) < 6) return;
    info.moved = true;
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return;
    setDrag({
      from: info.from,
      x: ((event.clientX - rect.left) / rect.width) * 100,
      y: ((event.clientY - rect.top) / rect.height) * 100,
    });
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const info = dragRef.current;
    dragRef.current = null;
    if (!info) return;
    if (info.moved) {
      suppressClick.current = true;
      const target = squareAtPoint(event.clientX, event.clientY);
      setDrag(null);
      if (target && target !== info.from) {
        const legal = chess
          .moves({ square: info.from, verbose: true })
          .map((move) => move.to);
        if (legal.includes(target)) onMove?.(info.from, target);
      }
      setSelected(null);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!interactive) return;
    if (event.key === "Escape") {
      setSelected(null);
      return;
    }
    const current = cursor ?? (orientation === "w" ? ("e2" as Square) : ("e7" as Square));
    const { file, rank } = squareCoords(current);
    let nextFile = file;
    let nextRank = rank;
    if (event.key === "ArrowLeft") nextFile = Math.max(0, file - 1);
    else if (event.key === "ArrowRight") nextFile = Math.min(7, file + 1);
    else if (event.key === "ArrowUp") nextRank = Math.min(7, rank + 1);
    else if (event.key === "ArrowDown") nextRank = Math.max(0, rank - 1);
    else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleTap(current);
      return;
    } else return;
    event.preventDefault();
    setCursor(squareName(nextFile, nextRank));
  };

  useEffect(() => {
    if (!lastMove || !animations) return;
    const key = `${lastMove.from}${lastMove.to}`;
    if (lastAnimKey.current === key) return;
    lastAnimKey.current = key;
    const moved = chess.get(lastMove.to);
    if (!moved) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- animación de una jugada externa
    setAnim({ from: lastMove.from, to: lastMove.to, code: pieceCode(moved) });
    const timer = window.setTimeout(() => setAnim(null), 190);
    return () => window.clearTimeout(timer);
  }, [lastMove, chess, animations]);

  const pieces = useMemo(() => {
    const list: { square: Square; code: string }[] = [];
    for (const row of chess.board()) {
      for (const piece of row) {
        if (!piece) continue;
        list.push({ square: piece.square as Square, code: pieceCode(piece) });
      }
    }
    return list;
  }, [chess]);

  const animFrom = anim ? positionOf(anim.from) : null;
  const animTo = anim ? positionOf(anim.to) : null;

  return (
    <div
      ref={boardRef}
      role="grid"
      aria-label={ariaLabel}
      tabIndex={interactive ? 0 : -1}
      onKeyDown={onKeyDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        dragRef.current = null;
        setDrag(null);
      }}
      className={cn(
        "relative aspect-square w-full overflow-hidden rounded-xl outline-none",
        failedMove && "board-shake",
        className,
      )}
      style={{ touchAction: "none" }}
    >
      <div className="absolute inset-0 grid grid-cols-8 grid-rows-8">
        {displaySquares.map((square) => {
          const light = isLightSquare(square);
          const isLast = lastMove?.from === square || lastMove?.to === square;
          const isFail = failedMove && (failedMove.from === square || failedMove.to === square);
          const isSelected = effectiveSelected === square;
          const isCheck = kingSquare === square;
          const piece = chess.get(square);
          const showDot = effectiveSelected && targets.includes(square);
          const { col, row } = positionOf(square);
          const showFile = showCoordinates && row === 7;
          const showRank = showCoordinates && col === 0;
          const label = `${square}${piece ? `, ${PIECE_NAMES[piece.type] ?? piece.type} ${piece.color === "w" ? "blanco" : "negro"}` : ""}`;
          return (
            <div
              key={square}
              data-square={square}
              role="gridcell"
              aria-label={label}
              aria-selected={isSelected}
              onPointerDown={onPointerDown}
              onClick={() => {
                if (suppressClick.current) {
                  suppressClick.current = false;
                  return;
                }
                handleTap(square);
              }}
              className="board-square"
              style={{ backgroundColor: light ? "var(--board-light)" : "var(--board-dark)" }}
            >
              {isLast ? (
                <span
                  className="pointer-events-none absolute inset-0"
                  style={{ background: "var(--board-last)" }}
                />
              ) : null}
              {isFail ? (
                <span
                  className="pointer-events-none absolute inset-0"
                  style={{ background: "var(--board-fail)" }}
                />
              ) : null}
              {isSelected ? (
                <span
                  className="pointer-events-none absolute inset-0"
                  style={{ background: "var(--board-select)" }}
                />
              ) : null}
              {isCheck ? (
                <span
                  className="pointer-events-none absolute inset-0"
                  style={{ background: "var(--board-check)" }}
                />
              ) : null}
              {showDot ? (
                <span
                  className="pointer-events-none absolute inset-0 flex items-center justify-center"
                  aria-hidden="true"
                >
                  {piece ? (
                    <span className="absolute inset-[6%] rounded-full border-[3px] border-[var(--board-dot)]" />
                  ) : (
                    <span className="h-[22%] w-[22%] rounded-full bg-[var(--board-dot)]" />
                  )}
                </span>
              ) : null}
              {showFile ? (
                <span
                  className="pointer-events-none absolute bottom-0.5 right-1 text-[9px] font-bold leading-none"
                  style={{ color: light ? "var(--board-dark)" : "var(--board-light)" }}
                >
                  {square[0]}
                </span>
              ) : null}
              {showRank ? (
                <span
                  className="pointer-events-none absolute left-1 top-0.5 text-[9px] font-bold leading-none"
                  style={{ color: light ? "var(--board-dark)" : "var(--board-light)" }}
                >
                  {square[1]}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="pointer-events-none absolute inset-0">
        {pieces.map(({ square, code }) => {
          if (anim && square === anim.to) return null;
          if (drag && square === drag.from) return null;
          const { left, top } = positionOf(square);
          return (
            <div key={`${square}-${code}`} className="board-piece" style={{ left: `${left}%`, top: `${top}%` }}>
              <img src={PIECE_SET_PATH[set](code)} alt="" draggable={false} />
            </div>
          );
        })}
        {anim && animFrom && animTo ? (
          <div
            className="board-piece"
            style={{
              left: `${animTo.left}%`,
              top: `${animTo.top}%`,
              animation: "board-move 180ms ease-out",
              "--dx": `${(animFrom.col - animTo.col) * 100}%`,
              "--dy": `${(animFrom.row - animTo.row) * 100}%`,
            } as React.CSSProperties}
          >
            <img src={PIECE_SET_PATH[set](anim.code)} alt="" draggable={false} />
          </div>
        ) : null}
      </div>

      {drag ? (
        <div
          className="pointer-events-none absolute z-20 h-[12.5%] w-[12.5%]"
          style={{
            left: `calc(${drag.x}% - 6.25%)`,
            top: `calc(${drag.y}% - 6.25%)`,
            transform: "scale(1.15)",
          }}
        >
          <img
            src={PIECE_SET_PATH[set](pieceCode(chess.get(drag.from) ?? { type: "p", color: "w" }))}
            alt=""
            draggable={false}
            className="h-full w-full drop-shadow-xl"
          />
        </div>
      ) : null}

      <span className="sr-only" aria-live="polite">
        {cursor ? `Casilla ${cursor}` : ""}
        {inCheck ? "Jaque." : ""}
      </span>

      <style jsx global>{`
        @keyframes board-move {
          from {
            transform: translate(var(--dx), var(--dy));
          }
          to {
            transform: translate(0, 0);
          }
        }
      `}</style>
    </div>
  );
}

export function BoardFrame({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-2xl border border-line bg-surface p-1.5 shadow-lg sm:p-2", className)}>
      {children}
    </div>
  );
}

