import type { ExternalProvider } from "@/lib/types";

/**
 * Perfil de una cuenta pública de Lichess o Chess.com.
 *
 * Solo se usan APIs públicas de solo lectura (sin claves, sin contraseñas):
 * - Lichess: https://lichess.org/api y https://lichess.org/api/games/user/{u}
 * - Chess.com: https://api.chess.com/pub/player/{u}
 * Ambas respuestas viajan con CORS abierto, así que el navegador puede
 * consultarlas directamente; si no hay red, la app sigue funcionando igual.
 */

export interface ExternalRating {
  key: string;
  label: string;
  rating: number;
  games?: number;
}

export interface ExternalProfileSnapshot {
  provider: ExternalProvider;
  username: string;
  displayName: string;
  profileUrl: string;
  /** Foto pública de la cuenta (Chess.com la sirve; Lichess no publica fotos). */
  avatarUrl: string | null;
  ratings: ExternalRating[];
  gamesTotal: number | null;
  record: { wins: number | null; losses: number | null; draws: number | null };
  recentPgns: string[];
  fetchedAt: number;
}

export const PROVIDER_LABEL: Record<ExternalProvider, string> = {
  lichess: "Lichess",
  chesscom: "Chess.com",
};

export const PROVIDER_URL: Record<ExternalProvider, string> = {
  lichess: "https://lichess.org",
  chesscom: "https://www.chess.com",
};

const USERNAME_RE = /^[A-Za-z0-9_-]{3,30}$/;
const FETCH_TIMEOUT_MS = 10000;

export class ExternalProfileError extends Error {
  readonly status: number | null;

  constructor(message: string, status: number | null = null) {
    super(message);
    this.name = "ExternalProfileError";
    this.status = status;
  }
}

export function normalizeUsername(input: string): string {
  return input.trim().replace(/^@+/, "").replace(/\s+/g, "");
}

export function validUsername(username: string): boolean {
  return USERNAME_RE.test(normalizeUsername(username));
}

async function fetchJson(url: string, accept: string): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      headers: { Accept: accept },
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new ExternalProfileError(
        response.status === 404 ? "Usuario no encontrado en la plataforma." : "La plataforma respondió con un error.",
        response.status,
      );
    }
    return await response.json();
  } catch (error) {
    if (error instanceof ExternalProfileError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ExternalProfileError("La plataforma tardó demasiado en responder.");
    }
    throw new ExternalProfileError("No se pudo contactar con la plataforma. Revisa tu conexión.");
  } finally {
    clearTimeout(timer);
  }
}

async function fetchText(url: string, accept: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, { headers: { Accept: accept }, signal: controller.signal });
    if (!response.ok) throw new ExternalProfileError("No se pudieron descargar las partidas.", response.status);
    return await response.text();
  } catch (error) {
    if (error instanceof ExternalProfileError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ExternalProfileError("La descarga de partidas tardó demasiado.");
    }
    throw new ExternalProfileError("No se pudieron descargar las partidas.");
  } finally {
    clearTimeout(timer);
  }
}

/* ── Mapeadores (puros, testeables) ─────────────────────────────────── */

interface PerfEntry {
  rating?: number;
  games?: number;
  prov?: boolean;
}

export function ratingsFromLichess(perfs: Record<string, PerfEntry> | undefined): ExternalRating[] {
  if (!perfs) return [];
  const order: { key: string; label: string }[] = [
    { key: "bullet", label: "Bullet" },
    { key: "blitz", label: "Blitz" },
    { key: "rapid", label: "Rapidas" },
    { key: "classical", label: "Clásicas" },
    { key: "puzzle", label: "Puzles" },
  ];
  const ratings: ExternalRating[] = [];
  for (const { key, label } of order) {
    const perf = perfs[key];
    if (perf && typeof perf.rating === "number" && perf.rating > 0) {
      ratings.push({ key, label, rating: perf.rating, games: perf.games ?? 0 });
    }
  }
  return ratings;
}

interface ChesscomStatBucket {
  last?: { rating?: number };
  record?: { win?: number; loss?: number; draw?: number };
}

export function ratingsFromChesscom(stats: Record<string, ChesscomStatBucket> | undefined): ExternalRating[] {
  if (!stats) return [];
  const order: { key: string; label: string }[] = [
    { key: "chess_bullet", label: "Bullet" },
    { key: "chess_blitz", label: "Blitz" },
    { key: "chess_rapid", label: "Rapid" },
    { key: "chess_daily", label: "Diarias" },
    { key: "tactics", label: "Táctica" },
  ];
  const ratings: ExternalRating[] = [];
  for (const { key, label } of order) {
    const bucket = stats[key];
    const rating = bucket?.last?.rating;
    if (typeof rating === "number" && rating > 0) {
      ratings.push({ key, label, rating });
    }
  }
  return ratings;
}

/* ── Fetchers ───────────────────────────────────────────────────────── */

interface LichessUser {
  username?: string;
  title?: string;
  closed?: boolean;
  url?: string;
  perfs?: Record<string, PerfEntry>;
  count?: { all?: number; win?: number; loss?: number; draw?: number; rated?: number };
}

