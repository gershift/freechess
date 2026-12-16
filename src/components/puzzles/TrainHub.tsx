"use client";

import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Card } from "@/components/ui/Primitives";
import { useDbQuery } from "@/lib/hooks/useDbQuery";
import { listActivity, listAttempts } from "@/lib/storage/db";
import { puzzleStats, studySecondsSince } from "@/lib/stats";
import { PUZZLES } from "@/lib/puzzles/data";
import { formatMinutes } from "@/lib/utils";

const CARDS: { href: string; label: string; description: string; icon: IconName; color: string }[] = [
  { href: "/entrenar/puzles", label: "Puzles tácticos", description: "Racha, contrarreloj y Woodpecker.", icon: "puzzle", color: "var(--c-puzzle)" },
  { href: "/entrenar/puzles/dia", label: "Puzle de hoy", description: "Uno nuevo cada día.", icon: "calendar", color: "var(--gold)" },
  { href: "/aperturas", label: "Aperturas", description: "Repertorio y repaso.", icon: "book", color: "var(--c-open)" },
  { href: "/aprender", label: "Lecciones", description: "Finales, táctica y estructuras.", icon: "compass", color: "var(--c-learn)" },
];

export function TrainHub() {
  const { data: attempts } = useDbQuery(() => listAttempts(300), []);
  const { data: activity } = useDbQuery(() => listActivity(200), []);
  const stats = puzzleStats(attempts ?? [], PUZZLES);
  const today = studySecondsSince(activity ?? [], new Date().setHours(0, 0, 0, 0));

  return (
    <div className="page space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em]" style={{ color: "var(--c-puzzle)" }}>
          Entrenar
        </p>
        <h1 className="page-title mt-1">Práctica diaria.</h1>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Resueltos", value: String(stats.solved), icon: "check" as IconName, color: "var(--c-puzzle)" },
          { label: "Acierto", value: `${stats.accuracy}%`, icon: "target" as IconName, color: "#e376b8" },
          { label: "Hoy", value: formatMinutes(today), icon: "clock" as IconName, color: "var(--gold)" },
          { label: "Racha", value: String(stats.streak), icon: "flame" as IconName, color: "var(--gold)" },
        ].map((stat) => (
          <Card key={stat.label} className="p-3.5">
            <Icon name={stat.icon} size={17} style={{ color: stat.color }} />
            <p className="tabular mt-2 text-xl font-bold">{stat.value}</p>
            <p className="text-[0.65rem] uppercase tracking-wide text-muted">{stat.label}</p>
          </Card>
        ))}
      </div>

      <div className="grid-cards">
        {CARDS.map((card) => (
          <Link key={card.href} href={card.href} className="card group p-4">
            <div className="flex items-center justify-between">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl"
                style={{ background: `color-mix(in srgb, ${card.color} 15%, transparent)`, color: card.color }}
              >
                <Icon name={card.icon} size={19} />
              </div>
              <Icon name="arrow-right" size={16} className="text-muted" />
            </div>
            <h2 className="mt-3 font-display text-lg font-semibold">{card.label}</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">{card.description}</p>
          </Link>
        ))}
      </div>

      <Card className="p-5">
        <h2 className="section-title">Temas con más práctica</h2>
        {stats.byTheme.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Aún no hay datos. Resuelve algunos puzles para ver tu rendimiento por tema.</p>
        ) : (
          <div className="mt-3 space-y-2">
            {stats.byTheme.slice(0, 6).map((theme) => (
              <div key={theme.theme}>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium">{theme.theme}</span>
                  <span className="tabular text-muted">
                    {theme.solved}/{theme.solved + theme.failed} · {theme.accuracy}%
                  </span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-3">
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${theme.accuracy}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
