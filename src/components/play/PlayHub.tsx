"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Button } from "@/components/ui/Button";
import { Card, EmptyState } from "@/components/ui/Primitives";
import { useDbQuery } from "@/lib/hooks/useDbQuery";
import { deleteGame, listGames } from "@/lib/storage/db";
import { resultLabel, timeControlLabel } from "@/lib/chess/notation";
import { formatRelative } from "@/lib/utils";
import type { GameRecord } from "@/lib/types";

const MODES: { href: string; label: string; description: string; icon: IconName; color: string; accent?: boolean }[] = [
  { href: "/jugar/motor", label: "Contra el motor", description: "Diez niveles y reloj.", icon: "zap", color: "var(--c-play)", accent: true },
  { href: "/jugar/local", label: "Dos jugadores", description: "Mismo dispositivo.", icon: "play", color: "var(--c-play)" },
  { href: "/herramientas", label: "Desde una posición", description: "Edítala y practícala.", icon: "target", color: "var(--c-analysis)" },
  { href: "/analizar", label: "Analizar partida", description: "Carga una partida guardada.", icon: "analysis", color: "var(--c-analysis)" },
];

function outcomeOf(game: GameRecord): "V" | "E" | "D" | null {
  if (game.result === "1/2-1/2") return "E";
  if (game.result === "1-0" || game.result === "0-1") {
    if (!game.playerColor) return null;
    const winner = game.result === "1-0" ? "w" : "b";
    return game.playerColor === winner ? "V" : "D";
  }
  return null;
}

export function PlayHub() {
  const router = useRouter();
  const { data: games, loading, refresh } = useDbQuery(() => listGames(20), []);

  return (
    <div className="page space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em]" style={{ color: "var(--c-play)" }}>
          Jugar
        </p>
        <h1 className="page-title mt-1">Nueva partida.</h1>
      </div>

      <div className="grid-cards">
        {MODES.map((mode) => (
          <Link key={mode.href} href={mode.href} className="card group p-4">
            <div className="flex items-center justify-between">
              <div
                className="flex h-11 w-11 items-center justify-center rounded-xl"
                style={{ background: `color-mix(in srgb, ${mode.color} 15%, transparent)`, color: mode.color }}
              >
                <Icon name={mode.icon} size={21} />
              </div>
              <Icon name="arrow-right" size={16} className="text-muted transition-transform group-hover:translate-x-0.5" />
            </div>
            <h2 className="mt-3 font-display text-lg font-semibold">{mode.label}</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">{mode.description}</p>
          </Link>
        ))}
      </div>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="section-title">Partidas guardadas</h2>
          <span className="text-xs text-muted">{games?.length ?? 0}</span>
        </div>
        <Card>
          {loading ? (
            <p className="p-5 text-sm text-muted">Cargando…</p>
          ) : !games || games.length === 0 ? (
            <EmptyState
              icon={<Icon name="play" size={24} />}
              title="Aún no hay partidas"
              description="Juega contra el motor o en local y aparecerán aquí para analizar."
              action={
                <Link href="/jugar/motor" className="btn btn-primary btn-sm">
                  Jugar ahora
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-line">
              {games.map((game) => {
                const outcome = outcomeOf(game);
                const ongoing = game.mode === "engine" && game.result === "*";
                return (
                  <li key={game.id} className="flex items-center gap-3 px-3 py-3 sm:px-4">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[0.7rem] font-extrabold"
                      style={{
                        background:
                          outcome === "V"
                            ? "color-mix(in srgb, var(--success) 18%, transparent)"
                            : outcome === "D"
                              ? "color-mix(in srgb, var(--danger) 18%, transparent)"
                              : "color-mix(in srgb, var(--muted) 16%, transparent)",
                        color: outcome === "V" ? "var(--success)" : outcome === "D" ? "var(--danger)" : "var(--muted)",
                      }}
                      aria-hidden="true"
                    >
                      {ongoing ? <Icon name="play" size={13} /> : outcome ?? "·"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">
                        {game.title ?? (game.mode === "engine" ? "Contra el motor" : "Partida local")}
                      </p>
                      <p className="truncate text-xs text-muted tabular">
                        {resultLabel(game.result)} · {game.movesCount} jugadas
                        {game.timeControl ? ` · ${timeControlLabel(game.timeControl)}` : ""}
                      </p>
                    </div>
                    <span className="hidden text-xs text-muted sm:block">{formatRelative(game.updatedAt)}</span>
                    <div className="flex shrink-0 gap-1.5">
                      {ongoing ? (
                        <Button size="sm" icon="play" onClick={() => router.push(`/jugar/motor?resume=${game.id}`)}>
                          Continuar
                        </Button>
                      ) : null}
                      <Button size="sm" variant="primary" icon="analysis" onClick={() => router.push(`/analizar?game=${game.id}`)}>
                        Analizar
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        icon="trash"
                        aria-label="Eliminar partida"
                        onClick={() => {
                          void deleteGame(game.id).then(refresh);
                        }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </section>
    </div>
  );
}
