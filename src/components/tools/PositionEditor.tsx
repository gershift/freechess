"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Chess } from "chess.js";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Badge, Card } from "@/components/ui/Primitives";
import { useDbQuery } from "@/lib/hooks/useDbQuery";
import { savePosition, listPositions, deletePosition } from "@/lib/storage/db";
import { validateFen } from "@/lib/chess/adapter";
import { uid } from "@/lib/utils";
import { isLightSquare } from "@/lib/chess/notation";

type Cell = string | null;
const PIECES = ["wK", "wQ", "wR", "wB", "wN", "wP", "bK", "bQ", "bR", "bB", "bN", "bP"];

function emptyBoard(): Cell[][] {
  return Array.from({ length: 8 }, () => Array<Cell>(8).fill(null));
}

function startBoard(): Cell[][] {
  const board = emptyBoard();
  const back = ["R", "N", "B", "Q", "K", "B", "N", "R"];
  for (let file = 0; file < 8; file++) {
    board[0][file] = `b${back[file]}`;
    board[1][file] = "bP";
    board[6][file] = "wP";
    board[7][file] = `w${back[file]}`;
  }
  return board;
}

function fromFen(fen: string): Cell[][] | null {
  try {
    const chess = new Chess(fen);
    return chess.board().map((row) => row.map((piece) => (piece ? `${piece.color}${piece.type.toUpperCase()}` : null)));
  } catch {
    return null;
  }
}

function toFen(board: Cell[][], turn: "w" | "b", castling: { K: boolean; Q: boolean; k: boolean; q: boolean }): string {
  const rows = board.map((row) => {
    let output = "";
    let empty = 0;
    for (const cell of row) {
      if (!cell) {
        empty += 1;
      } else {
        if (empty) {
          output += String(empty);
          empty = 0;
        }
        output += cell[0] === "w" ? cell[1].toUpperCase() : cell[1].toLowerCase();
      }
    }
    if (empty) output += String(empty);
    return output;
  });
  const rights = `${castling.K ? "K" : ""}${castling.Q ? "Q" : ""}${castling.k ? "k" : ""}${castling.q ? "q" : ""}`;
  return `${rows.join("/")} ${turn} ${rights || "-"} - 0 1`;
}

function EditorBoard({
  board,
  onSquare,
}: {
  board: Cell[][];
  onSquare: (row: number, col: number) => void;
}) {
  const files = "abcdefgh";
  return (
    <div className="relative aspect-square w-full overflow-hidden rounded-xl" role="grid" aria-label="Editor de posiciones">
      <div className="absolute inset-0 grid grid-cols-8 grid-rows-8">
        {board.flatMap((row, rowIndex) =>
          row.map((cell, colIndex) => {
            const square = `${files[colIndex]}${8 - rowIndex}`;
            const light = isLightSquare(square);
            return (
              <button
                key={square}
                type="button"
                role="gridcell"
                aria-label={`${square}${cell ? `, ${cell}` : ""}`}
                onClick={() => onSquare(rowIndex, colIndex)}
                className="relative flex items-center justify-center border-0 p-0"
                style={{ background: light ? "var(--board-light)" : "var(--board-dark)" }}
              >
                {cell ? <img src={`/pieces/${cell}.svg`} alt="" className="pointer-events-none h-full w-full" draggable={false} /> : null}
                {rowIndex === 7 ? (
                  <span className="absolute bottom-0.5 right-1 text-[9px] font-bold" style={{ color: light ? "var(--board-dark)" : "var(--board-light)" }}>
                    {files[colIndex]}
                  </span>
                ) : null}
                {colIndex === 0 ? (
                  <span className="absolute left-1 top-0.5 text-[9px] font-bold" style={{ color: light ? "var(--board-dark)" : "var(--board-light)" }}>
                    {8 - rowIndex}
                  </span>
                ) : null}
              </button>
            );
          }),
        )}
      </div>
    </div>
  );
}

