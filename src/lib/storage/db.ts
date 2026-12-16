import { type IDBPDatabase, openDB, type DBSchema } from "idb";
import type {
  ActivityEvent,
  GameRecord,
  PuzzleAttempt,
  SavedMistake,
  SavedPosition,
  Settings,
  SrsItem,
} from "@/lib/types";
import { DEFAULT_SETTINGS } from "@/lib/types";

interface FreeChessDB extends DBSchema {
  games: {
    key: string;
    value: GameRecord;
    indexes: { "by-updated": number };
  };
  settings: {
    key: string;
    value: Settings;
  };
  attempts: {
    key: number;
    value: PuzzleAttempt;
    indexes: { "by-puzzle": string; "by-at": number };
  };
  srs: {
    key: string;
    value: SrsItem;
    indexes: { "by-due": number };
  };
  positions: {
    key: string;
    value: SavedPosition;
    indexes: { "by-updated": number };
  };
  activity: {
    key: number;
    value: ActivityEvent;
    indexes: { "by-at": number };
  };
  mistakes: {
    key: string;
    value: SavedMistake;
    indexes: { "by-at": number };
  };
}

let dbPromise: Promise<IDBPDatabase<FreeChessDB>> | null = null;

export function getDb(): Promise<IDBPDatabase<FreeChessDB>> {
  if (!dbPromise) {
    dbPromise = openDB<FreeChessDB>("freechess", 1, {
      upgrade(db) {
        const games = db.createObjectStore("games", { keyPath: "id" });
        games.createIndex("by-updated", "updatedAt");
        db.createObjectStore("settings", { keyPath: "theme" });
        const attempts = db.createObjectStore("attempts", {
          keyPath: "id",
          autoIncrement: true,
        });
        attempts.createIndex("by-puzzle", "puzzleId");
        attempts.createIndex("by-at", "at");
        const srs = db.createObjectStore("srs", { keyPath: "key" });
        srs.createIndex("by-due", "dueAt");
        const positions = db.createObjectStore("positions", { keyPath: "id" });
        positions.createIndex("by-updated", "updatedAt");
        const activity = db.createObjectStore("activity", {
          keyPath: "id",
          autoIncrement: true,
        });
        activity.createIndex("by-at", "at");
        const mistakes = db.createObjectStore("mistakes", { keyPath: "id" });
        mistakes.createIndex("by-at", "createdAt");
      },
    });
  }
  return dbPromise;
}

const DB_EVENT = "freechess:db-changed";

export function notifyDbChanged() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(DB_EVENT));
}

export function subscribeDb(listener: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  window.addEventListener(DB_EVENT, listener);
  return () => window.removeEventListener(DB_EVENT, listener);
}

export async function getSettings(): Promise<Settings> {
  const db = await getDb();
  const stored = await db.get("settings", "app");
  if (!stored) {
    await db.put("settings", { ...DEFAULT_SETTINGS, theme: "app" } as unknown as Settings);
    return { ...DEFAULT_SETTINGS };
  }
  return { ...DEFAULT_SETTINGS, ...stored };
}

export async function saveSettings(patch: Partial<Settings>): Promise<Settings> {
  const db = await getDb();
  const current = await getSettings();
  const next = { ...current, ...patch };
  await db.put("settings", next);
  notifyDbChanged();
  return next;
}

export async function listGames(limit = 50): Promise<GameRecord[]> {
  const db = await getDb();
  const all = await db.getAllFromIndex("games", "by-updated");
  return all.reverse().slice(0, limit);
}

export async function getGame(id: string): Promise<GameRecord | undefined> {
  const db = await getDb();
  return db.get("games", id);
}

export async function upsertGame(game: GameRecord): Promise<void> {
  const db = await getDb();
  // Fusiona con lo guardado: reimportar una partida de la cuenta enlazada no
  // debe borrar la precisión obtenida al revisarla, ni campos que la versión
  // importada no traiga.
  const existing = await db.get("games", game.id);
  const merged = existing
    ? { ...existing, ...Object.fromEntries(Object.entries(game).filter(([, v]) => v !== undefined)) }
    : game;
  await db.put("games", merged);
  notifyDbChanged();
}

export async function deleteGame(id: string): Promise<void> {
  const db = await getDb();
  await db.delete("games", id);
  notifyDbChanged();
}

export async function recordAttempt(attempt: Omit<PuzzleAttempt, "id">): Promise<number> {
  const db = await getDb();
  const id = await db.add("attempts", attempt as PuzzleAttempt);
  notifyDbChanged();
  return id;
}

export async function listAttempts(limit = 200): Promise<PuzzleAttempt[]> {
  const db = await getDb();
  const all = await db.getAllFromIndex("attempts", "by-at");
  return all.reverse().slice(0, limit);
}

export async function listAttemptsForPuzzle(puzzleId: string): Promise<PuzzleAttempt[]> {
  const db = await getDb();
  return db.getAllFromIndex("attempts", "by-puzzle", puzzleId);
}

export async function getSrsItem(key: string): Promise<SrsItem | undefined> {
  const db = await getDb();
  return db.get("srs", key);
}

