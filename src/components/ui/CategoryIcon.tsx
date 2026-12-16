import type { SVGProps } from "react";

/**
 * Logos de categoría estilo chess.com: bala, blitz, rápido, diarias,
 * clásico, puzles y tormenta. Cada categoría tiene su color propio.
 */
export type CategoryKind =
  | "bullet"
  | "blitz"
  | "rapid"
  | "classical"
  | "daily"
  | "puzzles"
  | "storm";

export const CATEGORY_COLORS: Record<CategoryKind, string> = {
  bullet: "#e5533d",
  blitz: "#f2a648",
  rapid: "#7fc25a",
  classical: "#d9a543",
  daily: "#59c2e8",
  puzzles: "#e376b8",
  storm: "#e376b8",
};

export const CATEGORY_LABELS: Record<CategoryKind, string> = {
  bullet: "Bala",
  blitz: "Blitz",
  rapid: "Rápido",
  classical: "Clásico",
  daily: "Diarias",
  puzzles: "Puzles",
  storm: "Tormenta",
};

const CATEGORY_LABELS_EN: Record<CategoryKind, string> = {
  bullet: "Bullet",
  blitz: "Blitz",
  rapid: "Rapid",
  classical: "Classical",
  daily: "Daily",
  puzzles: "Puzzles",
  storm: "Puzzle Storm",
};

export function categoryLabel(kind: CategoryKind, short = false): string {
  return short ? CATEGORY_LABELS[kind] : `${CATEGORY_LABELS[kind]} · ${CATEGORY_LABELS_EN[kind]}`;
}

/** Icono de categoría: siluetas compactas con relleno, como las de chess.com. */
export function CategoryIcon({
  kind,
  size = 20,
  ...props
}: { kind: CategoryKind; size?: number } & SVGProps<SVGSVGElement>) {
  const color = CATEGORY_COLORS[kind];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      {kind === "bullet" && (
        <g fill={color}>
          <path d="M12 2.5c2.2 2.6 3.4 6 3.4 9v.6H8.6V11.5c0-3 1.2-6.4 3.4-9z" />
          <path d="M8.4 13.6h7.2v3.1a3.6 3.6 0 0 1-7.2 0v-3.1z" opacity="0.82" />
        </g>
      )}
      {kind === "blitz" && (
        <path
          fill={color}
          d="M13 2 4.6 13.4h5.1L8.2 22l8.9-11.5h-5.2L13 2z"
        />
      )}
      {kind === "rapid" && (
        <g fill={color}>
          <path d="M8.9 3 2.8 12h3.8L5 18.8l6.4-8.2H8.1L8.9 3z" opacity="0.95" />
          <path d="M17.4 6.5 12.9 13h2.8l-1.4 5.8 4.9-6.4h-2.9l1.1-5.9z" />
        </g>
      )}
      {kind === "classical" && (
        <g stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M7 3h10M7 21h10M8 3v3.5c0 2 3.2 3.4 4 5.5.8-2.1 4-3.5 4-5.5V3M8 21v-3.5c0-2 3.2-3.4 4-5.5.8 2.1 4 3.5 4 5.5V21" />
        </g>
      )}
      {kind === "daily" && (
        <g stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
          <path d="M8 3v4M16 3v4M3.5 10h17" />
          <circle cx="12" cy="15" r="2.2" fill={color} stroke="none" />
        </g>
      )}
      {kind === "puzzles" && (
        <path
          fill={color}
          d="M10 3.5a2.2 2.2 0 0 1 4.4 0H18v4.1a2.2 2.2 0 0 0 0 4.4v4.1h-3.6a2.2 2.2 0 1 1-4.4 0H6.5v-4.1a2.2 2.2 0 0 0 0-4.4V3.5H10z"
        />
      )}
      {kind === "storm" && (
        <g fill={color}>
          <path d="M6.5 14.5a4.3 4.3 0 0 1 .3-8.6 5.3 5.3 0 0 1 10 1.3 3.9 3.9 0 0 1 .8 7.3h-2.7l1.5-4.2h-4l1.6-4.4-6 7.1h3.3l-1.4 3.5H6.5z" opacity="0.28" />
          <path d="M13.2 10.5 8.4 16.4h2.7l-1 3.6 5-6.2h-2.8l1-3.3z" />
        </g>
      )}
    </svg>
  );
}
