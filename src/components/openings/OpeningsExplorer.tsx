"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { Badge, Card, EmptyState } from "@/components/ui/Primitives";
import { useDbQuery } from "@/lib/hooks/useDbQuery";
import { useNow } from "@/lib/hooks/useNow";
import { listSrs } from "@/lib/storage/db";
import { OPENINGS } from "@/lib/openings/data";
import { srsStatusLabel } from "@/lib/srs/scheduler";

export function OpeningsExplorer() {
  const now = useNow();
  const [query, setQuery] = useState("");
  const [color, setColor] = useState<"all" | "w" | "b">("all");
  const { data: srs } = useDbQuery(() => listSrs(), []);
  const srsByKey = useMemo(() => new Map((srs ?? []).map((item) => [item.key, item])), [srs]);

  const filtered = OPENINGS.filter((line) => {
    if (color !== "all" && line.color !== color && line.color !== "both") return false;
    const text = `${line.name} ${line.variation ?? ""} ${line.eco} ${line.moves.join(" ")}`.toLowerCase();
    return text.includes(query.toLowerCase());
  });

  const due = (srs ?? []).filter((item) => item.kind === "opening" && item.dueAt <= now);
  const studied = (srs ?? []).filter((item) => item.kind === "opening").length;

  return (
    <div className="page space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">Repertorio</p>
          <h1 className="page-title mt-1">Aperturas.</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            Explora, practica contra el motor y repasa cuando toque.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="accent">{studied} estudiadas</Badge>
          <Badge>{due.length} repasos</Badge>
        </div>
      </div>

      <Card className="p-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="relative flex-1">
            <span className="sr-only">Buscar apertura</span>
            <Icon name="search" size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              className="input pl-9"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar por nombre, ECO o jugada…"
            />
          </label>
          <div className="flex gap-1">
            {[
              { value: "all", label: "Todas" },
              { value: "w", label: "Blancas" },
              { value: "b", label: "Negras" },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setColor(option.value as "all" | "w" | "b")}
                className={`rounded-lg px-3 py-2 text-sm font-semibold ${
                  color === option.value ? "bg-accent-soft text-accent" : "text-muted hover:text-ink"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {due.length > 0 ? (
        <Card className="border-accent/30 p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold">Repasos pendientes</p>
            <Link href={`/aperturas/${due[0].refId}`} className="text-xs font-semibold text-accent">
              Repasar ahora
            </Link>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {due.slice(0, 5).map((item) => {
              const line = OPENINGS.find((opening) => opening.id === item.refId);
              return line ? (
                <Link key={item.key} href={`/aperturas/${line.id}`} className="chip chip-accent">
                  {line.name}
                </Link>
              ) : null;
            })}
          </div>
        </Card>
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Icon name="book" size={24} />}
          title="Sin resultados"
          description="Prueba con otro nombre, código ECO o jugada."
        />
      ) : (
        <div className="grid-cards">
          {filtered.map((line) => {
            const item = srsByKey.get(`opening:${line.id}`);
            return (
              <Link key={line.id} href={`/aperturas/${line.id}`} className="card flex flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="chip mb-2">{line.eco}</span>
                    <h2 className="font-display text-lg font-semibold leading-tight">{line.name}</h2>
                    {line.variation ? <p className="mt-0.5 text-xs text-muted">{line.variation}</p> : null}
                  </div>
                  <span className={`h-3 w-3 shrink-0 rounded-full ring-1 ring-black/20 ${line.color === "w" ? "bg-white" : line.color === "b" ? "bg-ink" : "bg-accent"}`} />
                </div>
                <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-muted">{line.plan}</p>
                <p className="mt-3 truncate font-mono text-[0.6875rem] text-muted">{line.moves.join(" ")}</p>
                <div className="mt-3 flex items-center justify-between text-xs">
                  <span className="text-muted">{line.moves.length} jugadas</span>
                  <span className={item ? "font-semibold text-accent" : "text-muted"}>
                    {item ? srsStatusLabel(item) : "Sin practicar"}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