export async function upsertSrsItem(item: SrsItem): Promise<void> {
  const db = await getDb();
  await db.put("srs", item);
  notifyDbChanged();
}

export async function deleteSrsItem(key: string): Promise<void> {
  const db = await getDb();
  await db.delete("srs", key);
  notifyDbChanged();
}

export async function listSrs(): Promise<SrsItem[]> {
  const db = await getDb();
  return db.getAll("srs");
}

export async function listDueSrs(now = Date.now()): Promise<SrsItem[]> {
  const db = await getDb();
  const all = await db.getAll("srs");
  return all.filter((item) => item.dueAt <= now).sort((a, b) => a.dueAt - b.dueAt);
}

export async function savePosition(position: SavedPosition): Promise<void> {
  const db = await getDb();
  await db.put("positions", position);
  notifyDbChanged();
}

export async function listPositions(): Promise<SavedPosition[]> {
  const db = await getDb();
  const all = await db.getAllFromIndex("positions", "by-updated");
  return all.reverse();
}

export async function deletePosition(id: string): Promise<void> {
  const db = await getDb();
  await db.delete("positions", id);
  notifyDbChanged();
}

export async function recordActivity(event: Omit<ActivityEvent, "id">): Promise<void> {
  const db = await getDb();
  await db.add("activity", event as ActivityEvent);
  notifyDbChanged();
}

export async function listActivity(limit = 100): Promise<ActivityEvent[]> {
  const db = await getDb();
  const all = await db.getAllFromIndex("activity", "by-at");
  return all.reverse().slice(0, limit);
}

export async function activitySince(since: number): Promise<ActivityEvent[]> {
  const db = await getDb();
  const all = await db.getAllFromIndex("activity", "by-at");
  return all.filter((event) => event.at >= since);
}

export async function saveMistake(mistake: SavedMistake): Promise<void> {
  const db = await getDb();
  await db.put("mistakes", mistake);
  notifyDbChanged();
}

export async function listMistakes(limit = 50): Promise<SavedMistake[]> {
  const db = await getDb();
  const all = await db.getAllFromIndex("mistakes", "by-at");
  return all.reverse().slice(0, limit);
}

export async function deleteMistake(id: string): Promise<void> {
  const db = await getDb();
  await db.delete("mistakes", id);
  notifyDbChanged();
}

export interface ExportPayload {
  version: 1;
  exportedAt: number;
  games: GameRecord[];
  attempts: PuzzleAttempt[];
  srs: SrsItem[];
  positions: SavedPosition[];
  activity: ActivityEvent[];
  mistakes: SavedMistake[];
  settings?: Settings;
}

export async function exportData(): Promise<ExportPayload> {
  const db = await getDb();
  const [games, attempts, srs, positions, activity, mistakes] = await Promise.all([
    db.getAll("games"),
    db.getAll("attempts"),
    db.getAll("srs"),
    db.getAll("positions"),
    db.getAll("activity"),
    db.getAll("mistakes"),
  ]);
  return {
    version: 1,
    exportedAt: Date.now(),
    games,
    attempts,
    srs,
    positions,
    activity,
    mistakes,
    settings: await getSettings(),
  };
}

export async function importData(payload: unknown): Promise<{ ok: boolean; error?: string }> {
  if (!payload || typeof payload !== "object") return { ok: false, error: "Archivo inválido." };
  const data = payload as Partial<ExportPayload>;
  if (data.version !== 1) return { ok: false, error: "Versión de respaldo no compatible." };
  const db = await getDb();
  const tx = db.transaction(
    ["games", "attempts", "srs", "positions", "activity", "mistakes", "settings"],
    "readwrite",
  );
  try {
    if (Array.isArray(data.games)) for (const game of data.games) await tx.objectStore("games").put(game);
    if (Array.isArray(data.attempts)) {
      const store = tx.objectStore("attempts");
      for (const attempt of data.attempts) {
        const { id, ...rest } = attempt;
        void id;
        await store.add(rest);
      }
    }
    if (Array.isArray(data.srs)) for (const item of data.srs) await tx.objectStore("srs").put(item);
    if (Array.isArray(data.positions)) for (const pos of data.positions) await tx.objectStore("positions").put(pos);
    if (Array.isArray(data.activity)) {
      const store = tx.objectStore("activity");
      for (const event of data.activity) {
        const { id, ...rest } = event;
        void id;
        await store.add(rest);
      }
    }
    if (Array.isArray(data.mistakes)) for (const mistake of data.mistakes) await tx.objectStore("mistakes").put(mistake);
    await tx.done;
    notifyDbChanged();
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "No se pudo importar." };
  }
}

export async function wipeData(): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(
    ["games", "attempts", "srs", "positions", "activity", "mistakes"],
    "readwrite",
  );
  await Promise.all([
    tx.objectStore("games").clear(),
    tx.objectStore("attempts").clear(),
    tx.objectStore("srs").clear(),
    tx.objectStore("positions").clear(),
    tx.objectStore("activity").clear(),
    tx.objectStore("mistakes").clear(),
  ]);
  await tx.done;
  notifyDbChanged();
}
