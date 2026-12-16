import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/Icon";

const SECTIONS: { href: string; label: string; description: string; icon: IconName; color: string }[] = [
  { href: "/perfil", label: "Perfil", description: "Avatar, estadísticas y partidas.", icon: "user", color: "var(--c-profile)" },
  { href: "/progreso", label: "Progreso", description: "Estadísticas y evolución.", icon: "chart", color: "var(--c-progress)" },
  { href: "/aperturas", label: "Aperturas", description: "Explorador, repertorio y repaso.", icon: "book", color: "var(--c-open)" },
  { href: "/aprender", label: "Aprender", description: "Lecciones de fundamentos y finales.", icon: "compass", color: "var(--c-learn)" },
  { href: "/herramientas", label: "Herramientas", description: "FEN, editor de posiciones y PGN.", icon: "grid", color: "var(--muted)" },
  { href: "/ajustes", label: "Ajustes", description: "Tema, tablero, motor y datos.", icon: "settings", color: "var(--muted)" },
];

export default function MasPage() {
  return (
    <div className="page space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">FreeChess</p>
        <h1 className="page-title mt-1">Todo en un solo lugar.</h1>
      </div>

      <div className="grid-cards">
        {SECTIONS.map((section) => (
          <Link key={section.href} href={section.href} className="card group p-4">
            <div className="flex items-center justify-between">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl"
                style={{ background: `color-mix(in srgb, ${section.color} 15%, transparent)`, color: section.color }}
              >
                <Icon name={section.icon} size={19} />
              </div>
              <Icon name="arrow-right" size={16} className="text-muted" />
            </div>
            <h2 className="mt-3 font-display text-lg font-semibold">{section.label}</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">{section.description}</p>
          </Link>
        ))}
      </div>

      <div className="card p-5">
        <h2 className="section-title">Qué hace diferente a FreeChess</h2>
        <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted">
          <li className="flex gap-2"><Icon name="shield" size={16} className="mt-0.5 shrink-0 text-accent" /> Tus datos se guardan en tu dispositivo.</li>
          <li className="flex gap-2"><Icon name="zap" size={16} className="mt-0.5 shrink-0 text-accent" /> El motor corre en tu navegador.</li>
          <li className="flex gap-2"><Icon name="target" size={16} className="mt-0.5 shrink-0 text-accent" /> Hecho para aprender, no para competir en línea.</li>
          <li className="flex gap-2"><Icon name="eye-off" size={16} className="mt-0.5 shrink-0 text-accent" /> Sin cuentas obligatorias, sin anuncios.</li>
        </ul>
      </div>
    </div>
  );
}