function splitLichessPgn(text: string): string[] {
  return text
    .split(/\n\s*\n(?=\[Event )/)
    .map((game) => game.trim())
    .filter((game) => game.length > 0)
    .filter((game) => /^\[Event/m.test(game));
}

async function fetchLichessProfile(username: string): Promise<ExternalProfileSnapshot> {
  const user = (await fetchJson(`https://lichess.org/api/user/${username}`, "application/json")) as LichessUser;
  if (!user || user.closed) {
    throw new ExternalProfileError("La cuenta existe pero está cerrada.");
  }
  const ratings = ratingsFromLichess(user.perfs);
  // Las partidas son un extra: si fallan (red, límite, bloqueo de UA),
  // el perfil se conecta igualmente con los ratings.
  let recentPgns: string[] = [];
  try {
    recentPgns = splitLichessPgn(
      await fetchText(
        `https://lichess.org/api/games/user/${encodeURIComponent(username)}?max=20&moves=true&tags=true`,
        "application/x-chess-pgn",
      ),
    ).slice(0, 20);
  } catch {
    recentPgns = [];
  }
  return {
    provider: "lichess",
    username: user.username ?? username,
    displayName: user.title ? `${user.title} ${user.username ?? username}` : (user.username ?? username),
    profileUrl: user.url ?? `https://lichess.org/@/${encodeURIComponent(username)}`,
    avatarUrl: null,
    ratings,
    gamesTotal: user.count?.all ?? null,
    record: {
      wins: user.count?.win ?? null,
      losses: user.count?.loss ?? null,
      draws: user.count?.draw ?? null,
    },
    recentPgns,
    fetchedAt: Date.now(),
  };
}

interface ChesscomPlayer {
  username?: string;
  name?: string;
  title?: string;
  url?: string;
  avatar?: string;
  status?: string;
}

interface ChesscomArchiveGame {
  pgn?: string;
  end_time?: number;
}

async function fetchChesscomProfile(username: string): Promise<ExternalProfileSnapshot> {
  const player = (await fetchJson(
    `https://api.chess.com/pub/player/${encodeURIComponent(username)}`,
    "application/json",
  )) as ChesscomPlayer;
  if (!player || !player.username) throw new ExternalProfileError("Usuario no encontrado en Chess.com.", 404);
  const stats = (await fetchJson(
    `https://api.chess.com/pub/player/${encodeURIComponent(username)}/stats`,
    "application/json",
  )) as Record<string, ChesscomStatBucket>;
  const ratings = ratingsFromChesscom(stats);

  const archives = (await fetchJson(
    `https://api.chess.com/pub/player/${encodeURIComponent(username)}/games/archives`,
    "application/json",
  )) as { archives?: string[] };
  const recentPgns: string[] = [];
  try {
    if (Array.isArray(archives.archives) && archives.archives.length > 0) {
      const monthGames = (await fetchJson(archives.archives[archives.archives.length - 1], "application/json")) as {
        games?: ChesscomArchiveGame[];
      };
      const games = [...(monthGames.games ?? [])].sort((a, b) => (b.end_time ?? 0) - (a.end_time ?? 0));
      for (const game of games.slice(0, 20)) {
        if (game.pgn && game.pgn.trim()) recentPgns.push(game.pgn.trim());
      }
    }
  } catch {
    // Las partidas son opcionales: el resto del perfil ya se cargó.
  }
  return {
    provider: "chesscom",
    username: player.username,
    displayName: player.name ? `${player.title ? player.title + " " : ""}${player.name}` : player.username,
    profileUrl: player.url ?? `https://www.chess.com/member/${encodeURIComponent(username)}`,
    avatarUrl: player.avatar ?? null,
    ratings,
    gamesTotal: null,
    record: { wins: null, losses: null, draws: null },
    recentPgns,
    fetchedAt: Date.now(),
  };
}

export async function fetchExternalProfile(
  provider: ExternalProvider,
  rawUsername: string,
): Promise<ExternalProfileSnapshot> {
  const username = normalizeUsername(rawUsername);
  if (!validUsername(username)) {
    throw new ExternalProfileError("Escribe un nombre de usuario válido (3–30 caracteres).");
  }
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    throw new ExternalProfileError("Ahora mismo estás sin conexión. Podrás conectar la cuenta más tarde.");
  }
  return provider === "lichess" ? fetchLichessProfile(username) : fetchChesscomProfile(username);
}

/**
 * Descarga la foto pública de la cuenta y la normaliza a un data URL
 * cuadrado de 256 px, ligero para guardarlo en IndexedDB. Devuelve null
 * si la descarga o el decodificado fallan (no rompe el flujo de conexión).
 */
export async function fetchAvatarDataUrl(url: string): Promise<string | null> {
  if (typeof window === "undefined") return null;
  try {
    const response = await fetch(url, { mode: "cors" });
    if (!response.ok) return null;
    const blob = await response.blob();
    if (!blob.type.startsWith("image/")) return null;
    const bitmapUrl = URL.createObjectURL(blob);
    try {
      const image = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new window.Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error("no image"));
        img.src = bitmapUrl;
      });
      const canvas = document.createElement("canvas");
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      const side = Math.min(image.width, image.height);
      ctx.drawImage(
        image,
        (image.width - side) / 2,
        (image.height - side) / 2,
        side,
        side,
        0,
        0,
        256,
        256,
      );
      return canvas.toDataURL("image/jpeg", 0.85);
    } finally {
      URL.revokeObjectURL(bitmapUrl);
    }
  } catch {
    return null;
  }
}
