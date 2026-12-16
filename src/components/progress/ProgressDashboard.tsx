"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { Badge, Card, EmptyState } from "@/components/ui/Primitives";
import { useDbQuery } from "@/lib/hooks/useDbQuery";
import { useNow } from "@/lib/hooks/useNow";
import { listActivity, listAttempts, listGames, listMistakes, listSrs } from "@/lib/storage/db";
import { activityByDay, computeStreak, gameStats, puzzleStats, weeklySummary } from "@/lib/stats";
import { PUZZLES } from "@/lib/puzzles/data";
import { OPENINGS } from "@/lib/openings/data";
import { formatDate, formatMinutes } from "@/lib/utils";

export function ProgressDashboard() {
  const { data: attempts } = useDbQuery(() => listAttempts(500), []);
  const { data: activity } = useDbQuery(() => listActivity(500), []);
  const { data: games } = useDbQuery(() => listGames(100), []);
  const { data: mistakes } = useDbQuery(() => listMistakes(20), []);
  const { data: srs } = useDbQuery(() => listSrs(), []);

  const now = useNow();
  const stats = puzzleStats(attempts ?? [], PUZZLES, now);
  const gamesStats = gameStats(games ?? []);
  const weekly = weeklySummary(activity ?? [], attempts ?? [], PUZZLES, now);
  const days = activityByDay(activity ?? [], 14, now);
  const streak = computeStreak(activity ?? [], now);
  const maxSeconds = Math.max(60, ...days.map((day) => day.seconds));
  const due = (srs ?? []).filter((item) => item.dueAt <= now).length;
  const studiedOpenings = (srs ?? []).filter((item) => item.kind === "opening").length;

  return (
    <div className="page space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">Progreso</p>
          <h1 className="page-title mt-1">Tu evolución, sin humo.</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            Datos locales de tu práctica. Las métricas son una guía, no un veredicto sobre tu nivel.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge tone="accent"><Icon name="flame" size={13} /> {streak.current} días</Badge>
          <Badge>{formatMinutes(weekly.seconds)} esta semana</Badge>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "Puzles resueltos", value: String(stats.solved) },
          { label: "Acierto", value: `${stats.accuracy}%` },
          { label: "Partidas", value: String(gamesStats.total) },
          { label: "Repertorio", value: `${studiedOpenings}/${OPENINGS.length}` },
          { label: "Repasos", value: String(due) },
          { label: "Racha", value: `${streak.current} d` },
        ].map((item) => (
          <Card key={item.label} className="p-3">
            <p className="tabular text-xl font-bold">{item.value}</p>
            <p className="mt-0.5 text-[0.65rem] uppercase tracking-wide text-muted">{item.label}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="section-title">Actividad · 14 días</h2>
            <span className="text-xs text-muted">minutos</span>
          </div>
          <div className="mt-4 flex h-32 items-end gap-1.5">
            {days.map((day) => (
              <div key={day.key} className="flex flex-1 flex-col items-center gap-1">
                <div
                  className="w-full rounded-t-md bg-accent/70"
                  style={{ height: `${Math.max(2, (day.seconds / maxSeconds) * 100)}%`, opacity: day.seconds ? 1 : 0.25 }}
                  title={`${day.label}: ${formatMinutes(day.seconds)}`}
                />
                <span className="text-[0.55rem] text-muted">{day.label.split(" ")[0]}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="section-title">Resumen semanal</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-muted">Puzles resueltos</p>
              <p className="tabular text-2xl font-bold">{weekly.puzzles}</p>
            </div>
            <div>
              <p className="text-muted">Partidas jugadas</p>
              <p className="tabular text-2xl font-bold">{weekly.games}</p>
            </div>
            <div>
              <p className="text-muted">Revisiones</p>
              <p className="tabular text-2xl font-bold">{weekly.reviews}</p>
            </div>
            <div>
              <p className="text-muted">Tema más practicado</p>
              <p className="truncate text-sm font-semibold">{weekly.topTheme ?? "Sin datos"}</p>
            </div>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-muted">
            Mejor racha: {streak.best} días. Las metas son opcionales y no penalizan un día sin práctica.
          </p>
        </Card>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="section-title">Rendimiento por tema</h2>
          {stats.byTheme.length === 0 ? (
            <p className="mt-3 text-sm text-muted">Resuelve puzles para ver tu rendimiento por tema.</p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {stats.byTheme.slice(0, 8).map((theme) => (
                <div key={theme.theme}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">{theme.theme}</span>
                    <span className="tabular text-muted">
                      {theme.solved}/{theme.solved + theme.failed} · {theme.accuracy}%
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-3">
                    <div className="h-full rounded-full bg-accent" style={{ width: `${theme.accuracy}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="section-title">Evolución de dificultad</h2>
          {stats.ratingTrend.length < 2 ? (
            <p className="mt-3 text-sm text-muted">Aún no hay suficientes puzles resueltos para dibujar la tendencia.</p>
          ) : (
            <div className="mt-3">
              <div className="flex items-end gap-1">
                {stats.ratingTrend.map((point, index) => (
                  <div
                    key={`${point.date}-${index}`}
                    className="flex-1 rounded-t bg-accent/60"
                    style={{ height: `${Math.max(4, ((point.rating - 500) / 2000) * 100)}%` }}
                    title={`${point.date}: ${point.rating}`}
                  />
                ))}
              </div>
              <p className="mt-2 text-xs text-muted">
                Rating de los puzles resueltos (no es tu rating). Últimos {stats.ratingTrend.length} aciertos.
              </p>
            </div>
          )}
          <div className="mt-4 border-t border-line pt-3 text-xs text-muted">
            <p>Errores guardados: <b className="text-ink">{mistakes?.length ?? 0}</b></p>
            <Link href="/entrenar/puzles" className="mt-1 inline-flex items-center gap-1 font-semibold text-accent">
              Practicar puzles <Icon name="arrow-right" size={14} />
            </Link>
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="section-title">Errores recientes</h2>
        {!mistakes || mistakes.length === 0 ? (
          <EmptyState
            icon={<Icon name="check" size={22} />}
            title="Sin errores guardados"
            description="Cuando revises una partida y practiques tus errores, aparecerán aquí."
          />
        ) : (
          <ul className="mt-3 space-y-2">
            {mistakes.slice(0, 8).map((mistake) => (
              <li key={mistake.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface-2 p-3 text-sm">
                <div>
                  <p className="font-semibold">Jugaste {mistake.sanPlayed} · mejor {mistake.sanBest}</p>
                  <p className="text-xs text-muted">{formatDate(mistake.createdAt)}</p>
                </div>
                <Link href={`/analizar?fen=${encodeURIComponent(mistake.fenBefore)}`} className="text-xs font-semibold text-accent">
                  Revisar posición
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="p-5">
        <h2 className="section-title">Partidas</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <div><p className="text-muted">Totales</p><p className="tabular text-xl font-bold">{gamesStats.total}</p></div>
          <div><p className="text-muted">Victorias</p><p className="tabular text-xl font-bold">{gamesStats.wins}</p></div>
          <div><p className="text-muted">Tablas</p><p className="tabular text-xl font-bold">{gamesStats.draws}</p></div>
          <div><p className="text-muted">Derrotas</p><p className="tabular text-xl font-bold">{gamesStats.losses}</p></div>
        </div>
        <p className="mt-3 text-xs text-muted">
          Solo se cuentan partidas contra el motor con color asignado. Las partidas locales no tienen resultado personal.
        </p>
      </Card>
    </div>
  );
}
