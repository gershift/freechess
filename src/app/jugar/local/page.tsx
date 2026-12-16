"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Chess, type Color } from "chess.js";
import { GameScreen } from "@/components/play/GameScreen";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Controls";
import { Card } from "@/components/ui/Primitives";

const TIME_CONTROLS = [
  { value: "", label: "Sin reloj" },
  { value: "5+3", label: "5 min + 3 s" },
  { value: "10+0", label: "10 min" },
  { value: "15+10", label: "15 min + 10 s" },
  { value: "30+0", label: "30 min" },
];

export function LocalGamePage() {
  const router = useRouter();
  const [orientation, setOrientation] = useState<Color>("w");
  const [timeControl, setTimeControl] = useState("");
  const [fen, setFen] = useState("");
  const [fenError, setFenError] = useState<string | null>(null);
  const [started, setStarted] = useState(false);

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
        mode="local"
        playerColor={orientation}
        engineSkillLevel={1}
        timeControl={timeControl || undefined}
        initialFen={fen.trim() || undefined}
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
        <h1 className="page-title mt-2">Dos jugadores</h1>
        <p className="mt-1 text-sm text-muted">
          Jugad en el mismo dispositivo. El reloj y el historial funcionan igual que en una partida contra el motor.
        </p>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="section-title">Configuración</h2>
          <div className="mt-4 space-y-4">
            <div>
              <span className="label">Orientación inicial</span>
              <div className="grid grid-cols-2 gap-2">
                {(["w", "b"] as Color[]).map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setOrientation(value)}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-semibold ${
                      orientation === value ? "border-accent bg-accent-soft text-accent" : "border-line bg-surface-2"
                    }`}
                  >
                    <span className={`h-3 w-3 rounded-full ring-1 ring-black/30 ${value === "w" ? "bg-white" : "bg-ink"}`} />
                    {value === "w" ? "Blancas abajo" : "Negras abajo"}
                  </button>
                ))}
              </div>
            </div>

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

            <Button variant="primary" icon="play" onClick={start} className="w-full">
              Empezar partida
            </Button>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="section-title">Consejos para jugar en el mismo dispositivo</h2>
          <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-muted">
            <li>Colocad el dispositivo entre los dos jugadores y girad el tablero al cambiar de turno.</li>
            <li>El reloj cambia de lado automáticamente después de cada jugada.</li>
            <li>Podéis acordar tablas en cualquier momento desde el panel lateral.</li>
            <li>Al terminar, la partida se guarda en el historial local y podéis revisarla con el motor.</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}

export default LocalGamePage;
