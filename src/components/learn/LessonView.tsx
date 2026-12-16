"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Board } from "@/components/board/Board";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Badge, Card } from "@/components/ui/Primitives";
import { findLesson } from "@/lib/lessons/data";
import { recordActivity } from "@/lib/storage/db";
import { useEffect, useRef } from "react";

export function LessonView({ id }: { id: string }) {
  const router = useRouter();
  const lesson = findLesson(id);
  const startedAt = useRef(0);
  useEffect(() => { startedAt.current = Date.now(); }, []);

  useEffect(() => {
    return () => {
      if (!lesson) return;
      void recordActivity({
        type: "lesson",
        refId: lesson.id,
        label: `Lección · ${lesson.title}`,
        durationSec: Math.round((Date.now() - startedAt.current) / 1000),
        at: Date.now(),
      });
    };
  }, [lesson]);

  if (!lesson) {
    return (
      <div className="page">
        <Card className="p-6 text-center">
          <h1 className="font-display text-2xl font-semibold">Lección no encontrada</h1>
          <Link href="/aprender" className="btn btn-primary mt-4">Volver a lecciones</Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="page space-y-4">
      <div>
        <Button variant="ghost" size="sm" icon="arrow-left" onClick={() => router.push("/aprender")}>
          Lecciones
        </Button>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Badge tone={lesson.level === "Inicial" ? "accent" : lesson.level === "Intermedio" ? "info" : "warning"}>
            {lesson.level}
          </Badge>
          <span className="flex items-center gap-1 text-xs text-muted">
            <Icon name="clock" size={13} /> {lesson.minutes} min
          </span>
        </div>
        <h1 className="page-title mt-2">{lesson.title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">{lesson.summary}</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <article className="space-y-4">
          {lesson.sections.map((section) => (
            <Card key={section.heading} className="p-5">
              <h2 className="font-display text-xl font-semibold">{section.heading}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph} className="mt-3 text-sm leading-relaxed text-muted">
                  {paragraph}
                </p>
              ))}
              {section.bullets ? (
                <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">
                  {section.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              ) : null}
              {section.fen ? (
                <div className="mt-4 max-w-sm">
                  <Board
                    fen={section.fen}
                    interactive={false}
                    showCoordinates
                    ariaLabel={`Posición de ejemplo: ${section.heading}`}
                  />
                  {section.moves ? (
                    <p className="mt-2 font-mono text-xs text-muted">{section.moves.join(" ")}</p>
                  ) : null}
                  <Button
                    size="sm"
                    className="mt-2"
                    icon="analysis"
                    onClick={() => router.push(`/analizar?fen=${encodeURIComponent(section.fen ?? "startpos")}`)}
                  >
                    Abrir en análisis
                  </Button>
                </div>
              ) : null}
            </Card>
          ))}
        </article>

        <aside className="space-y-3 lg:sticky lg:top-6 lg:self-start">
          <Card className="p-4">
            <p className="text-sm font-bold">Práctica</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Abre la posición de la lección en el tablero de análisis o juega contra el motor desde ella.
            </p>
            <div className="mt-3 grid gap-2">
              <Button
                size="sm"
                icon="analysis"
                onClick={() => router.push(`/analizar?fen=${encodeURIComponent(lesson.practiceFen ?? "startpos")}`)}
              >
                Analizar posición
              </Button>
              <Button
                size="sm"
                icon="play"
                onClick={() => router.push(`/jugar/motor?fen=${encodeURIComponent(lesson.practiceFen ?? "startpos")}`)}
              >
                Jugar desde aquí
              </Button>
            </div>
          </Card>
          <Card className="p-4 text-xs leading-relaxed text-muted">
            <p className="font-semibold text-ink">Nota</p>
            <p className="mt-1">
              Las lecciones son material educativo propio de FreeChess. Los ejemplos se pueden explorar libremente.
            </p>
          </Card>
        </aside>
      </div>
    </div>
  );
}
