import type { EngineLine, EvalScore } from "@/lib/types";

/** Convierte una línea `info` de UCI en datos estructurados. */
export function parseInfoLine(line: string): EngineLine | null {
  if (!line.startsWith("info ")) return null;
  const tokens = line.trim().split(/\s+/);
  if (tokens.includes("string") || tokens.includes("currmove")) return null;

  let multipv = 1;
  let depth = 0;
  let seldepth: number | undefined;
  let nodes: number | undefined;
  let nps: number | undefined;
  let time: number | undefined;
  let score: EvalScore | undefined;
  let pvUci: string[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    switch (token) {
      case "multipv":
        multipv = Number(tokens[++i]) || 1;
        break;
      case "depth":
        depth = Number(tokens[++i]) || 0;
        break;
      case "seldepth":
        seldepth = Number(tokens[++i]) || undefined;
        break;
      case "nodes":
        nodes = Number(tokens[++i]) || undefined;
        break;
      case "nps":
        nps = Number(tokens[++i]) || undefined;
        break;
      case "time":
        time = Number(tokens[++i]) || undefined;
        break;
      case "score": {
        const kind = tokens[++i];
        if (kind === "cp") score = { cp: Number(tokens[++i]) || 0 };
        else if (kind === "mate") score = { mate: Number(tokens[++i]) || 0 };
        const bound = tokens[i + 1];
        if (score && bound === "lowerbound") {
          score.bound = "lower";
          i++;
        } else if (score && bound === "upperbound") {
          score.bound = "upper";
          i++;
        }
        break;
      }
      case "pv":
        pvUci = tokens.slice(i + 1).filter((t) => /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(t));
        i = tokens.length;
        break;
    }
  }

  if (!score && pvUci.length === 0) return null;
  return { multipv, depth, seldepth, score, pvUci, nodes, nps, time };
}

/**
 * Evaluación desde la perspectiva de blancas.
 * Mate se representa como ±(10000 - n) para poder ordenarlo y dibujarlo.
 */
export function scoreToWhiteCp(score: EvalScore | undefined, turn: "w" | "b"): number | null {
  if (!score) return null;
  const sign = turn === "w" ? 1 : -1;
  if (typeof score.mate === "number") {
    const mate = score.mate === 0 ? 1 : score.mate;
    return sign * (mate > 0 ? 10000 - mate : -10000 - mate);
  }
  if (typeof score.cp === "number") return sign * score.cp;
  return null;
}

export function evalText(score: EvalScore | undefined, turn: "w" | "b"): string {
  if (!score) return "—";
  const sign = turn === "w" ? 1 : -1;
  if (typeof score.mate === "number") {
    const mate = score.mate * sign;
    return mate > 0 ? `M${mate}` : `-M${Math.abs(mate)}`;
  }
  if (typeof score.cp === "number") {
    const cp = score.cp * sign;
    return (cp >= 0 ? "+" : "") + (cp / 100).toFixed(2);
  }
  return "—";
}

export function evalNumberText(value: number | null): string {
  if (value === null) return "—";
  if (Math.abs(value) >= 9000) {
    const mate = Math.abs(value) >= 10000 ? 0 : 10000 - Math.abs(value);
    return `${value > 0 ? "+" : "-"}M${mate || 1}`;
  }
  const cp = value / 100;
  return (cp >= 0 ? "+" : "") + cp.toFixed(2);
}
