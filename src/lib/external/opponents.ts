import type { ExternalProvider } from "@/lib/types";

/**
 * Datos públicos de los rivales para el historial: foto y país con bandera.
 *
 * - Lichess: `api/user/{u}` trae `profile.country` (ISO 3166-1 alpha-2).
 *   Lichess no tiene fotos de perfil: se muestra la inicial.
 * - Chess.com: `pub/player/{u}` trae `avatar` y el país como URL de la API
 *   (`.../country/XX`), del que se extrae el código.
 *
 * Todo se cachea en localStorage (foto como data URL de 128 px, bandera de
 * flagcdn como data URL) para que el historial funcione sin conexión y no
 * repita peticiones. flagcdn.com sirve banderas de dominio público.
 */

export interface OpponentInfo {
  username: string;
  avatar: string | null;
  country: string | null;
  /** Bandera del país como data URL cacheada (flagcdn, dominio público). */
  flag: string | null;
}

const CACHE_KEY = "freechess:opponents";
const MAX_CACHE = 120;
const FETCH_TIMEOUT_MS = 8000;

type ProviderApi = (username: string) => Promise<Omit<OpponentInfo, "flag">>;

function readCache(): Record<string, OpponentInfo> {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, OpponentInfo>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeCache(cache: Record<string, OpponentInfo>): void {
  try {
    const entries = Object.values(cache);
    const trimmed = entries.slice(-MAX_CACHE);
    const next: Record<string, OpponentInfo> = {};
    for (const entry of trimmed) next[`${entry.username.toLowerCase()}`] = entry;
    localStorage.setItem(CACHE_KEY, JSON.stringify(next));
  } catch {
    /* caché best-effort */
  }
}

async function fetchJson(url: string): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, { headers: { Accept: "application/json" }, signal: controller.signal });
    if (!response.ok) throw new Error(String(response.status));
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

/** Recorta la foto a un data URL cuadrado de 128 px, ligero para la caché. */
async function imageToDataUrl(url: string, size = 128): Promise<string | null> {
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
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      const side = Math.min(image.width, image.height);
      ctx.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, size, size);
      return canvas.toDataURL("image/jpeg", 0.8);
    } finally {
      URL.revokeObjectURL(bitmapUrl);
    }
  } catch {
    return null;
  }
}

interface LichessUser {
  username?: string;
  profile?: { country?: string };
}

interface ChesscomPlayer {
  username?: string;
  avatar?: string;
  country?: string;
  location?: string;
}

const lichessApi: ProviderApi = async (username) => {
  const user = (await fetchJson(`https://lichess.org/api/user/${username}`)) as LichessUser;
  return {
    username: user?.username ?? username,
    avatar: null,
    country: user?.profile?.country ?? null,
  };
};

const chesscomApi: ProviderApi = async (username) => {
  const player = (await fetchJson(`https://api.chess.com/pub/player/${username}`)) as ChesscomPlayer;
  // La API de Chess.com devuelve el país como URL: .../pub/country/XX
  const countryFromUrl = player?.country?.split("/").pop()?.toUpperCase() ?? null;
  const country = /^[A-Z]{2}$/.test(countryFromUrl ?? "") ? countryFromUrl : null;
  const avatar = player?.avatar && !player.avatar.includes("export") ? player.avatar : null;
  return {
    username: player?.username ?? username,
    avatar,
    country,
  };
};

/** Descarga los datos del rival y los deja en caché (clave: usuario). */
export async function fetchOpponentInfo(
  provider: ExternalProvider,
  username: string,
): Promise<OpponentInfo> {
  const key = username.toLowerCase();
  const cached = readCache()[key];
  if (cached) return cached;
  try {
    const info = await (provider === "lichess" ? lichessApi : chesscomApi)(username);
    const avatar = info.avatar ? await imageToDataUrl(info.avatar) : null;
    const flag = info.country ? await fetchFlagDataUrl(info.country) : null;
    const result: OpponentInfo = { username: info.username, avatar, country: info.country, flag };
    const cache = readCache();
    cache[key] = result;
    writeCache(cache);
    return result;
  } catch {
    // Sin datos (sin conexión, usuario borrado): inicial y sin bandera.
    return { username, avatar: null, country: null, flag: null };
  }
}

/** Descarga varios rivales con concurrencia limitada (no bombardea la API). */
export async function fetchOpponentsInfo(
  provider: ExternalProvider,
  usernames: string[],
  concurrency = 4,
): Promise<Map<string, OpponentInfo>> {
  const result = new Map<string, OpponentInfo>();
  const queue = [...new Set(usernames.map((name) => name.toLowerCase()))];
  const cache = readCache();
  const pending = queue.filter((name) => !cache[name]);
  for (const [name, info] of Object.entries(cache)) {
    if (queue.includes(name)) result.set(name, info);
  }
  let cursor = 0;
  const worker = async () => {
    while (cursor < pending.length) {
      const name = pending[cursor++];
      const info = await fetchOpponentInfo(provider, name);
      result.set(name, info);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, pending.length) }, worker));
  return result;
}

export function flagUrl(country: string): string {
  return `https://flagcdn.com/w40/${country.toLowerCase()}.png`;
}

/** Bandera como data URL cacheada (para que no dependa de la red). */
export async function fetchFlagDataUrl(country: string): Promise<string | null> {
  if (!/^[A-Za-z]{2}$/.test(country)) return null;
  return imageToDataUrl(flagUrl(country), 40);
}
