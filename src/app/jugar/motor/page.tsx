"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Chess, type Color } from "chess.js";
import { GameScreen } from "@/components/play/GameScreen";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Controls";
import { Card } from "@/components/ui/Primitives";
import { Icon } from "@/components/ui/Icon";
import { useSettings } from "@/lib/hooks/useSettings";
import { useDbQuery } from "@/lib/hooks/useDbQuery";
import { ENGINE_LEVELS } from "@/lib/engine/levels";
import { getGame, listGames } from "@/lib/storage/db";
import { pgnHeaders } from "@/lib/chess/notation";

const TIME_CONTROLS = [
  { value: "", label: "Sin reloj" },
  { value: "5+3", label: "5 min + 3 s" },
  { value: "10+0", label: "10 min" },
  { value: "15+10", label: "15 min + 10 s" },
  { value: "30+0", label: "30 min" },
];

function EngineGameContent() {
  const router = useRouter();
  const params = useSearchParams();
  const resumeId = params.get("resume");
  const { settings } = useSettings();
  const [color, setColor] = useState<Color>("w");
  const [level, setLevel] = useState(String(settings.engineLevel ?? 5));
  const [timeControl, setTimeControl] = useState("10+0");
  const [fen, setFen] = useState(() => params.get("fen") ?? "");
  const [fenError, setFenError] = useState<string | null>(null);
  const [started, setStarted] = useState(false);
  const [resumeMoves, setResumeMoves] = useState<ReturnType<Chess["history"]> | undefined>();
  const [resumeFen, setResumeFen] = useState<string | undefined>();
  const [resumeColor, setResumeColor] = useState<Color>("w");
  const [resumeLevel, setResumeLevel] = useState(5);
  const [resumeTc, setResumeTc] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const { data: savedGames } = useDbQuery(() => listGames(50), []);
  const unfinished = (savedGames ?? []).filter(
    (record) => record.mode === "engine" && record.result === "*",
  );

  useEffect(() => {
    if (!resumeId) return;
    let active = true;
    void getGame(resumeId).then((record) => {
      if (!active || !record) {
        if (active) setError("No se encontró la partida guardada.");
        return;
      }
      const headers = pgnHeaders(record.pgn);
      const fenHeader = headers.FEN;
      const chess = new Chess();
      try {
        chess.loadPgn(record.pgn);
      } catch {
        if (active) setError("La partida guardada no se pudo cargar.");
        return;
      }
      setResumeMoves(chess.history({ verbose: true }));
      setResumeFen(fenHeader ?? record.initialFen ?? undefined);
      setResumeColor(record.playerColor ?? "w");
      setResumeLevel(record.engineLevel ?? 5);
      setResumeTc(record.timeControl);
      setColor(record.playerColor ?? "w");
      setStarted(true);
    });
    return () => {
      active = false;
    };
  }, [resumeId]);

  const start = () => {
    if (fen.trim()) {
      try {
        new Chess(fen.trim());
      } catch (error) {
        setFenError(error instanceof Error ? error.message : "FEN inválido.");
        return;
      }
    }
    setFenError(null);
    setStarted(true);
  };

  if (started) {
    return (
      <GameScreen
        mode="engine"
        playerColor={resumeId ? resumeColor : color}
        engineSkillLevel={resumeId ? resumeLevel : Number(level)}
        timeControl={resumeId ? resumeTc : timeControl || undefined}
        initialFen={resumeId ? resumeFen : fen.trim() || undefined}
        initialMoves={resumeId ? (resumeMoves as never) : undefined}
        onExit={() => router.push("/jugar")}
      />
    );
  }

  return (
    <div className="page space-y-4">
      <div>
        <Button variant="ghost" size="sm" icon="arrow-left" onClick={() => router.push("/jugar")}>
          Volver
        </Button>
        <h1 className="page-title mt-2">Jugar contra el motor</h1>
        <p className="mt-1 text-sm text-muted">Todo sucede en tu dispositivo.</p>
      </div>

      {error ? <Card className="border-danger/40 p-4 text-sm text-danger">{error}</Card> : null}

      <div className="grid gap-3 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="section-title">Configuración</h2>
          <div className="mt-4 space-y-4">
            <div>
              <span className="label">Tu color</span>
              <div className="grid grid-cols-2 gap-2">
                {(["w", "b"] as Color[]).map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setColor(value)}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-semibold ${
                      color === value ? "border-accent bg-accent-soft text-accent" : "border-line bg-surface-2"
                    }`}
                  >
                    <span className={`h-3 w-3 rounded-full ring-1 ring-black/30 ${value === "w" ? "bg-white" : "bg-ink"}`} />
                    {value === "w" ? "Blancas" : "Negras"}
                  </button>
                ))}
              </div>
            </div>

            <Select
              label="Nivel del motor"
              value={level}
              onChange={setLevel}
              options={ENGINE_LEVELS.map((item) => ({
                value: String(item.level),
                label: `${item.label} — ${item.description}`,
              }))}
            />

            <Select
              label="Control de tiempo"
              value={timeControl}
              onChange={setTimeControl}
              options={TIME_CONTROLS}
            />

            <div>
              <label htmlFor="fen" className="label">
                Posición inicial (opcional)
              </label>
              <input
                id="fen"
                className="input"
                value={fen}
                onChange={(event) => setFen(event.target.value)}
                placeholder="Pega un FEN para empezar desde una posición"
                autoComplete="off"
                spellCheck={false}
              />
              {fenError ? <p className="mt-1 text-xs text-danger">{fenError}</p> : null}
            </div>

            <Button variant="primary" size="md" icon="play" onClick={start} className="w-full">
              Empezar partida
            </Button>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="section-title">Rápido</h2>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="chip"><Icon name="shield" size={12} /> Privado</span>
            <span className="chip"><Icon name="zap" size={12} /> 10 niveles</span>
            <span className="chip"><Icon name="clock" size={12} /> Con reloj</span>
            <span className="chip"><Icon name="refresh" size={12} /> Revancha</span>
          </div>
          {unfinished.length > 0 ? (
            <div className="mt-4 space-y-2">
              <p className="text-xs font-bold uppercase tracking-wide text-muted">Sin terminar</p>
              {unfinished.map((record) => (
                <button
                  key={record.id}
                  type="button"
                  className="flex w-full items-center justify-between rounded-lg border border-line bg-surface-2 px-3 py-2 text-sm transition-colors hover:border-accent/40"
                  onClick={() => router.push(`/jugar/motor?resume=${record.id}`)}
                >
                  <span className="font-semibold">Nivel {record.engineLevel ?? "—"} · {record.movesCount} jugadas</span>
                  <span className="chip chip-accent">Continuar</span>
                </button>
              ))}
            </div>
          ) : null}
        </Card>
      </div>
    </div>
  );
}


export default function EngineGamePage() {
  return (
    <Suspense fallback={<div className="page text-sm text-muted">Cargando…</div>}>
      <EngineGameContent />
    </Suspense>
  );
}
