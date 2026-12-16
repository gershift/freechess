import { readFileSync } from "node:fs";
import { Chess } from "chess.js";
const src = readFileSync("src/lib/openings/data.ts", "utf8");
// Extract the array body between "export const OPENINGS" and "];"
const start = src.indexOf("export const OPENINGS");
const body = src.slice(src.indexOf("[", start), src.indexOf("];", start) + 1);
// Convert TS-ish object literals to JSON by evaluating in a sandbox.
const OpeningLines = new Function("return " + body)();
let ok = 0;
for (const line of OpeningLines) {
  const chess = new Chess();
  let error = null;
  for (const san of line.moves) {
    try { if (!chess.move(san)) error = "illegal " + san; }
    catch (e) { error = "error " + san + ": " + e.message; break; }
  }
  if (error) console.log("BAD", line.id, line.name, error);
  else { ok++; console.log("OK", line.id, line.eco, line.name, line.moves.length, chess.fen()); }
}
console.log("valid", ok, "of", OpeningLines.length);
