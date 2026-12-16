"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Card, Badge } from "@/components/ui/Primitives";
import { Avatar } from "@/components/profile/Avatar";
import { CategoryIcon, CATEGORY_COLORS, CATEGORY_LABELS, type CategoryKind } from "@/components/ui/CategoryIcon";
import { ConnectForm } from "@/components/profile/ConnectForm";
import { useExternalProfile } from "@/lib/hooks/useExternalProfile";
import { useDbQuery } from "@/lib/hooks/useDbQuery";
import { useSettings } from "@/lib/hooks/useSettings";
import { deleteGame, listGames } from "@/lib/storage/db";
import { fetchOpponentInfo, fetchOpponentsInfo, type OpponentInfo } from "@/lib/external/opponents";
import { PROVIDER_LABEL } from "@/lib/external/profile";
import { cn, formatRelative } from "@/lib/utils";
import type { ExternalAccount, GameCategory, GameRecord } from "@/lib/types";

/* ── Utilidades puras ─────────────────────────────────────────────── */

function outcomeOf(game: GameRecord): "win" | "draw" | "loss" | null {
  if (game.result === "1/2-1/2") return "draw";
  if (game.result === "1-0" || game.result === "0-1") {
    if (!game.playerColor) return null;
    const winner = game.result === "1-0" ? "w" : "b";
    return game.playerColor === winner ? "win" : "loss";
  }
  return null;
}

const OUTCOME_STYLE: Record<"win" | "draw" | "loss", { bg: string; color: string; label: string }> = {
  win: { bg: "color-mix(in srgb, var(--success) 16%, transparent)", color: "var(--success)", label: "V" },
  draw: { bg: "color-mix(in srgb, var(--muted) 14%, transparent)", color: "var(--muted)", label: "E" },
  loss: { bg: "color-mix(in srgb, var(--danger) 16%, transparent)", color: "var(--danger)", label: "D" },
};

/** Clave de rating externa que corresponde a cada categoría de ritmo. */
function ratingKeyFor(provider: ExternalAccount["provider"], category: GameCategory): string {
  if (provider === "lichess") {
    return category; // bullet, blitz, rapid, classical
  }
  return `chess_${category}`;
}

/** Rectangulitos decorativos con la forma de las últimas partidas. */
function FormStrip({ games, size = "sm" }: { games: GameRecord[]; size?: "sm" | "md" }) {
  const recent = [...games].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 10).reverse();
  if (recent.length === 0) return null;
  const dims = size === "sm" ? "h-4 w-2.5 rounded-[3px]" : "h-6 w-4 rounded-[4px]";
  return (
    <div className="flex items-center gap-1" aria-label="Últimas 10 partidas">
      {recent.map((game, index) => {
        const outcome = outcomeOf(game);
        const color =
          outcome === "win" ? "var(--success)" : outcome === "loss" ? "var(--danger)" : "var(--muted)";
        return (
          <span
            key={`${game.id}-${index}`}
            className={cn(dims, "shrink-0 opacity-90")}
            style={{ background: color }}
            title={
              outcome === "win" ? "Victoria" : outcome === "loss" ? "Derrota" : outcome === "draw" ? "Empate" : "Sin definir"
            }
          />
        );
      })}
    </div>
  );
}

/* ── Tarjeta de partida ───────────────────────────────────────────── */

