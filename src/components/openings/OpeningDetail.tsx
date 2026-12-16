"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge, Card } from "@/components/ui/Primitives";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { OpeningPractice } from "@/components/openings/OpeningPractice";
import type { OpeningLine } from "@/lib/openings/data";

export function OpeningDetail({ line }: { line: OpeningLine }) {
  const router = useRouter();
  return (
    <div className="page space-y-4">
      <div>
        <Button variant="ghost" size="sm" icon="arrow-left" onClick={() => router.push("/aperturas")}>
          Aperturas
        </Button>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Badge>{line.eco}</Badge>
          {line.color === "w" ? <Badge tone="accent">Repertorio de blancas</Badge> : null}
          {line.color === "b" ? <Badge tone="accent">Repertorio de negras</Badge> : null}
          {line.color === "both" ? <Badge tone="accent">Ambos bandos</Badge> : null}
        </div>
        <h1 className="page-title mt-2">{line.name}</h1>
        {line.variation ? <p className="mt-1 text-sm font-semibold text-muted">{line.variation}</p> : null}
        <p className="mt-3 font-mono text-sm text-muted">{line.moves.join(" ")}</p>
      </div>

      <OpeningPractice line={line} />

      <Card className="p-5">
        <h2 className="section-title">Ideas clave</h2>
        <ul className="mt-3 grid gap-2 text-sm leading-relaxed text-muted sm:grid-cols-2">
          {line.ideas.map((idea) => (
            <li key={idea} className="flex gap-2">
              <Icon name="check" size={16} className="mt-0.5 shrink-0 text-accent" />
              {idea}
            </li>
          ))}
        </ul>
        {line.trap ? (
          <p className="mt-3 rounded-xl bg-warning/10 p-3 text-sm text-warning">
            <b>Trampa habitual:</b> {line.trap}
          </p>
        ) : null}
      </Card>

      <Card className="p-5 text-xs leading-relaxed text-muted">
        <p className="flex items-center gap-1.5 font-semibold text-ink">
          <Icon name="info" size={14} /> Datos y estadísticas
        </p>
        <p className="mt-1">
          FreeChess no incluye una base de datos de partidas, por lo que no muestra frecuencias ni resultados de
          aperturas. Las líneas son material de estudio curado y se practican contra el motor.
        </p>
        <Link href="/aprender" className="mt-2 inline-flex items-center gap-1 font-semibold text-accent">
          Ir a lecciones <Icon name="arrow-right" size={14} />
        </Link>
      </Card>
    </div>
  );
}
