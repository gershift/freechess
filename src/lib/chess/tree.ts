import { Chess, type Move } from "chess.js";
import { moveToUci } from "@/lib/chess/adapter";
import { OPENINGS } from "@/lib/openings/data";

export interface TreeNode {
  id: string;
  fen: string;
  move: Move | null;
  san: string | null;
  uci: string | null;
  ply: number;
  children: TreeNode[];
  parent: TreeNode | null;
}

let nodeCounter = 0;

function makeNode(fen: string, move: Move | null, parent: TreeNode | null): TreeNode {
  nodeCounter += 1;
  return {
    id: `node_${nodeCounter}`,
    fen,
    move,
    san: move?.san ?? null,
    uci: move ? moveToUci(move) : null,
    ply: parent ? parent.ply + 1 : 0,
    children: [],
    parent,
  };
}

/**
 * Árbol de jugadas para análisis libre. Permite ramificar sin perder la
 * línea principal y volver a ella en cualquier momento.
 */
export class AnalysisTree {
  root: TreeNode;
  current: TreeNode;
  version = 0;

  constructor(fen = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1") {
    this.root = makeNode(fen, null, null);
    this.current = this.root;
  }

  reset(fen: string) {
    this.root = makeNode(fen, null, null);
    this.current = this.root;
    this.version += 1;
  }

  play(move: Move): TreeNode {
    const uci = moveToUci(move);
    const existing = this.current.children.find((child) => child.uci === uci);
    if (existing) {
      this.current = existing;
      this.version += 1;
      return existing;
    }
    const node = makeNode(move.after, move, this.current);
    this.current.children.push(node);
    this.current = node;
    this.version += 1;
    return node;
  }

  goTo(node: TreeNode) {
    this.current = node;
    this.version += 1;
  }

  goToMainlinePly(ply: number) {
    const line = this.mainline();
    const node = line[Math.max(0, Math.min(ply, line.length - 1))];
    this.current = node;
    this.version += 1;
  }

  back() {
    if (this.current.parent) {
      this.current = this.current.parent;
      this.version += 1;
    }
  }

  forward() {
    const first = this.current.children[0];
    if (first) {
      this.current = first;
      this.version += 1;
    }
  }

  start() {
    this.current = this.root;
    this.version += 1;
  }

  end() {
    let node = this.current;
    while (node.children.length > 0) node = node.children[0];
    this.current = node;
    this.version += 1;
  }

  mainline(): TreeNode[] {
    const out: TreeNode[] = [this.root];
    let node = this.root;
    while (node.children.length > 0) {
      node = node.children[0];
      out.push(node);
    }
    return out;
  }

  pathTo(node: TreeNode): TreeNode[] {
    const path: TreeNode[] = [];
    let current: TreeNode | null = node;
    while (current) {
      path.unshift(current);
      current = current.parent;
    }
    return path;
  }

  isOnMainline(node: TreeNode): boolean {
    const line = this.mainline();
    return line.some((item) => item.id === node.id);
  }

  pgn(): string {
    const chess = new Chess(this.root.fen);
    for (const node of this.mainline().slice(1)) {
      if (node.move) chess.move({ from: node.move.from, to: node.move.to, promotion: node.move.promotion });
    }
    return chess.pgn();
  }
}

export function buildTreeFromPgn(pgn: string): { tree: AnalysisTree; error?: string; headers: Record<string, string> } {
  const chess = new Chess();
  const headers: Record<string, string> = {};
  const regex = /^\[(\w+)\s+"(.*)"\]\s*$/gm;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(pgn))) headers[match[1]] = match[2];

  try {
    chess.loadPgn(pgn);
  } catch (error) {
    return {
      tree: new AnalysisTree(),
      error: error instanceof Error ? error.message : "PGN inválido",
      headers,
    };
  }

  const fenHeader = headers.FEN;
  const tree = new AnalysisTree(fenHeader ?? chess.header().FEN ?? "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
  const moves = chess.history({ verbose: true });
  for (const move of moves) {
    tree.play(move);
  }
  tree.current = tree.mainline()[tree.mainline().length - 1];
  tree.version += 1;
  return { tree, headers };
}

export function buildBookPositions(): Set<string> {
  const positions = new Set<string>();
  for (const line of OPENINGS) {
    const chess = new Chess();
    positions.add(chess.fen());
    for (const san of line.moves) {
      const move = chess.move(san);
      if (move) positions.add(move.after);
    }
  }
  return positions;
}
