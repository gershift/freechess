"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { Badge, Card } from "@/components/ui/Primitives";
import { LESSONS } from "@/lib/lessons/data";

export function LearnHub() {
  return (
    <div className="page space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">Aprender</p>
        <h1 className="page-title mt-1">Fundamentos que se quedan.</h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
          Lecciones cortas con ideas, ejemplos y posiciones para practicar. Sin prerequisitos: empieza por donde necesites.
        </p>
      </div>

      <div className="grid-cards">
        {LESSONS.map((lesson) => (
          <Link key={lesson.id} href={`/aprender/${lesson.id}`} className="card flex flex-col p-4">
            <div className="flex items-center justify-between">
              <Badge tone={lesson.level === "Inicial" ? "accent" : lesson.level === "Intermedio" ? "info" : "warning"}>
                {lesson.level}
              </Badge>
              <span className="flex items-center gap-1 text-xs text-muted">
                <Icon name="clock" size={13} /> {lesson.minutes} min
              </span>
            </div>
            <h2 className="mt-3 font-display text-lg font-semibold">{lesson.title}</h2>
            <p className="mt-1 flex-1 text-sm leading-relaxed text-muted">{lesson.summary}</p>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-accent">
              Empezar lección <Icon name="arrow-right" size={14} />
            </span>
          </Link>
        ))}
      </div>

      <Card className="p-5">
        <h2 className="section-title">Cómo estudiar</h2>
        <div className="mt-3 grid gap-3 text-sm text-muted sm:grid-cols-3">
          <div>
            <p className="font-semibold text-ink">1. Lee con un tablero</p>
            <p className="mt-1 text-xs leading-relaxed">Reproduce las jugadas en el tablero de análisis. No hace falta memorizar.</p>
          </div>
          <div>
            <p className="font-semibold text-ink">2. Practica la idea</p>
            <p className="mt-1 text-xs leading-relaxed">Usa los enlaces de práctica para jugar la posición desde el otro lado.</p>
          </div>
          <div>
            <p className="font-semibold text-ink">3. Vuelve atrás</p>
            <p className="mt-1 text-xs leading-relaxed">Las lecciones siguen disponibles. Releer después de jugar refuerza el patrón.</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
