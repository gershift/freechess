"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchAvatarDataUrl,
  fetchExternalProfile,
  type ExternalProfileSnapshot,
} from "@/lib/external/profile";
import { externalGamesFromPgns } from "@/lib/external/import-games";
import { upsertGame } from "@/lib/storage/db";
import { useSettings } from "@/lib/hooks/useSettings";
import type { ExternalAccount } from "@/lib/types";

const FRESH_MS = 12 * 60 * 60 * 1000;

function snapshotKey(account: ExternalAccount): string {
  return `freechess:ext-snap:${account.provider}:${account.username.toLowerCase()}`;
}

function readSnapshot(account: ExternalAccount): ExternalProfileSnapshot | null {
  try {
    const raw = localStorage.getItem(snapshotKey(account));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ExternalProfileSnapshot;
    if (!parsed || parsed.username !== account.username) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeSnapshot(account: ExternalAccount, snapshot: ExternalProfileSnapshot): void {
  try {
    localStorage.setItem(snapshotKey(account), JSON.stringify(snapshot));
  } catch {
    /* caché best-effort */
  }
}

export function clearSnapshotCache(account: ExternalAccount): void {
  try {
    localStorage.removeItem(snapshotKey(account));
  } catch {
    /* sin importancia */
  }
}

/** Registra la cuenta enlazada en la lista de cuentas (sin duplicados). */
export async function addAccount(
  accounts: ExternalAccount[],
  account: ExternalAccount,
): Promise<ExternalAccount[]> {
  const key = (item: ExternalAccount) => `${item.provider}:${item.username.toLowerCase()}`;
  if (accounts.some((item) => key(item) === key(account))) return accounts;
  return [...accounts, account];
}

interface UseExternalProfileResult {
  external: ExternalAccount | null;
  snapshot: ExternalProfileSnapshot | null;
  loading: boolean;
  error: string | null;
  /** Partidas importadas la última vez que se aplicó el snapshot. */
  importedGames: number;
  refresh: () => void;
  unlink: () => Promise<void>;
}

/**
 * Lee la cuenta activa en ajustes, mantiene su snapshot con caché local y
 * aplica la importación completa: nombre, foto y últimas partidas quedan en
 * la app con la misma identidad que la cuenta. Cada cuenta tiene su propia
 * caché, así que el historial puede alternar entre ellas sin mezclar datos.
 */
export function useExternalProfile(): UseExternalProfileResult {
  const { settings, update } = useSettings();
  const external = settings.external;
  const [snapshotState, setSnapshotState] = useState<ExternalProfileSnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [importedGames, setImportedGames] = useState(0);
  // Sin cuenta enlazada no se muestra nada, aunque quede estado viejo.
  const snapshot = external ? snapshotState : null;
  const gamesImported = external ? importedGames : 0;

  /** Persiste la importación: nombre + foto + historial de la cuenta. */
  const applySnapshot = useCallback(
    async (account: ExternalAccount, next: ExternalProfileSnapshot): Promise<void> => {
      try {
        // 1) Nombre: el perfil pasa a ser el de la cuenta.
        if (next.displayName && next.displayName !== settings.profileName) {
          await update({ profileName: next.displayName.slice(0, 24) });
        }
        // 2) Foto: solo si aún no hay ninguna guardada.
        if (!settings.avatar && next.avatarUrl) {
          const dataUrl = await fetchAvatarDataUrl(next.avatarUrl);
          await update({ avatar: dataUrl ?? next.avatarUrl });
        }
        // 3) Historial: PGN → partidas guardadas con ids estables (sin duplicar).
        if (next.recentPgns.length > 0) {
          const records = externalGamesFromPgns(account.provider, next.username, next.recentPgns);
          await Promise.all(records.map((record) => upsertGame(record)));
          setImportedGames(records.length);
        }
      } catch {
        /* La importación es complementaria: el perfil ya quedó enlazado. */
      }
    },
    [settings.profileName, settings.avatar, update],
  );

  useEffect(() => {
    if (!external) return;
    let active = true;
    void (async () => {
      if (!active) return;
      const cached = readSnapshot(external);
      if (cached && Date.now() - cached.fetchedAt < FRESH_MS) {
        setSnapshotState(cached);
        setError(null);
        return;
      }
      if (cached) setSnapshotState(cached); // muestra datos viejos mientras refresca
      setLoading(true);
      try {
        const next = await fetchExternalProfile(external.provider, external.username);
        if (!active) return;
        setSnapshotState(next);
        writeSnapshot(external, next);
        setError(null);
        await applySnapshot(external, next);
      } catch (err) {
        if (!active) return;
        if (cached) setSnapshotState(cached);
        setError(err instanceof Error ? err.message : "No se pudo cargar el perfil.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- applySnapshot no debe reactivar la carga del perfil
  }, [external]);

  const refresh = useCallback(() => {
    if (!external) return;
    clearSnapshotCache(external);
    void (async () => {
      setLoading(true);
      try {
        const next = await fetchExternalProfile(external.provider, external.username);
        setSnapshotState(next);
        writeSnapshot(external, next);
        setError(null);
        await applySnapshot(external, next);
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudo cargar el perfil.");
      } finally {
        setLoading(false);
      }
    })();
  }, [external, applySnapshot]);

  const unlink = useCallback(async () => {
    if (!external) return;
    const remaining = settings.accounts.filter(
      (item) =>
        !(item.provider === external.provider && item.username.toLowerCase() === external.username.toLowerCase()),
    );
    await update({
      external: remaining[0] ?? null,
      accounts: remaining,
    });
    setSnapshotState(null);
    setImportedGames(0);
    if (remaining.length === 0) {
      clearSnapshotCache(external);
    }
  }, [external, settings.accounts, update]);

  return { external, snapshot, loading, error, importedGames: gamesImported, refresh, unlink };
}
