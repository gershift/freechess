import Link from "next/link";

export const metadata = { title: "Sin conexión" };

export default function OfflinePage() {
  return (
    <div className="page flex min-h-[70vh] flex-col items-center justify-center text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-soft text-accent">
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 2l20 20" />
          <path d="M8.5 16.5a5 5 0 0 1 7 0M5 12.5a10 10 0 0 1 3-2M12 20h.01" />
        </svg>
      </div>
      <h1 className="page-title mt-4">Estás sin conexión.</h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
        Las partidas guardadas, el repertorio descargado y los puzles instalados siguen disponibles. El motor
        también funciona sin red una vez cargado.
      </p>
      <Link href="/" className="btn btn-primary mt-5">Volver al inicio</Link>
    </div>
  );
}
