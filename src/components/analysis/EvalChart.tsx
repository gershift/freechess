"use client";

import { useMemo } from "react";
import type { ReviewPly } from "@/lib/types";

interface EvalPoint {
  ply: number;
  value: number | null;
  classification?: string;
  san?: string;
}

export function EvalChart({
  points,
  selectedIndex,
  onSelect,
}: {
  points: EvalPoint[];
  selectedIndex?: number;
  onSelect?: (ply: number) => void;
}) {
  const width = 100;
  const height = 120;
  const pad = 6;

  const coords = useMemo(
    () =>
      points.map((point, index) => {
        const x = points.length <= 1 ? width / 2 : pad + (index / (points.length - 1)) * (width - pad * 2);
        const clamped = point.value === null ? 0 : Math.max(-1000, Math.min(1000, point.value));
        const y = height / 2 - (clamped / 1000) * (height / 2 - pad);
        return { x, y, point };
      }),
    [points],
  );

  const linePath = coords
    .filter((coord) => coord.point.value !== null)
    .map((coord, index) => `${index === 0 ? "M" : "L"}${coord.x.toFixed(2)},${coord.y.toFixed(2)}`)
    .join(" ");

  const areaPath = linePath
    ? `${linePath} L${coords[coords.length - 1]?.x ?? width},${height - pad} L${coords[0]?.x ?? 0},${height - pad} Z`
    : "";

  const handleClick = (event: React.MouseEvent<SVGSVGElement>) => {
    if (!onSelect) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * width;
    let nearest = 0;
    let distance = Infinity;
    coords.forEach((coord, index) => {
      const d = Math.abs(coord.x - x);
      if (d < distance) {
        distance = d;
        nearest = index;
      }
    });
    onSelect(nearest);
  };

  if (points.length <= 1) {
    return (
      <div className="flex h-[120px] items-center justify-center rounded-xl border border-dashed border-line text-xs text-muted">
        Analiza la partida para ver el gráfico de evaluación.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-line bg-surface-2 p-2">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[120px] w-full cursor-crosshair"
        role="img"
        aria-label="Gráfico de evaluación por jugada"
        onClick={handleClick}
      >
        <rect x="0" y={height / 2 - 0.25} width={width} height="0.5" fill="var(--line)" opacity="0.6" />
        {areaPath ? <path d={areaPath} fill="var(--accent)" opacity="0.12" /> : null}
        {linePath ? (
          <path d={linePath} fill="none" stroke="var(--accent)" strokeWidth="1.6" strokeLinejoin="round" />
        ) : null}
        {coords.map((coord, index) => {
          const color =
            coord.point.classification === "blunder"
              ? "var(--danger)"
              : coord.point.classification === "mistake"
                ? "var(--mistake)"
                : coord.point.classification === "inaccuracy"
                  ? "var(--inaccuracy)"
                  : "var(--accent)";
          return (
            <g key={index}>
              <circle
                cx={coord.x}
                cy={coord.y}
                r={index === selectedIndex ? 2.6 : 1.4}
                fill={color}
                opacity={coord.point.value === null ? 0.2 : 1}
              >
                <title>
                  {coord.point.san ? `${coord.point.san} · ` : ""}
                  {coord.point.value === null ? "sin evaluación" : `${(coord.point.value / 100).toFixed(2)}`}
                </title>
              </circle>
            </g>
          );
        })}
        {selectedIndex !== undefined && coords[selectedIndex] ? (
          <line
            x1={coords[selectedIndex].x}
            x2={coords[selectedIndex].x}
            y1={pad}
            y2={height - pad}
            stroke="var(--muted)"
            strokeWidth="0.6"
            strokeDasharray="2 2"
          />
        ) : null}
      </svg>
      <div className="mt-1 flex justify-between px-1 text-[0.625rem] font-semibold text-muted">
        <span>+10</span>
        <span>0</span>
        <span>−10</span>
      </div>
    </div>
  );
}

export function chartPoints(plies: ReviewPly[]): EvalPoint[] {
  const points: EvalPoint[] = [{ ply: 0, value: plies[0]?.evalBefore ?? null }];
  for (const ply of plies) {
    points.push({
      ply: ply.ply,
      value: ply.evalAfter,
      classification: ply.classification,
      san: ply.san,
    });
  }
  return points;
}

export function ClassificationBadge({ classification }: { classification?: string }) {
  if (!classification) return null;
  // Etiquetas al estilo del game review de chess.com.
  const config: Record<string, { label: string; className: string }> = {
    book: { label: "Teoría", className: "cls-book" },
    best: { label: "La mejor", className: "cls-best" },
    excellent: { label: "Excelente", className: "cls-excellent" },
    good: { label: "Buena", className: "cls-good" },
    inaccuracy: { label: "Inexactitud", className: "cls-inaccuracy" },
    mistake: { label: "Error", className: "cls-mistake" },
    blunder: { label: "Grave", className: "cls-blunder" },
  };
  const item = config[classification];
  if (!item) return null;
  return <span className={`text-[0.625rem] font-bold ${item.className}`}>{item.label}</span>;
}
