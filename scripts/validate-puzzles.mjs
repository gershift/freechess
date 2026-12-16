/**
 * Valida el banco de puzles con chess.js (legalidad) y Stockfish 19 Lite
 * (calidad de la solución). Genera src/lib/puzzles/puzzle-data.json.
 *
 * Uso: node scripts/validate-puzzles.mjs
 */
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { Chess } from "chess.js";

const require = createRequire(import.meta.url);
const raw = JSON.parse(readFileSync("src/lib/puzzles/puzzles-raw.json", "utf8"));

let current = null;
const engine = require("stockfish")("lite-single", (line) => {
  const text = String(line);
  if (text.startsWith("bestmove")) {
    const move = text.split(/\s+/)[1];
    const info = current?.lastInfo ?? null;
    const resolve = current?.resolve;
    current = null;
    resolve?.({ best: move, info });
    return;
  }
  if (text.startsWith("info") && current) {
    const tokens = text.split(/\s+/);
    const depth = Number(tokens[tokens.indexOf("depth") + 1]);
    const idx = tokens.indexOf("score");
    if (idx > 0 && Number.isFinite(depth)) {
      const kind = tokens[idx + 1];
      const value = Number(tokens[idx + 2]);
      current.lastInfo = { depth, kind, value };
    }
  }
});
engine.processCommand("uci");
engine.processCommand("setoption name MultiPV value 1");
engine.processCommand("setoption name UCI_LimitStrength value false");
engine.processCommand("isready");

function search(fen, depth = 12) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      current = null;
      reject(new Error("timeout"));
    }, 30000);
    current = {
      lastInfo: null,
      resolve: (value) => {
        clearTimeout(timer);
        resolve(value);
      },
    };
    engine.processCommand("position fen " + fen);
    engine.processCommand("go depth " + depth);
  });
}

function evalFromSolver(chess, solverColor) {
  // Se calcula con el motor en la posición final; aquí solo se usa para
  // determinar si el bando que resuelve entrega jaque mate.
  if (chess.isCheckmate()) return chess.turn() === solverColor ? "mate" : "mated";
  return "normal";
}

const out = [];
let rejected = 0;

for (const puzzle of raw) {
  try {
    const base = new Chess(puzzle.fen);
    const setup = base.move({
      from: puzzle.setupMove.slice(0, 2),
      to: puzzle.setupMove.slice(2, 4),
      promotion: puzzle.setupMove.slice(4) || undefined,
    });
    if (!setup) throw new Error("jugada de preparación ilegal");
    const startFen = base.fen();
    const solverColor = base.turn();

    const line = new Chess(startFen);
    const solutionSan = [];
    for (const uci of puzzle.solution) {
      const move = line.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        promotion: uci.slice(4) || undefined,
      });
      if (!move) throw new Error("solución ilegal: " + uci);
      solutionSan.push(move.san);
    }
    const finalFen = line.fen();
    const finalStatus = evalFromSolver(line, solverColor);

    const result = await search(startFen, 12);
    const bestUci = result.best;
    const bestInfo = result.info;
    const bestEval = bestInfo?.kind === "cp" ? bestInfo.value : bestInfo?.kind === "mate" ? (bestInfo.value > 0 ? 10000 : -10000) : null;

    // Evaluar la posición tras la primera jugada de la solución.
    const afterFirst = new Chess(startFen);
    const first = puzzle.solution[0];
    afterFirst.move({
      from: first.slice(0, 2),
      to: first.slice(2, 4),
      promotion: first.slice(4) || undefined,
    });
    const afterFirstFen = afterFirst.fen();
    const alt = await search(afterFirstFen, 10);
    const altInfo = alt.info;
    // La evaluación es desde el bando que mueve en afterFirst (el rival),
    // así que se invierte para obtener la perspectiva del solver.
    const altEval = altInfo?.kind === "cp" ? -altInfo.value : altInfo?.kind === "mate" ? (altInfo.value > 0 ? -10000 : 10000) : null;

    let valid = false;
    let reason = "";
    if (finalStatus === "mate") {
      valid = true;
      reason = "mate";
    } else if (bestEval !== null && bestEval >= 150 && (altEval === null || altEval >= 100)) {
      valid = true;
      reason = "ventaja";
    } else if (altEval !== null && altEval >= 150) {
      valid = true;
      reason = "alternativa";
    } else {
      reason = `eval best=${bestEval} alt=${altEval}`;
    }

    if (!valid) {
      rejected++;
      console.log("RECHAZADO", puzzle.id, reason, "best", bestUci, "sol", puzzle.solution[0]);
      continue;
    }

    out.push({
      id: puzzle.id,
      fen: startFen,
      setupFen: puzzle.fen,
      setupMove: puzzle.setupMove,
      solution: puzzle.solution,
      solutionSan,
      themes: puzzle.themes,
      themesRaw: puzzle.themesRaw,
      rating: puzzle.rating,
      popularity: puzzle.popularity,
      sourceUrl: puzzle.sourceUrl,
      source: puzzle.source,
      license: puzzle.license,
      openingTags: puzzle.openingTags,
      bestUci,
      bestEval,
      altEval,
      engineDepth: 12,
      validated: true,
      validationReason: reason,
    });
  } catch (error) {
    rejected++;
    console.log("ERROR", puzzle.id, error.message);
  }
}

out.sort((a, b) => a.rating - b.rating);
writeFileSync("src/lib/puzzles/puzzle-data.json", JSON.stringify(out, null, 2));
console.log(`Válidos: ${out.length} · Rechazados: ${rejected}`);
engine.terminate();
process.exit(0);
