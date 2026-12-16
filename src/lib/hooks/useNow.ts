"use client";

import { useEffect, useState } from "react";

/** Marca de tiempo que se actualiza cada minuto para filtros de "hoy". */
export function useNow(intervalMs = 60000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}