export function PositionEditor() {
  const router = useRouter();
  const [board, setBoard] = useState<Cell[][]>(startBoard);
  const [turn, setTurn] = useState<"w" | "b">("w");
  const [castling, setCastling] = useState({ K: true, Q: true, k: true, q: true });
  const [tool, setTool] = useState<string>("wP");
  const [name, setName] = useState("");
  const [fenInput, setFenInput] = useState("");
  const [fenError, setFenError] = useState<string | null>(null);
  const { data: positions, refresh } = useDbQuery(() => listPositions(), []);

  const fen = useMemo(() => toFen(board, turn, castling), [board, turn, castling]);
  const validation = useMemo(() => validateFen(fen), [fen]);

  const place = (row: number, col: number) => {
    setBoard((prev) => {
      const next = prev.map((line) => [...line]);
      next[row][col] = tool === "erase" ? null : tool;
      return next;
    });
  };

  const clear = () => setBoard(emptyBoard());

  const loadFen = () => {
    const parsed = fromFen(fenInput.trim());
    if (!parsed) {
      setFenError("No se pudo leer el FEN.");
      return;
    }
    setBoard(parsed);
    setFenError(null);
    try {
      const chess = new Chess(fenInput.trim());
      setTurn(chess.turn());
      const rights = chess.fen().split(" ")[2];
      setCastling({
        K: rights.includes("K"),
        Q: rights.includes("Q"),
        k: rights.includes("k"),
        q: rights.includes("q"),
      });
    } catch {
      /* Se mantiene el estado actual. */
    }
  };

  const save = async () => {
    if (!validation.ok) return;
    await savePosition({
      id: uid("pos"),
      name: name.trim() || "Posición sin título",
      fen,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    setName("");
    refresh();
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="mx-auto w-full max-w-[600px]">
        <EditorBoard board={board} onSquare={place} />
        <div className="mt-3 flex flex-wrap gap-1.5">
          {PIECES.map((piece) => (
            <button
              key={piece}
              type="button"
              onClick={() => setTool(piece)}
              className={`rounded-lg border p-1.5 ${tool === piece ? "border-accent bg-accent-soft" : "border-line bg-surface-2"}`}
              aria-label={`Colocar ${piece}`}
            >
              <img src={`/pieces/${piece}.svg`} alt="" className="h-8 w-8" />
            </button>
          ))}
          <button
            type="button"
            onClick={() => setTool("erase")}
            className={`rounded-lg border px-3 text-xs font-semibold ${tool === "erase" ? "border-accent bg-accent-soft text-accent" : "border-line bg-surface-2 text-muted"}`}
          >
            Borrar
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div className="flex gap-1">
            {(["w", "b"] as const).map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setTurn(color)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${turn === color ? "bg-accent-soft text-accent" : "bg-surface-2 text-muted"}`}
              >
                {color === "w" ? "Mueven blancas" : "Mueven negras"}
              </button>
            ))}
          </div>
          {(["K", "Q", "k", "q"] as const).map((right) => (
            <label key={right} className="flex items-center gap-1 text-xs text-muted">
              <input
                type="checkbox"
                checked={castling[right]}
                onChange={(event) => setCastling((prev) => ({ ...prev, [right]: event.target.checked }))}
              />
              {right}
            </label>
          ))}
        </div>

        <div className="mt-3 rounded-xl border border-line bg-surface-2 p-3">
          <p className="flex items-center justify-between text-xs">
            <span className="font-bold uppercase tracking-wide text-muted">FEN</span>
            {validation.ok ? <Badge tone="accent">Válido</Badge> : <Badge tone="danger">Inválido</Badge>}
          </p>
          <p className="mt-1 break-all font-mono text-xs text-ink">{fen}</p>
          {!validation.ok ? <p className="mt-1 text-xs text-danger">{validation.error}</p> : null}
          <div className="mt-2 flex flex-wrap gap-2">
            <Button size="sm" icon="copy" onClick={() => void navigator.clipboard?.writeText(fen)}>Copiar</Button>
            <Button size="sm" icon="analysis" onClick={() => router.push(`/analizar?fen=${encodeURIComponent(fen)}`)}>Analizar</Button>
            <Button size="sm" icon="play" onClick={() => router.push(`/jugar/motor?fen=${encodeURIComponent(fen)}`)}>Jugar</Button>
            <Button size="sm" variant="ghost" icon="rotate" onClick={() => setBoard(startBoard())}>Inicial</Button>
            <Button size="sm" variant="ghost" icon="trash" onClick={clear}>Vaciar</Button>
          </div>
        </div>

        <div className="mt-3 rounded-xl border border-line bg-surface-2 p-3">
          <p className="text-xs font-bold uppercase tracking-wide text-muted">Cargar FEN</p>
          <div className="mt-2 flex gap-2">
            <input className="input font-mono text-xs" value={fenInput} onChange={(event) => setFenInput(event.target.value)} placeholder="Pega un FEN" />
            <Button size="sm" onClick={loadFen}>Cargar</Button>
          </div>
          {fenError ? <p className="mt-1 text-xs text-danger">{fenError}</p> : null}
        </div>

        <div className="mt-3 rounded-xl border border-line bg-surface-2 p-3">
          <p className="text-xs font-bold uppercase tracking-wide text-muted">Guardar posición</p>
          <div className="mt-2 flex gap-2">
            <input className="input" value={name} onChange={(event) => setName(event.target.value)} placeholder="Nombre de la posición" />
            <Button size="sm" variant="primary" icon="save" onClick={() => void save()} disabled={!validation.ok}>Guardar</Button>
          </div>
        </div>
      </div>

      <aside className="space-y-3">
        <Card className="p-4">
          <p className="text-sm font-bold">Posiciones guardadas</p>
          {!positions || positions.length === 0 ? (
            <p className="mt-2 text-xs text-muted">Aún no has guardado posiciones.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {positions.map((position) => (
                <li key={position.id} className="rounded-lg border border-line bg-surface-2 p-2">
                  <p className="truncate text-sm font-semibold">{position.name}</p>
                  <p className="truncate font-mono text-[0.625rem] text-muted">{position.fen}</p>
                  <div className="mt-2 flex gap-1">
                    <Button size="sm" variant="ghost" onClick={() => { setFenInput(position.fen); loadFen(); }}>Cargar</Button>
                    <Button size="sm" variant="ghost" icon="trash" aria-label="Eliminar" onClick={() => void deletePosition(position.id).then(refresh)} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="p-4 text-xs leading-relaxed text-muted">
          <p className="flex items-center gap-1.5 font-semibold text-ink"><Icon name="info" size={14} /> Editor libre</p>
          <p className="mt-1">
            Coloca piezas, elige el turno y los derechos de enroque. El FEN se actualiza al instante y se puede
            validar antes de analizar o jugar.
          </p>
        </Card>
      </aside>
    </div>
  );
}