function GameCard({
  game,
  opponent,
  onReview,
  onDelete,
}: {
  game: GameRecord;
  opponent: OpponentInfo | undefined;
  onReview: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const outcome = outcomeOf(game);
  const style = outcome ? OUTCOME_STYLE[outcome] : null;
  const category = game.category;
  const kind: CategoryKind | undefined = category;
  const ongoing = game.mode === "engine" && game.result === "*";
  const title = game.title ?? (game.mode === "engine" ? "Contra el motor" : "Partida local");

  return (
    <li className="card card-hover relative flex items-stretch gap-3 overflow-hidden p-3 sm:p-3.5">
      {/* Barra de resultado: rectángulo decorativo verde/rojo/gris */}
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-1"
        style={{ background: outcome ? OUTCOME_STYLE[outcome].bg : "var(--line)" }}
      />
      <span
        className="my-auto ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold tabular"
        style={style ? { background: style.bg, color: style.color } : { background: "var(--surface-2)", color: "var(--muted)" }}
        aria-label={outcome === "win" ? "Victoria" : outcome === "draw" ? "Empate" : outcome === "loss" ? "Derrota" : "En curso"}
      >
        {style?.label ?? "·"}
      </span>

      {/* Bolita de color según las piezas jugadas */}
      <span
        aria-hidden="true"
        className="my-auto flex h-4 w-4 shrink-0 items-center justify-center"
        title={game.playerColor === "w" ? "Jugaste con blancas" : game.playerColor === "b" ? "Jugaste con negras" : undefined}
      >
        {game.playerColor ? (
          <span
            className="h-3 w-3 rounded-full border"
            style={{
              background: game.playerColor === "w" ? "#f7f4ea" : "#17181d",
              borderColor: game.playerColor === "w" ? "rgba(0,0,0,0.45)" : "rgba(233,235,242,0.65)",
              boxShadow: game.playerColor === "b" ? "0 0 0 1px rgba(0,0,0,0.35)" : undefined,
            }}
          />
        ) : null}
      </span>

      <Avatar src={opponent?.avatar ?? null} name={game.opponent ?? title} size={38} className="my-auto" />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <p className="truncate text-sm font-bold">{game.opponent ?? title}</p>
          {opponent?.flag ? (
            <img
              src={opponent.flag}
              alt={opponent.country ?? ""}
              title={opponent.country ?? ""}
              className="h-3.5 w-5 shrink-0 rounded-[2px] object-cover ring-1 ring-black/20"
            />
          ) : opponent?.country ? (
            <span className="chip !px-1.5 !py-0 text-[0.5625rem] font-bold tracking-wide" title={opponent.country}>
              {opponent.country}
            </span>
          ) : null}
          {game.opponentElo ? (
            <span className="text-xs font-semibold text-muted tabular">{game.opponentElo}</span>
          ) : null}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
          {kind ? (
            <span className="flex items-center gap-1 font-bold" style={{ color: CATEGORY_COLORS[kind] }}>
              <CategoryIcon kind={kind} size={13} />
              {CATEGORY_LABELS[kind]}
            </span>
          ) : null}
          {game.timeControl ? <span className="tabular">{game.timeControl}</span> : null}
          {game.opening ? <span className="max-w-[11rem] truncate italic">{game.opening}</span> : null}
          <span className="tabular">{game.movesCount} jug.</span>
          <span>· {formatRelative(game.updatedAt)}</span>
        </div>
        {game.accuracy != null ? (
          <div className="mt-1.5">
            <Badge tone="accent" className="tabular">
              <Icon name="target" size={11} /> {game.accuracy}% precisión
            </Badge>
          </div>
        ) : null}
      </div>

      <div className="flex shrink-0 flex-col items-end justify-center gap-1.5">
        <Button size="sm" variant={game.accuracy != null ? "default" : "primary"} icon="analysis" onClick={() => onReview(game.id)}>
          {game.accuracy != null ? "Ver revisión" : "Revisar"}
        </Button>
        <div className="flex items-center gap-1">
          {game.sourceUrl ? (
            <a
              href={game.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ghost btn-icon btn-sm"
              aria-label={`Ver partida de ${game.opponent ?? "rival"} en la plataforma`}
              title="Ver en la plataforma"
            >
              <Icon name="external" size={14} />
            </a>
          ) : null}
          <button
            type="button"
            className="btn btn-ghost btn-icon btn-sm"
            aria-label={`Eliminar partida contra ${game.opponent ?? title}`}
            onClick={() => onDelete(game.id)}
          >
            <Icon name="trash" size={14} />
          </button>
        </div>
        {ongoing ? <Badge tone="warning">En curso</Badge> : null}
      </div>
    </li>
  );
}

/* ── Selector de cuentas ──────────────────────────────────────────── */

function AccountSwitcher({
  accounts,
  active,
  onSelect,
  onAdd,
}: {
  accounts: ExternalAccount[];
  active: ExternalAccount | null;
  onSelect: (account: ExternalAccount) => void;
  onAdd: () => void;
}) {
  const [open, setOpen] = useState(false);
  const others = accounts.filter(
    (item) =>
      !active || item.username.toLowerCase() !== active.username.toLowerCase() || item.provider !== active.provider,
  );
  return (
    <div className="relative">
      <Button size="sm" variant="ghost" icon="list" onClick={() => setOpen((value) => !value)} aria-expanded={open}>
        Cambiar cuenta
      </Button>
      {open ? (
        <div className="card absolute right-0 z-30 mt-2 w-64 p-2 shadow-xl">
          {others.length > 0 ? (
            <ul className="space-y-1">
              {others.map((item) => (
                <li key={`${item.provider}-${item.username}`}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(item);
                      setOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left transition-colors hover:bg-surface-2"
                  >
                    <Avatar src={null} name={item.username} size={26} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{item.username}</span>
                      <span className="block text-[0.625rem] font-bold uppercase tracking-wide text-muted">
                        {PROVIDER_LABEL[item.provider]}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-2 py-1.5 text-xs text-muted">No hay más cuentas agregadas.</p>
          )}
          <div className="mt-2 border-t border-line pt-2">
            <Button size="sm" variant="primary" icon="plus" className="w-full" onClick={() => { setOpen(false); onAdd(); }}>
              Añadir otra cuenta
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/* ── Página: historial de partidas para revisar ───────────────────── */

interface Filters {
  category: GameCategory | "all";
  outcome: "all" | "win" | "draw" | "loss";
  color: "all" | "w" | "b";
}

const DEFAULT_FILTERS: Filters = { category: "all", outcome: "all", color: "all" };

export function HistoryHub() {
  const router = useRouter();
  const { settings, update } = useSettings();
  const { snapshot, loading, error, refresh } = useExternalProfile();
  const { data: games, refresh: refreshGames } = useDbQuery(() => listGames(400), []);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [opponents, setOpponents] = useState<Map<string, OpponentInfo>>(new Map());
  const [accountInfo, setAccountInfo] = useState<OpponentInfo | null>(null);

  const account = settings.external ?? settings.accounts[0] ?? null;

  const accountGames = useMemo(
    () =>
      (games ?? [])
        .filter(
          (game) =>
            account &&
            game.source === account.provider &&
            (game.account ?? "").toLowerCase() === account.username.toLowerCase(),
        )
        .sort((a, b) => b.updatedAt - a.updatedAt),
    [games, account],
  );

  const localGames = useMemo(
    () =>
      (games ?? [])
        .filter((game) => !game.source)
        .sort((a, b) => b.updatedAt - a.updatedAt),
    [games],
  );

  // Rivales de la cuenta activa: foto + bandera (cacheado, sin conexión cae a inicial).
  useEffect(() => {
    if (!account) return;
    let active = true;
    const names = accountGames.map((game) => game.opponent).filter(Boolean) as string[];
    void fetchOpponentInfo(account.provider, account.username).then((info) => {
      if (active) setAccountInfo(info);
    });
    if (names.length > 0) {
      void fetchOpponentsInfo(account.provider, names).then((map) => {
        if (active) setOpponents(map);
      });
    }
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- depende de la lista de partidas, no de sus referencias
  }, [account, accountGames.length]);

  const selectAccount = (next: ExternalAccount) => {
    void update({ external: next });
  };

  // Categoría más reciente jugada con su rating correspondiente.
  const lastCategory = accountGames[0]?.category;
  const ratingKeys = snapshot?.ratings ?? [];
  const lastRating =
    account && lastCategory
      ? ratingKeys.find((item) => item.key === ratingKeyFor(account.provider, lastCategory))?.rating
      : undefined;

  const filteredAccountGames = accountGames.filter((game) => {
    if (filters.category !== "all" && game.category !== filters.category) return false;
    if (filters.outcome !== "all") {
      if (outcomeOf(game) !== filters.outcome) return false;
    }
    if (filters.color !== "all" && game.playerColor !== filters.color) return false;
    return true;
  });

  const visibleLocal = localGames.filter((game) => {
    if (filters.category !== "all" && game.category !== filters.category) return false;
    if (filters.outcome !== "all" && outcomeOf(game) !== filters.outcome) return false;
    if (filters.color !== "all" && game.playerColor !== filters.color) return false;
    return true;
  });

  const hasFilters = filters.category !== "all" || filters.outcome !== "all" || filters.color !== "all";
  const importPgn = () => router.push("/analizar?importe=1");

  const review = (id: string) => router.push(`/analizar?game=${id}`);
  const remove = (id: string) => void deleteGame(id).then(refreshGames);

  return (
    <div className="page space-y-3.5">
      <div className="flex flex-wrap items-end justify-between gap-2 px-1">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.14em]" style={{ color: "var(--c-analysis)" }}>
            Analizar
          </p>
          <h1 className="font-display text-2xl font-semibold">Historial de partidas</h1>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button size="sm" variant="ghost" icon="grid" onClick={() => router.push("/analizar?libre=1")}>
            Tablero libre
          </Button>
          <Button size="sm" variant="ghost" icon="upload" onClick={importPgn}>
            Importar PGN
          </Button>
        </div>
      </div>

      {/* Cuenta activa */}
      {account ? (
        <Card className="texture-card relative overflow-hidden p-4 sm:p-5">
          <div
            className="absolute inset-x-0 top-0 h-20 opacity-20"
            style={{ background: "linear-gradient(120deg, var(--c-analysis), transparent 70%)" }}
          />
          <div className="relative flex items-center gap-3.5 sm:gap-4">
            <Avatar src={accountInfo?.avatar ?? snapshot?.avatarUrl ?? null} name={account.username} size={56} className="ring-2 ring-line" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-xl font-semibold">
                {snapshot?.displayName ?? account.username}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                {lastCategory ? (
                  <span className="flex items-center gap-1 font-bold" style={{ color: CATEGORY_COLORS[lastCategory as CategoryKind] }}>
                    <CategoryIcon kind={lastCategory} size={14} />
                    {CATEGORY_LABELS[lastCategory as CategoryKind]}
                    {lastRating ? <span className="tabular font-extrabold">{lastRating}</span> : null}
                  </span>
                ) : (
                  <span>{loading ? "Cargando historial…" : "Sin partidas todavía"}</span>
                )}
                {snapshot?.gamesTotal != null ? (
                  <span className="tabular">· {snapshot.gamesTotal} partidas</span>
                ) : null}
              </div>
            </div>
          </div>
          <div className="relative mt-3 flex flex-wrap items-center justify-between gap-2">
            <span className="chip !py-0.5 text-[0.625rem] font-bold uppercase tracking-wide">
              <Icon name={account.provider === "lichess" ? "globe" : "target"} size={11} />
              {PROVIDER_LABEL[account.provider]}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                className="btn btn-ghost btn-icon btn-sm"
                onClick={refresh}
                aria-label="Actualizar historial de la cuenta"
                disabled={loading}
              >
                <Icon name="refresh" size={16} className={loading ? "animate-spin" : undefined} />
              </button>
              <AccountSwitcher
                accounts={settings.accounts.length > 0 ? settings.accounts : account ? [account] : []}
                active={account}
                onSelect={selectAccount}
                onAdd={() => setAdding(true)}
              />
            </div>
          </div>

          {accountGames.length > 0 ? (
            <div className="relative mt-3 flex items-center gap-3">
              <FormStrip games={accountGames} />
              <span className="text-[0.625rem] font-bold uppercase tracking-wide text-muted">últimas 10</span>
            </div>
          ) : null}

          {error ? (
            <p className="relative mt-3 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-xs font-semibold text-warning" role="status">
              {error}{" "}
              <button type="button" className="underline" onClick={refresh}>
                Reintentar
              </button>
            </p>
          ) : null}
        </Card>
      ) : (
        <Card className="p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="sm:max-w-[15rem]">
              <p className="text-sm font-bold">Enlaza tu cuenta</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">
                Importa tu foto, elo, historial y revisiones desde Lichess o Chess.com.
              </p>
            </div>
            <div className="min-w-0 flex-1">
              <ConnectForm variant="compact" />
            </div>
          </div>
        </Card>
      )}

      {adding ? (
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold">Añadir otra cuenta</p>
            <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => setAdding(false)} aria-label="Cerrar">
              <Icon name="x" size={16} />
            </button>
          </div>
          <div className="mt-3">
            <ConnectForm
              variant="compact"
              onLinked={() => setAdding(false)}
            />
          </div>
        </Card>
      ) : null}

      {/* Filtros */}
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant={filtersOpen || hasFilters ? "primary" : "default"} icon="search" onClick={() => setFiltersOpen((v) => !v)}>
          Filtros
        </Button>
        {hasFilters ? (
          <button type="button" className="chip" onClick={() => setFilters(DEFAULT_FILTERS)}>
            <Icon name="x" size={12} /> Limpiar
          </button>
        ) : null}
        <span className="text-xs text-muted tabular">
          {filteredAccountGames.length + visibleLocal.length} partidas
        </span>
      </div>

      {filtersOpen ? (
        <Card className="space-y-3 p-3.5">
          <div>
            <p className="mb-1.5 text-[0.6875rem] font-bold uppercase tracking-wide text-muted">Categoría</p>
            <div className="flex flex-wrap gap-1.5">
              {(["all", "bullet", "blitz", "rapid", "classical", "daily"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  className={cn("chip", filters.category === value && "chip-accent")}
                  onClick={() => setFilters((prev) => ({ ...prev, category: value }))}
                >
                  {value === "all" ? "Todas" : CATEGORY_LABELS[value as GameCategory]}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <p className="mb-1.5 text-[0.6875rem] font-bold uppercase tracking-wide text-muted">Resultado</p>
              <div className="flex flex-wrap gap-1.5">
                {(["all", "win", "draw", "loss"] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    className={cn("chip", filters.outcome === value && "chip-accent")}
                    onClick={() => setFilters((prev) => ({ ...prev, outcome: value }))}
                  >
                    {value === "all" ? "Todos" : value === "win" ? "Victorias" : value === "draw" ? "Empates" : "Derrotas"}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-[0.6875rem] font-bold uppercase tracking-wide text-muted">Color</p>
              <div className="flex flex-wrap gap-1.5">
                {(["all", "w", "b"] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    className={cn("chip", filters.color === value && "chip-accent")}
                    onClick={() => setFilters((prev) => ({ ...prev, color: value }))}
                  >
                    {value === "all" ? "Ambos" : value === "w" ? "Blancas" : "Negras"}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Card>
      ) : null}

      {/* Historial de la cuenta */}
      {account ? (
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="section-title">
              {snapshot?.displayName ?? account.username} · partidas
            </h2>
            {loading ? <Icon name="refresh" size={14} className="animate-spin text-muted" /> : null}
          </div>
          {filteredAccountGames.length > 0 ? (
            <ul className="space-y-2">
              {filteredAccountGames.map((game) => (
                <GameCard
                  key={game.id}
                  game={game}
                  opponent={game.opponent ? opponents.get(game.opponent.toLowerCase()) : undefined}
                  onReview={review}
                  onDelete={remove}
                />
              ))}
            </ul>
          ) : (
            <Card className="p-6 text-center text-sm text-muted">
              {accountGames.length === 0
                ? loading
                  ? "Importando tus últimas partidas…"
                  : "Sin partidas de esta cuenta aún. Pulsa actualizar o juega una partida en la plataforma."
                : "Ninguna partida pasa los filtros."}
            </Card>
          )}
        </section>
      ) : null}

      {/* Partidas locales */}
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="section-title">En FreeChess</h2>
          <Link href="/jugar/motor" className="chip chip-accent">
            <Icon name="play" size={12} /> Jugar ahora
          </Link>
        </div>
        {visibleLocal.length > 0 ? (
          <ul className="space-y-2">
            {visibleLocal.map((game) => (
              <GameCard
                key={game.id}
                game={game}
                opponent={undefined}
                onReview={review}
                onDelete={remove}
              />
            ))}
          </ul>
        ) : (
          <Card className="p-6 text-center text-sm text-muted">
            Aún no hay partidas guardadas en el dispositivo.
          </Card>
        )}
      </section>
    </div>
  );
}
