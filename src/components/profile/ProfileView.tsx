"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Card, Badge } from "@/components/ui/Primitives";
import { Avatar } from "@/components/profile/Avatar";
import { CategoryIcon, CATEGORY_COLORS, type CategoryKind } from "@/components/ui/CategoryIcon";
import { ConnectForm } from "@/components/profile/ConnectForm";
import { useExternalProfile } from "@/lib/hooks/useExternalProfile";
import { useDbQuery } from "@/lib/hooks/useDbQuery";
import { useSettings } from "@/lib/hooks/useSettings";
import { useNow } from "@/lib/hooks/useNow";
import { listActivity, listAttempts, listGames } from "@/lib/storage/db";
import { computeStreak, gameStats, puzzleStats } from "@/lib/stats";
import { PUZZLES } from "@/lib/puzzles/data";
import { formatMinutes } from "@/lib/utils";

/* Mapa de claves de rating externas → categoría con logo. */
const RATING_KIND: Record<string, CategoryKind> = {
  bullet: "bullet",
  blitz: "blitz",
  rapid: "rapid",
  classical: "classical",
  puzzle: "puzzles",
  puzzles: "puzzles",
  chess_bullet: "bullet",
  chess_blitz: "blitz",
  chess_rapid: "rapid",
  chess_daily: "daily",
  chess960: "classical",
};

const RATING_ORDER: CategoryKind[] = ["bullet", "blitz", "rapid", "classical", "daily", "puzzles"];

function StatTile({
  kind,
  value,
  label,
}: {
  kind: CategoryKind;
  value: string | number;
  label: string;
}) {
  return (
    <Card className="card-hover p-4">
      <div className="flex items-start justify-between">
        <p className="tabular text-2xl font-bold leading-none">{value}</p>
        <CategoryIcon kind={kind} size={20} />
      </div>
      <p className="mt-2 text-[0.6875rem] font-bold uppercase tracking-[0.1em] text-muted">{label}</p>
    </Card>
  );
}

