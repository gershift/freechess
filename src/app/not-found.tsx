import Link from "next/link";

export const metadata = { title: "Página no encontrada" };

export default function NotFound() {
  return (
    <div className="page flex min-h-[70vh] flex-col items-center justify-center text-center">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">Error 404</p>
      <h1 className="page-title mt-2">Esa casilla no existe.</h1>
      <p className="mt-3 max-w-md text-sm text-muted">La página que buscas no está en el tablero.</p>
      <Link href="/" className="btn btn-primary mt-5">Volver al inicio</Link>
    </div>
  );
}
