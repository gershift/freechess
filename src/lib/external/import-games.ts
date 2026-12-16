import { Chess } from "chess.js";
import { OPENINGS } from "@/lib/openings/data";
import type { Color, ExternalProvider, GameCategory, GameRecord, GameResult } from "@/lib/types";

/**
 * Convierte los PGN públicos de la cuenta enlazada (Lichess o Chess.com) en
 * partidas guardadas: aparecen en el historial del perfil y se pueden
 * analizar con un toque, igual que las jugadas en local.
 *
 * Los identificadores son estables (URL de la partida en la plataforma o
 * fecha+rivales), así que reimportar no duplica nada.
 */

const VALID_RESULTS: GameResult[] = ["1-0", "0-1", "1/2-1/2", "*"];

function pgnHeaders(pgn: string): Record<string, string> {
  const headers: Record<string, string> = {};
  const re = /^\[(\w+)\s+"(.*)"\]\s*$/gm;
  let match: RegExpExecArray | null;
  while ((match = re.exec(pgn)) !== null) {
    headers[match[1]] = match[2];
  }
  return headers;
}

function sanMovesOf(pgn: string): string[] {
  try {
    const chess = new Chess();
    chess.loadPgn(pgn);
    return chess.history();
  } catch {
    return [];
  }
}

/** "600+0" (segundos) → "10 min"; "270+3" → "4.5 min + 3 s"; "86400" → "1 día". */
export function timeControlFromHeader(raw?: string): string | undefined {
  if (!raw || raw === "-" || raw === "?") return undefined;
  const [baseRaw, incRaw] = raw.split("+");
  const base = Number(baseRaw);
  const inc = Number(incRaw ?? 0);
  if (!Number.isFinite(base) || base <= 0) return undefined;
  const minutes = base / 60;
  let label: string;
  if (minutes >= 1440) {
    label = `${Math.round(minutes / 1440)} d`;
  } else if (minutes >= 60) {
    label = `${Math.round(minutes / 60)} h`;
  } else if (minutes >= 1) {
    label = minutes >= 10 ? `${Math.round(minutes)} min` : `${Math.round(minutes * 10) / 10} min`;
  } else {
    label = `${base} s`;
  }
  if (Number.isFinite(inc) && inc > 0 && minutes < 60) {
    return `${label} + ${inc} s`;
  }
  return label;
}

/**
 * Categoría de ritmo a partir del control de tiempo en segundos, como en
 * chess.com/Lichess: bala < 3 min, blitz 3–10, rápido 10–30, clásico 30+,
 * diaria a partir de un día.
 */
export function categoryFromTimeControl(raw?: string): GameCategory | undefined {
  if (!raw || raw === "-" || raw === "?") return undefined;
  const base = Number(raw.split("+")[0]);
  if (!Number.isFinite(base) || base <= 0) return undefined;
  const inc = Number(raw.split("+")[1] ?? 0) || 0;
  // Duración estimada al estilo lichess (base + 40 jugadas × incremento).
  const estimated = base + 40 * inc;
  if (base >= 86400) return "daily";
  if (estimated < 180) return "bullet";
  if (estimated < 600) return "blitz";
  if (estimated < 1800) return "rapid";
  return "classical";
}

/** Apertura jugada: prefiere la cabecera Opening y usa ECO como respaldo. */
export function openingFromHeaders(headers: Record<string, string>): string | undefined {
  const opening = (headers.Opening ?? headers.Variation ?? "").trim();
  const eco = (headers.ECO ?? "").trim();
  if (opening) return opening.slice(0, 60);
  if (eco && /^[A-E]\d{2}$/.test(eco)) return `ECO ${eco}`;
  return undefined;
}

/**
 * Apertura reconocida por las jugadas cuando el PGN no trae cabeceras de
 * apertura (caso de Lichess): casa el inicio de la partida con el
 * repertorio local y devuelve la línea con mayor coincidencia.
 */
