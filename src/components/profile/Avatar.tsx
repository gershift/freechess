"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Avatar del jugador: foto guardada (data URL o URL pública de la cuenta
 * enlazada) o inicial del nombre sobre color de marca. Si la imagen no
 * carga (sin conexión, URL caducada) cae en la inicial sin romper nada.
 */
export function Avatar({
  src,
  name,
  size = 40,
  className,
}: {
  src?: string | null;
  name: string;
  size?: number;
  className?: string;
}) {
  const [broken, setBroken] = useState(false);
  const initial = (name?.trim()?.[0] ?? "J").toUpperCase();
  if (src && !broken) {
    return (
      <img
        src={src}
        alt={`Avatar de ${name}`}
        width={size}
        height={size}
        loading="lazy"
        onError={() => setBroken(true)}
        className={cn("shrink-0 rounded-full bg-surface-3 object-cover", className)}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full font-bold",
        className,
      )}
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.42),
        background: "linear-gradient(135deg, var(--c-profile), color-mix(in srgb, var(--accent) 60%, var(--c-profile)))",
        color: "#fff",
      }}
    >
      {initial}
    </span>
  );
}
