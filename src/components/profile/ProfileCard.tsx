"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Card } from "@/components/ui/Primitives";
import { ConnectForm } from "@/components/profile/ConnectForm";
import { PROVIDER_LABEL } from "@/lib/external/profile";
import { useExternalProfile } from "@/lib/hooks/useExternalProfile";
import { formatRelative } from "@/lib/utils";
import { cn } from "@/lib/utils";

/**
 * Tarjeta de perfil: enlaza una cuenta pública de Lichess o Chess.com,
 * muestra sus ratings y permite importar la última partida al análisis.
 */
export function ProfileCard() {
  const router = useRouter();
  const { external, snapshot, loading, error, refresh, unlink } = useExternalProfile();
  const [confirmUnlink, setConfirmUnlink] = useState(false);

  const importLastGame = () => {
    const pgn = snapshot?.recentPgns[0];
    if (!pgn) return;
    sessionStorage.setItem("freechess:pending-pgn", pgn);
    router.push("/analizar");
  };

  if (!external) {
    return (
      <Card className="p-5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">Perfil externo</p>
          <Icon name="user" size={16} className="text-accent" />
        </div>
        <div className="mt-4">
          <ConnectForm variant="compact" />
        </div>
      </Card>
    );
  }

  return (
    <Card className="relative p-5">
      <div className="relative">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">
            {PROVIDER_LABEL[external.provider]}
          </p>
          <div className="flex items-center gap-1">
            <button
              type="button"
              className="btn btn-ghost btn-icon btn-sm"
              onClick={refresh}
              aria-label="Actualizar perfil"
              disabled={loading}
            >
              <Icon name="refresh" size={16} className={loading ? "animate-spin" : undefined} />
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-icon btn-sm"
              onClick={() => setConfirmUnlink((value) => !value)}
              aria-label="Desconectar cuenta"
            >
              <Icon name="x" size={16} />
            </button>
          </div>
        </div>

        <div className="mt-2 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <Icon name={external.provider === "lichess" ? "globe" : "target"} size={22} />
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-lg font-semibold">
              {snapshot?.displayName ?? external.username}
            </p>
            <p className="text-xs text-muted">
              {snapshot
                ? `Actualizado ${formatRelative(snapshot.fetchedAt)}`
                : loading
                  ? "Buscando perfil…"
                  : "Sin datos"}
            </p>
          </div>
        </div>

        {error ? (
          <p className="mt-3 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-xs font-semibold text-warning" role="status">
            {error}{" "}
            <button type="button" className="underline" onClick={refresh}>
              Reintentar
            </button>
          </p>
        ) : null}

        {snapshot ? (
          <>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {snapshot.ratings.slice(0, 4).map((rating) => (
                <div key={rating.key} className="rounded-xl border border-line bg-surface-2/70 px-3 py-2">
                  <p className="text-[0.625rem] font-bold uppercase tracking-wide text-muted">{rating.label}</p>
                  <p className="tabular text-lg font-bold leading-tight">{rating.rating}</p>
                </div>
              ))}
            </div>
            {snapshot.ratings.length === 0 ? (
              <p className="mt-3 text-xs text-muted">La cuenta aún no tiene partidas puntuadas.</p>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="chip">
                <Icon name="list" size={13} />
                {snapshot.gamesTotal != null
                  ? `${snapshot.gamesTotal} partidas`
                  : `${snapshot.recentPgns.length} recientes`}
              </span>
              <a
                href={snapshot.profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="chip chip-accent transition-transform hover:scale-105"
              >
                <Icon name="external" size={13} />
                Ver perfil
              </a>
            </div>

            {snapshot.recentPgns.length > 0 ? (
              <Button variant="primary" className="mt-4 w-full" icon="upload" onClick={importLastGame}>
                Importar última partida al análisis
              </Button>
            ) : null}
          </>
        ) : null}

        {confirmUnlink ? (
          <div className={cn("mt-4 rounded-lg border border-danger/40 bg-danger/10 p-3 text-xs")}>
            <p className="font-semibold text-danger">¿Desconectar {external.username}?</p>
            <div className="mt-2 flex gap-2">
              <button type="button" className="btn btn-danger btn-sm" onClick={() => void unlink()}>
                Desconectar
              </button>
              <button type="button" className="btn btn-sm" onClick={() => setConfirmUnlink(false)}>
                Cancelar
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </Card>
  );
}
