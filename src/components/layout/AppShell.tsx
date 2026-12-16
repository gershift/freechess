"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Avatar } from "@/components/profile/Avatar";
import { WelcomeOverlay } from "@/components/onboarding/WelcomeOverlay";
import { useStreak } from "@/lib/hooks/useStreak";
import { useOnlineStatus } from "@/lib/hooks/useOnlineStatus";
import { useSettings } from "@/lib/hooks/useSettings";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: IconName;
  /** Color de sección: la navegación no es monocroma. */
  color: string;
}

const SIDE_NAV: NavItem[] = [
  { href: "/", label: "Inicio", icon: "home", color: "var(--accent)" },
  { href: "/jugar", label: "Jugar", icon: "play", color: "var(--c-play)" },
  { href: "/entrenar", label: "Puzles", icon: "puzzle", color: "var(--c-puzzle)" },
  { href: "/analizar", label: "Analizar", icon: "analysis", color: "var(--c-analysis)" },
  { href: "/aperturas", label: "Aperturas", icon: "book", color: "var(--c-open)" },
  { href: "/aprender", label: "Aprender", icon: "compass", color: "var(--c-learn)" },
];

const SIDE_NAV_SECONDARY: NavItem[] = [
  { href: "/perfil", label: "Perfil", icon: "user", color: "var(--c-profile)" },
  { href: "/progreso", label: "Progreso", icon: "chart", color: "var(--c-progress)" },
  { href: "/herramientas", label: "Herramientas", icon: "grid", color: "var(--muted)" },
  { href: "/ajustes", label: "Ajustes", icon: "settings", color: "var(--muted)" },
];

const MOBILE_NAV: NavItem[] = [
  { href: "/", label: "Inicio", icon: "home", color: "var(--accent)" },
  { href: "/jugar", label: "Jugar", icon: "play", color: "var(--c-play)" },
  { href: "/entrenar", label: "Puzles", icon: "puzzle", color: "var(--c-puzzle)" },
  { href: "/analizar", label: "Analizar", icon: "analysis", color: "var(--c-analysis)" },
  { href: "/mas", label: "Más", icon: "grid", color: "var(--muted)" },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  if (href === "/mas") {
    return ["/mas", "/perfil", "/herramientas", "/progreso", "/ajustes"].some(
      (path) => pathname === path || pathname.startsWith(path + "/"),
    );
  }
  return pathname === href || pathname.startsWith(href + "/");
}

function Brand() {
  return (
    <Link href="/" className="group flex items-center gap-2.5" aria-label="FreeChess, inicio">
      <img
        src="/brand/logo.png"
        alt=""
        className="h-8 w-8 rounded-lg shadow-sm transition-transform duration-200 group-hover:scale-105"
        width={32}
        height={32}
      />
      <span className="leading-tight">
        <span className="block font-display text-[1.05rem] font-semibold tracking-tight">FreeChess</span>
        <span className="block text-[0.55rem] font-bold uppercase tracking-[0.18em] text-muted">
          Ajedrez libre
        </span>
      </span>
    </Link>
  );
}

function StreakBadge() {
  const { streak } = useStreak();
  return (
    <Link
      href="/perfil"
      className="chip border-gold/35 bg-gold/10 text-gold transition-transform hover:scale-105"
      title={`Racha: ${streak.current} días · mejor: ${streak.best}`}
    >
      <Icon name="flame" size={14} />
      <span className="tabular">{streak.current}</span>
    </Link>
  );
}

/** Barra lateral fija de escritorio, estilo chess.com. */
function SideRail({ pathname }: { pathname: string }) {
  const { settings } = useSettings();
  return (
    <aside
      className="fixed inset-y-0 left-0 z-40 hidden w-[224px] flex-col border-r border-line bg-surface md:flex"
      aria-label="Navegación principal"
    >
      <div className="flex h-14 shrink-0 items-center border-b border-line px-4">
        <Brand />
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
        {SIDE_NAV.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className="side-link"
              data-active={active}
              style={{ "--side-color": item.color } as React.CSSProperties}
              aria-current={active ? "page" : undefined}
            >
              <Icon name={item.icon} size={18} />
              {item.label}
            </Link>
          );
        })}
        <div className="divider my-3" />
        {SIDE_NAV_SECONDARY.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className="side-link"
              data-active={active}
              style={{ "--side-color": item.color } as React.CSSProperties}
              aria-current={active ? "page" : undefined}
            >
              <Icon name={item.icon} size={18} />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="flex shrink-0 items-center gap-2 border-t border-line px-4 py-3">
        <Link
          href="/perfil"
          className="flex min-w-0 flex-1 items-center gap-2 rounded-lg p-1 transition-colors hover:bg-surface-2"
        >
          <Avatar src={settings.avatar} name={settings.profileName} size={30} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">{settings.profileName}</span>
            <span className="block text-[0.625rem] text-muted">Ver perfil</span>
          </span>
        </Link>
      </div>
    </aside>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const online = useOnlineStatus();
  const { settings, loading } = useSettings();

  return (
    <>
      {loading ? null : settings.onboarded ? null : <WelcomeOverlay />}
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-accent focus:px-3 focus:py-2 focus:text-sm focus:font-bold focus:text-white"
      >
        Saltar al contenido
      </a>

      <SideRail pathname={pathname} />

      <div className="min-h-dvh md:pl-[224px]">
        <header className="navbar sticky top-0 z-50 md:hidden">
          <div className="mx-auto flex h-14 w-full max-w-[68rem] items-center gap-2 px-3 sm:px-5">
            <Brand />
            <div className="ml-auto flex items-center gap-1.5">
              <StreakBadge />
              <Link href="/perfil" aria-label="Perfil" className="flex items-center rounded-full">
                <Avatar src={settings.avatar} name={settings.profileName} size={30} />
              </Link>
            </div>
          </div>
        </header>

        {!online ? (
          <div className="px-3 pt-2 sm:px-5">
            <div
              className="flex items-center gap-2 rounded-lg border border-warning/30 bg-warning/10 px-4 py-1.5 text-xs font-semibold text-warning"
              role="status"
            >
              <Icon name="wifi-off" size={14} />
              Sin conexión: todo sigue disponible en tu dispositivo.
            </div>
          </div>
        ) : null}

        <main id="contenido">
          {children}
        </main>

        <nav
          className="bottomnav fixed inset-x-0 bottom-0 z-50 pb-[env(safe-area-inset-bottom)] md:hidden"
          aria-label="Navegación móvil"
        >
          <div className="grid grid-cols-5">
            {MOBILE_NAV.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "bottom-link relative flex min-h-[3.9rem] flex-col items-center justify-center gap-0.5 text-[0.625rem] font-bold transition-colors",
                  )}
                  style={active ? { color: item.color } : { color: "var(--muted)" }}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon name={item.icon} size={21} />
                  {item.label}
                  <span
                    className="bottom-dot absolute top-1 h-1 w-6 rounded-full"
                    style={{ background: item.color }}
                    aria-hidden="true"
                  />
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </>
  );
}
