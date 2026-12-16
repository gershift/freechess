import { Suspense } from "react";
import { AnalizarView } from "@/components/analysis/AnalizarView";

export const metadata = { title: "Analizar" };

export default function AnalizarPage() {
  return (
    <Suspense fallback={<div className="page text-sm text-muted">Cargando análisis…</div>}>
      <AnalizarView />
    </Suspense>
  );
}