export function openingFromMoves(sanMoves: string[]): string | undefined {
  if (sanMoves.length < 3) return undefined;
  let best: { matched: number; label: string } | null = null;
  for (const line of OPENINGS) {
    const limit = Math.min(line.moves.length, sanMoves.length);
    let matched = 0;
    while (matched < limit && line.moves[matched] === sanMoves[matched]) matched++;
    if (matched >= 4 && (!best || matched > best.matched)) {
      best = {
        matched,
        label: line.variation ? `${line.name} · ${line.variation}` : line.name,
      };
    }
  }
  return best ? best.label.slice(0, 60) : undefined;
}

function timestampFromHeader(headers: Record<string, string>, fallback: number): number {
  const date = headers.Date ?? headers.UTCDate;
  const time = headers.UTCTime;
  if (date && /^\d{4}\.\d{2}\.\d{2}$/.test(date)) {
    const [y, m, d] = date.split(".").map(Number);
    const hh = time && /^\d{2}:\d{2}:\d{2}$/.test(time) ? Number(time.slice(0, 2)) : 12;
    const mm = time && /^\d{2}:\d{2}:\d{2}$/.test(time) ? Number(time.slice(3, 5)) : 0;
    return Date.UTC(y, m - 1, d, hh, mm);
  }
  return fallback;
}

function stableId(provider: ExternalProvider, headers: Record<string, string>, index: number): string {
  const link = headers.Site ?? headers.Link ?? "";
  const slug = link.replace(/\/+$/, "").split("/").pop();
  if (slug && /^[A-Za-z0-9_-]{4,}$/.test(slug)) return `ext:${provider}:${slug.toLowerCase()}`;
  const seed = `${headers.Date ?? ""}|${headers.White ?? ""}|${headers.Black ?? ""}|${index}`;
  return `ext:${provider}:${seed.replace(/[^A-Za-z0-9|:-]/g, "").toLowerCase()}`;
}

function cleanName(name: string | undefined): string | undefined {
  const trimmed = (name ?? "").trim().replace(/^AI\b/i, "").trim();
  return trimmed ? trimmed.slice(0, 40) : undefined;
}

export function externalGamesFromPgns(
  provider: ExternalProvider,
  username: string,
  pgns: string[],
): GameRecord[] {
  const now = Date.now();
  const me = username.toLowerCase();
  const records: GameRecord[] = [];
  pgns.forEach((pgn, index) => {
    const headers = pgnHeaders(pgn);
    const sanMoves = sanMovesOf(pgn);
    const movesCount = sanMoves.length;
    if (movesCount === 0) return;
    const white = cleanName(headers.White) ?? "Blancas";
    const black = cleanName(headers.Black) ?? "Negras";
    const playedWhite = white.toLowerCase() === me;
    const playedBlack = black.toLowerCase() === me;
    if (!playedWhite && !playedBlack) {
      // La API de partidas es del usuario enlazado; si el nombre no coincide
      // por mayúsculas no pasa nada, pero si es otra cuenta la descartamos.
      if (provider === "lichess") return;
    }
    const playerColor: Color | undefined = playedWhite ? "w" : playedBlack ? "b" : undefined;
    const opponent = playerColor === "w" ? black : white;
    const opponentElo =
      playerColor === "w" ? (headers.BlackElo || undefined) : (headers.WhiteElo || undefined);
    const myEloRaw = playerColor === "w" ? headers.WhiteElo : headers.BlackElo;
    const myElo = myEloRaw && Number.isFinite(Number(myEloRaw)) ? Number(myEloRaw) : undefined;
    const result = (VALID_RESULTS as string[]).includes(headers.Result ?? "")
      ? (headers.Result as GameResult)
      : "*";
    const at = timestampFromHeader(headers, now - index);
    records.push({
      id: stableId(provider, headers, index),
      mode: "local",
      pgn,
      result,
      playerColor,
      timeControl: timeControlFromHeader(headers.TimeControl),
      createdAt: at,
      updatedAt: at,
      movesCount,
      title: opponent ? `vs ${opponent}` : undefined,
      source: provider,
      account: me,
      opponent,
      opponentElo,
      sourceUrl: headers.Site ?? headers.Link ?? undefined,
      category: categoryFromTimeControl(headers.TimeControl),
      opening: openingFromHeaders(headers) ?? openingFromMoves(sanMoves),
      eco: headers.ECO || undefined,
      myElo,
    });
  });
  return records;
}
