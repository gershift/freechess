"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Card } from "@/components/ui/Primitives";
import { DailyPuzzleCard } from "@/components/dashboard/DailyPuzzleCard";
import { useDbQuery } from "@/lib/hooks/useDbQuery";
import { useNow } from "@/lib/hooks/useNow";
import { useSettings } from "@/lib/hooks/useSettings";
import { listActivity, listAttempts, listGames } from "@/lib/storage/db";
import { activityByDay, computeStreak, gameStats, puzzleStats, studySecondsSince } from "@/lib/stats";
import { PUZZLES } from "@/lib/puzzles/data";
import { formatMinutes } from "@/lib/utils";

const QUICK_ACTIONS: { href: string; label: string; hint: string; icon: IconName; color: string }[] = [
  { href: "/jugar/motor", label: "Jugar", hint: "Contra el motor", icon: "play", color: "var(--c-play)" },
  { href: "/entrenar/puzles", label: "Puzles", hint: "Entrenar táctica", icon: "puzzle", color: "var(--c-puzzle)" },
  { href: "/analizar", label: "Analizar", hint: "Revisar partidas", icon: "analysis", color: "var(--c-analysis)" },
];

/** Gráfico de minutos estudiados por día (últimos 14 días). */
function SparkBars({ days }: { days: { seconds: number }[] }) {
  const max = Math.max(60, ...days.map((day) => day.seconds));
  return (
    <div className="flex h-14 items-end gap-[3px]" aria-hidden="true">
      {days.map((day, index) => (
        <span
          key={index}
          className="w-full rounded-[2px] transition-[height]"
          style={{
            height: `${Math.max(6, Math.round((day.seconds / max) * 100))}%`,
            background: day.seconds > 0 ? "var(--c-progress)" : "var(--surface-3)",
          }}
        />
      ))}
    </div>
  );
}

/** Inicio limpio: saludo, puzle del día, acciones rápidas y resumen. */
export function Dashboard() {
  const { settings } = useSettings();
  const { data: activity } = useDbQuery(() => listActivity(200), []);
  const { data: attempts } = useDbQuery(() => listAttempts(200), []);
  const { data: games } = useDbQuery(() => listGames(20), []);

  const now = useNow();
  const events = activity ?? [];
  const streak = computeStreak(events, now);
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const todaySeconds = studySecondsSince(events, todayStart.getTime());
  const stats = puzzleStats(attempts ?? [], PUZZLES);
  const gamesStats = gameStats(games ?? []);
  const goalSeconds = settings.dailyGoalMinutes * 60;
  const goalPct = goalSeconds ? Math.min(100, Math.round((todaySeconds / goalSeconds) * 100)) : 0;
  const days = activityByDay(events, 14, now);
  const minutes14 = formatMinutes(days.reduce((total, day) => total + day.seconds, 0));

  const summary: { value: string | number; label: string; icon: ReactNode }[] = [
    {
      value: streak.current,
      label: "Racha",
      icon: <Icon name="flame" size={16} style={{ color: "var(--gold)" }} />,
    },
    {
      value: stats.solved,
      label: "Puzles",
      icon: <Icon name="puzzle" size={16} style={{ color: "var(--c-puzzle)" }} />,
    },
    {
      value: `${stats.accuracy}%`,
      label: "Acierto",
      icon: <Icon name="target" size={16} style={{ color: "var(--c-profile)" }} />,
    },
    {
      value: gamesStats.total,
      label: "Partidas",
      icon: <Icon name="play" size={16} style={{ color: "var(--c-play)" }} />,
    },
  ];

  return (
    <div className="page space-y-3.5">
      <h1 className="sr-only">Inicio</h1>

      {/* Saludo */}
      <section className="flex items-end justify-between gap-3 px-1">
        <div className="min-w-0">
          <p className="font-display text-2xl font-semibold leading-tight truncate">
            Hola, {settings.profileName}
          </p>
          <p className="mt-0.5 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
            {minutes14} · 14 días
          </p>
        </div>
        <span className="chip border-gold/40 bg-gold/10 text-gold shrink-0">
          <Icon name="flame" size={13} />
          <span className="tabular">{streak.current}</span>
        </span>
      </section>

      {/* Puzle del día (protagonista) */}
      <section>
        <DailyPuzzleCard />
      </section>

      {/* Acciones rápidas */}
      <section className="grid grid-cols-3 gap-2.5">
        {QUICK_ACTIONS.map((action) => (
          <Link
            key={action.href}
            href={action.href}
            className="card card-hover group flex flex-col items-center gap-1.5 px-2 py-4"
          >
            <span
              className="flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-110"
              style={{ background: `color-mix(in srgb, ${action.color} 15%, transparent)`, color: action.color }}
            >
              <Icon name={action.icon} size={20} />
            </span>
            <span className="text-sm font-bold leading-tight">{action.label}</span>
            <span className="hidden text-[0.65rem] font-semibold text-muted sm:block">{action.hint}</span>
          </Link>
        ))}
      </section>

      {/* Resumen en una sola tarjeta */}
      <section>
        <Card className="px-1 py-4">
          <div className="grid grid-cols-4 divide-x divide-line">
            {summary.map((item) => (
              <div key={item.label} className="flex flex-col items-center gap-1 px-1 text-center">
                <div className="flex items-center gap-1">
                  {item.icon}
                  <span className="tabular text-lg font-bold leading-none">{item.value}</span>
                </div>
                <span className="text-[0.625rem] font-bold uppercase tracking-wide text-muted">{item.label}</span>
              </div>
            ))}
          </div>
        </Card>
      </section>

      {/* Meta de hoy + actividad */}
      <section>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <h2 className="section-title">Meta de hoy</h2>
            <span className="tabular text-xs font-bold text-muted">
              {formatMinutes(todaySeconds)} / {settings.dailyGoalMinutes} min
            </span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-3">
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${goalPct}%`, background: "var(--c-progress)" }}
            />
          </div>
          <div className="mt-4 flex items-center justify-between gap-3">
            <div className="flex-1">
              <SparkBars days={days} />
            </div>
            <span className="tabular text-xs font-bold text-muted shrink-0">{minutes14}</span>
          </div>
        </Card>
      </section>
    </div>
  );
}