/** Página de perfil: identidad de la cuenta enlazada + estadísticas + historial. */
export function ProfileView() {
  const { settings, update } = useSettings();
  const { external, snapshot, loading, error, refresh, unlink } = useExternalProfile();
  const now = useNow();
  const { data: attempts } = useDbQuery(() => listAttempts(500), []);
  const { data: games } = useDbQuery(() => listGames(60), []);
  const { data: activity } = useDbQuery(() => listActivity(500), []);

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(settings.profileName);
  const [confirmUnlink, setConfirmUnlink] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const stats = puzzleStats(attempts ?? [], PUZZLES);
  const gamesStats = gameStats(games ?? []);
  const streak = computeStreak(activity ?? [], now);
  const totalSeconds = (activity ?? []).reduce((total, event) => total + event.durationSec, 0);
  const trend = stats.ratingTrend;
  const puzzleRating = trend.length
    ? Math.round(trend.slice(-20).reduce((total, point) => total + point.rating, 0) / Math.min(20, trend.length))
    : null;

  const saveName = () => {
    const name = nameDraft.trim().slice(0, 24) || "Jugador";
    void update({ profileName: name });
    setEditingName(false);
  };

  const onAvatarFile = (file: File) => {
    const reader = new FileReader();
    reader.onerror = () => undefined;
    reader.onload = () => {
      const src = String(reader.result);
      const image = new window.Image();
      image.onerror = () => undefined;
      image.onload = () => {
        // Cuadrado, 256 px, JPEG: suficiente para avatar y ligero para IndexedDB.
        const canvas = document.createElement("canvas");
        canvas.width = 256;
        canvas.height = 256;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.fillStyle = "#26272c";
        ctx.fillRect(0, 0, 256, 256);
        const side = Math.min(image.width, image.height);
        ctx.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 256, 256);
        void update({ avatar: canvas.toDataURL("image/jpeg", 0.85) });
      };
      image.src = src;
    };
    reader.readAsDataURL(file);
  };

  const externalRatings = (snapshot?.ratings ?? [])
    .map((rating) => ({ ...rating, kind: RATING_KIND[rating.key] }))
    .filter((rating): rating is typeof rating & { kind: CategoryKind } => Boolean(rating.kind))
    .sort((a, b) => RATING_ORDER.indexOf(a.kind) - RATING_ORDER.indexOf(b.kind));

  const providerName = external?.provider === "chesscom" ? "Chess.com" : "Lichess";

  return (
    <div className="page space-y-4">
      {/* Encabezado del perfil */}
      <Card className="texture-card relative overflow-hidden p-5">
        <div
          className="absolute inset-x-0 top-0 h-24 opacity-25"
          style={{
            background:
              "linear-gradient(120deg, color-mix(in srgb, var(--c-profile) 55%, transparent), transparent 70%)",
          }}
        />
        <div className="relative flex flex-wrap items-center gap-4">
          <div className="relative">
            <Avatar src={settings.avatar} name={settings.profileName} size={72} className="ring-2 ring-line" />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface-3 shadow-sm transition-transform hover:scale-110"
              aria-label="Cambiar foto de perfil"
              title="Cambiar foto"
            >
              <Icon name="edit" size={14} />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) onAvatarFile(file);
                event.target.value = "";
              }}
            />
          </div>

          <div className="min-w-0 flex-1">
            {external ? (
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={snapshot?.profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-display text-2xl font-semibold hover:underline"
                >
                  {snapshot?.displayName ?? settings.profileName}
                </a>
                {loading ? (
                  <Icon name="refresh" size={16} className="animate-spin text-muted" />
                ) : null}
              </div>
            ) : editingName ? (
              <div className="flex items-center gap-2">
                <input
                  className="input max-w-[16rem]"
                  value={nameDraft}
                  autoFocus
                  maxLength={24}
                  onChange={(event) => setNameDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") saveName();
                    if (event.key === "Escape") setEditingName(false);
                  }}
                />
                <Button size="sm" variant="primary" icon="check" onClick={saveName}>
                  Guardar
                </Button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setNameDraft(settings.profileName);
                  setEditingName(true);
                }}
                className="group flex items-center gap-2 text-left"
                title="Editar nombre"
              >
                <h1 className="font-display text-2xl font-semibold">{settings.profileName}</h1>
                <Icon name="edit" size={15} className="text-muted opacity-0 transition-opacity group-hover:opacity-100" />
              </button>
            )}
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              {settings.avatar ? (
                <button
                  type="button"
                  className="chip transition-transform hover:scale-105"
                  onClick={() => void update({ avatar: null })}
                >
                  <Icon name="trash" size={12} />
                  Quitar foto
                </button>
              ) : null}
              <span className="chip border-gold/40 bg-gold/10 text-gold">
                <Icon name="flame" size={12} />
                <span className="tabular">{streak.current}</span>
              </span>
              {external ? (
                <a
                  href={snapshot?.profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="chip chip-accent"
                  title={`Perfil de ${external.username}`}
                >
                  <Icon name={external.provider === "lichess" ? "globe" : "target"} size={12} />
                  {external.username}
                </a>
              ) : null}
            </div>
          </div>

          {external ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                className="btn btn-ghost btn-icon btn-sm"
                onClick={refresh}
                aria-label="Actualizar perfil"
                disabled={loading}
              >
                <Icon name="refresh" size={16} className={loading ? "animate-spin" : undefined} />
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-icon btn-sm"
                onClick={() => setConfirmUnlink((value) => !value)}
                aria-label="Desconectar cuenta"
              >
                <Icon name="x" size={16} />
              </button>
            </div>
          ) : null}
        </div>

        {error ? (
          <p className="relative mt-3 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-xs font-semibold text-warning" role="status">
            {error}{" "}
            <button type="button" className="underline" onClick={refresh}>
              Reintentar
            </button>
          </p>
        ) : null}

        {confirmUnlink && external ? (
          <div className="relative mt-3 flex items-center gap-2 rounded-lg border border-danger/40 bg-danger/10 p-3 text-xs">
            <span className="font-semibold text-danger">¿Desconectar {external.username}?</span>
            <button type="button" className="btn btn-danger btn-sm" onClick={() => void unlink()}>
              Desconectar
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setConfirmUnlink(false)}>
              Cancelar
            </button>
          </div>
        ) : null}
      </Card>

      {/* Conectar cuenta (si no hay ninguna) */}
      {!external ? (
        <Card className="p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="sm:max-w-[15rem]">
              <p className="text-sm font-bold">Enlaza tu cuenta</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">
                Importamos tu foto, nombre, ratings y últimas partidas para analizarlas aquí.
              </p>
            </div>
            <div className="min-w-0 flex-1">
              <ConnectForm variant="compact" />
            </div>
          </div>
        </Card>
      ) : null}

      {/* Estadísticas propias */}
      <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        <StatTile kind="puzzles" value={stats.solved} label="Puzles" />
        <StatTile kind="puzzles" value={`${stats.accuracy}%`} label="Precisión" />
        <StatTile kind="storm" value={puzzleRating ?? "—"} label="Rating táctico" />
        <StatTile kind="blitz" value={streak.current} label="Racha" />
        <StatTile kind="rapid" value={gamesStats.total} label="Partidas" />
        <StatTile kind="daily" value={formatMinutes(totalSeconds)} label="Tiempo total" />
      </section>

      {/* Ratings de la cuenta enlazada */}
      {external ? (
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="section-title">Ratings · {providerName}</h2>
            {snapshot && snapshot.record.wins != null ? (
              <span className="tabular text-xs text-muted">
                {snapshot.record.wins}V · {snapshot.record.draws ?? 0}E · {snapshot.record.losses ?? 0}D
              </span>
            ) : null}
          </div>
          {externalRatings.length > 0 ? (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
              {externalRatings.slice(0, 6).map((rating) => (
                <Card key={rating.key} className="card-hover p-4">
                  <div className="flex items-center justify-between">
                    <CategoryIcon kind={rating.kind} size={22} />
                    <span className="tabular text-xl font-bold">{rating.rating}</span>
                  </div>
                  <p
                    className="mt-2 text-[0.6875rem] font-bold uppercase tracking-[0.1em]"
                    style={{ color: CATEGORY_COLORS[rating.kind] }}
                  >
                    {rating.label}
                  </p>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="p-5 text-sm text-muted">
              {loading ? "Cargando ratings…" : "Sin partidas puntuadas todavía."}
            </Card>
          )}
        </section>
      ) : null}

      {/* El historial completo vive en /analizar, con revisiones */}
      <Link
        href="/analizar"
        className="card card-hover flex items-center gap-3 p-4"
        aria-label="Ver el historial de partidas y revisarlas"
      >
        <span
          className="flex h-10 w-10 items-center justify-center rounded-xl"
          style={{ background: "color-mix(in srgb, var(--c-analysis) 15%, transparent)", color: "var(--c-analysis)" }}
        >
          <Icon name="analysis" size={20} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold">Historial de partidas</span>
          <span className="block text-xs text-muted">
            {gamesStats.total} partidas · revisa la precisión de cada una
          </span>
        </span>
        <Icon name="chevron-right" size={18} className="text-muted" />
      </Link>

      {snapshot && snapshot.gamesTotal != null ? (
        <p className="text-center text-xs text-muted">
          <Badge>{snapshot.gamesTotal} partidas en {providerName}</Badge>
        </p>
      ) : null}
    </div>
  );
}
