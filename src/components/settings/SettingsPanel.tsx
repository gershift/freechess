"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSettings } from "@/lib/hooks/useSettings";
import { PIECE_SETS, PIECE_SET_PATH } from "@/lib/chess/piece-sets";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Select, Toggle } from "@/components/ui/Controls";
import { Card } from "@/components/ui/Primitives";
import { getSharedEngine } from "@/lib/engine/client";
import { ENGINE_LEVELS } from "@/lib/engine/levels";
import { exportData, importData, wipeData } from "@/lib/storage/db";
import { downloadText } from "@/lib/utils";
import { promptInstall, useInstallable } from "@/lib/pwa";
import { PROVIDER_LABEL } from "@/lib/external/profile";
import type { BoardTheme, ThemeName } from "@/lib/types";

const THEMES: { id: ThemeName; label: string; description: string }[] = [
  { id: "dark", label: "Oscuro", description: "Cómodo para sesiones largas." },
  { id: "light", label: "Claro", description: "Fondo claro y contraste suave." },
  { id: "contrast", label: "Alto contraste", description: "Negro puro y acentos intensos." },
];

const BOARDS: { id: BoardTheme; label: string; light: string; dark: string; texture?: string }[] = [
  { id: "green", label: "Verde", light: "#ebecd0", dark: "#739552", texture: "/textures/felt.png" },
  { id: "brown", label: "Madera", light: "#f0d9b5", dark: "#b58863", texture: "/textures/wood.png" },
  { id: "wood", label: "Nogal", light: "#ecd9b4", dark: "#9a6b45", texture: "/textures/wood.png" },
  { id: "marble", label: "Mármol", light: "#e9e7e1", dark: "#8d939b", texture: "/textures/marble.png" },
  { id: "blue", label: "Azul", light: "#dee6ef", dark: "#7d9bb4" },
  { id: "ice", label: "Hielo", light: "#e6f0f8", dark: "#7d9fbd" },
  { id: "purple", label: "Violeta", light: "#ded4f2", dark: "#9485c9" },
  { id: "slate", label: "Pizarra", light: "#b9bfc7", dark: "#59626c" },
  { id: "coral", label: "Coral", light: "#f4dcd6", dark: "#c0707d" },
];

export function SettingsPanel() {
  const router = useRouter();
  const { settings, update, reset } = useSettings();
  const [importOpen, setImportOpen] = useState(false);
  const [wipeOpen, setWipeOpen] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [engineTest, setEngineTest] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [installMessage, setInstallMessage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const installable = useInstallable();

  const exportAll = async () => {
    const payload = await exportData();
    downloadText(
      `freechess-respaldo-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(payload, null, 2),
      "application/json",
    );
  };

  const testEngine = async () => {
    setTesting(true);
    setEngineTest(null);
    try {
      const engine = getSharedEngine();
      await engine.init();
      const best = await engine.analyze(
        "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
        { depth: 8, multiPv: 1 },
      );
      setEngineTest(`Stockfish responde correctamente. Mejor jugada a profundidad 8: ${best}`);
    } catch (error) {
      setEngineTest(`No se pudo ejecutar el motor: ${error instanceof Error ? error.message : "error desconocido"}`);
    } finally {
      setTesting(false);
    }
  };

  const handleImport = async (file: File) => {
    const text = await file.text();
    try {
      const payload = JSON.parse(text);
      const result = await importData(payload);
      setImportMessage(result.ok ? "Respaldo importado correctamente." : result.error ?? "No se pudo importar.");
    } catch {
      setImportMessage("El archivo no es un respaldo JSON válido.");
    }
  };

  return (
    <div className="page space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">Ajustes</p>
        <h1 className="page-title mt-1">Tu experiencia.</h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
          Preferencias guardadas en este dispositivo. Nada se envía a un servidor.
        </p>
      </div>

      <Card className="p-5">
        <h2 className="section-title">Tema visual</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {THEMES.map((theme) => (
            <button
              key={theme.id}
              type="button"
              onClick={() => void update({ theme: theme.id })}
              className={`rounded-xl border p-3 text-left transition-colors ${
                settings.theme === theme.id ? "border-accent bg-accent-soft" : "border-line bg-surface-2"
              }`}
            >
              <span className="block h-10 w-full rounded-lg border border-line" style={{ background: theme.id === "dark" ? "#08120e" : theme.id === "light" ? "#f3f6f2" : "#000" }}>
                <span className="ml-2 mt-2 block h-4 w-8 rounded" style={{ background: theme.id === "light" ? "#047857" : "#34d399" }} />
              </span>
              <p className="mt-2 text-sm font-bold">{theme.label}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">{theme.description}</p>
            </button>
          ))}
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="section-title">Tablero</h2>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {BOARDS.map((board) => (
            <button
              key={board.id}
              type="button"
              onClick={() => void update({ boardTheme: board.id })}
              aria-pressed={settings.boardTheme === board.id}
              className={`rounded-xl border p-2 text-center transition-colors ${
                settings.boardTheme === board.id ? "border-accent bg-accent-soft" : "border-line bg-surface-2"
              }`}
            >
              <span
                className="block h-8 w-full overflow-hidden rounded-lg border border-line"
                style={{
                  backgroundColor: board.light,
                  backgroundImage: board.texture
                    ? `url(${board.texture}), repeating-conic-gradient(${board.light} 0% 25%, ${board.dark} 0% 50%)`
                    : `repeating-conic-gradient(${board.light} 0% 25%, ${board.dark} 0% 50%)`,
                  backgroundSize: board.texture ? "36px, 20px 20px" : "20px 20px",
                  backgroundBlendMode: "multiply",
                }}
              />
              <span className="mt-1.5 block text-xs font-bold">{board.label}</span>
            </button>
          ))}
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="section-title">Piezas</h2>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {PIECE_SETS.map((setOption) => (
            <button
              key={setOption.id}
              type="button"
              onClick={() => void update({ pieceSet: setOption.id })}
              aria-pressed={settings.pieceSet === setOption.id}
              className={`rounded-xl border p-2 text-center transition-colors ${
                settings.pieceSet === setOption.id ? "border-accent bg-accent-soft" : "border-line bg-surface-2"
              }`}
            >
              <img
                src={PIECE_SET_PATH[setOption.id]("wN")}
                alt=""
                className="mx-auto h-8 w-8"
                width={32}
                height={32}
              />
              <span className="mt-1 block text-xs font-bold">{setOption.label}</span>
              <span className="block text-[0.625rem] text-muted">{setOption.hint}</span>
            </button>
          ))}
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="section-title">Juego y sonido</h2>
        <div className="mt-2 divide-y divide-line">
          <Toggle
            checked={settings.sound}
            onChange={(value) => void update({ sound: value })}
            label="Sonidos"
            description="Movimientos, capturas y final de partida."
          />
          <Toggle
            checked={settings.showCoordinates}
            onChange={(value) => void update({ showCoordinates: value })}
            label="Coordenadas"
            description="Muestra letras y números en el tablero."
          />
          <label className="flex items-center justify-between gap-4 py-3">
            <span>
              <span className="block text-sm font-semibold">Volumen</span>
              <span className="mt-0.5 block text-xs text-muted">Efectos del juego.</span>
            </span>
            <span className="flex items-center gap-2">
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.volume}
                onChange={(event) => void update({ volume: Number(event.target.value) })}
                className="w-32 accent-emerald-500"
                aria-label="Volumen de sonido"
              />
            </span>
          </label>
          <Toggle
            checked={settings.animations}
            onChange={(value) => void update({ animations: value })}
            label="Animaciones"
          />
          <label className="flex items-center justify-between gap-4 py-3">
            <span>
              <span className="block text-sm font-semibold">Meta diaria</span>
              <span className="mt-0.5 block text-xs text-muted">Minutos de práctica al día.</span>
            </span>
            <span className="flex items-center gap-2">
              <input
                type="range"
                min={5}
                max={30}
                step={5}
                value={settings.dailyGoalMinutes}
                onChange={(event) => void update({ dailyGoalMinutes: Number(event.target.value) })}
                className="w-28 accent-emerald-500"
                aria-label="Meta diaria en minutos"
              />
              <span className="tabular w-12 text-right text-sm font-semibold">{settings.dailyGoalMinutes} min</span>
            </span>
          </label>
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="section-title">Motor y análisis</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          Stockfish 19 Lite WASM, un solo hilo, se carga bajo demanda. Los niveles 1-9 limitan fuerza y profundidad.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Select
            label="Nivel por defecto"
            value={String(settings.engineLevel)}
            onChange={(value) => void update({ engineLevel: Number(value) })}
            options={ENGINE_LEVELS.map((level) => ({ value: String(level.level), label: level.label }))}
          />
          <Select
            label="Líneas de análisis (MultiPV)"
            value={String(settings.multiPv)}
            onChange={(value) => void update({ multiPv: Number(value) })}
            options={[1, 2, 3, 4, 5].map((value) => ({ value: String(value), label: `${value} línea${value === 1 ? "" : "s"}` }))}
          />
          <Select
            label="Profundidad de análisis"
            value={String(settings.analysisDepth)}
            onChange={(value) => void update({ analysisDepth: Number(value) })}
            options={[10, 12, 14, 16, 18, 20].map((value) => ({ value: String(value), label: `Profundidad ${value}` }))}
          />
          <Select
            label="Profundidad de revisión"
            value={String(settings.reviewDepth)}
            onChange={(value) => void update({ reviewDepth: Number(value) })}
            options={[6, 8, 10, 12, 14].map((value) => ({ value: String(value), label: `Profundidad ${value}` }))}
          />
        </div>
        <div className="mt-4">
          <Button size="sm" icon="zap" onClick={() => void testEngine()} disabled={testing}>
            {testing ? "Probando motor…" : "Probar motor en este dispositivo"}
          </Button>
          {engineTest ? <p className="mt-2 text-xs text-muted">{engineTest}</p> : null}
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="section-title">Umbrales de clasificación</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          Pérdida de centipeones (cp) respecto a la mejor jugada, al estilo del game review de chess.com. Los
          valores por defecto siguen sus cortes clásicos (~0.1 / 0.5 / 1 / 2 peones). Puedes ajustarlos a tu
          criterio.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { key: "excellent" as const, label: "Excelente ≤" },
            { key: "good" as const, label: "Buena ≤" },
            { key: "inaccuracy" as const, label: "Inexactitud ≤" },
            { key: "mistake" as const, label: "Error ≤" },
          ].map((item) => (
            <label key={item.key}>
              <span className="label">{item.label}</span>
              <input
                type="number"
                min={0}
                className="input tabular"
                value={settings.thresholds[item.key]}
                onChange={(event) =>
                  void update({
                    thresholds: { ...settings.thresholds, [item.key]: Math.max(0, Number(event.target.value)) },
                  })
                }
              />
            </label>
          ))}
        </div>
        <p className="mt-2 text-[0.6875rem] text-muted">
          Por encima del umbral de error (2 peones) la jugada se marca como Grave.
        </p>
        <Button
          size="sm"
          className="mt-3"
          icon="refresh"
          onClick={() => void update({ thresholds: { excellent: 10, good: 50, inaccuracy: 100, mistake: 200 } })}
        >
          Restaurar criterio chess.com
        </Button>
      </Card>

      <Card className="p-5">
        <h2 className="section-title">Cuenta externa</h2>
        {settings.external ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="chip chip-accent">
              {PROVIDER_LABEL[settings.external.provider]} · {settings.external.username}
            </span>
            <Button size="sm" variant="danger" icon="x" onClick={() => void update({ external: null })}>
              Desconectar
            </Button>
          </div>
        ) : (
          <p className="mt-2 text-xs text-muted">
            Enlaza una cuenta pública desde tu perfil para ver tus ratings y tus últimas partidas.
          </p>
        )}
        <Button size="sm" className="mt-3" icon="sparkles" onClick={() => void update({ onboarded: false })}>
          Volver a ver la bienvenida
        </Button>
      </Card>

      <Card className="p-5">
        <h2 className="section-title">Datos y privacidad</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          Tus partidas y progreso se guardan solo en este dispositivo. Puedes exportarlos o borrarlos cuando quieras.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="sm" icon="download" onClick={() => void exportAll()}>Exportar respaldo</Button>
          <Button size="sm" icon="upload" onClick={() => setImportOpen(true)}>Importar respaldo</Button>
          <Button size="sm" variant="danger" icon="trash" onClick={() => setWipeOpen(true)}>Borrar todos los datos</Button>
        </div>
        {installable ? (
          <div className="mt-4 rounded-xl border border-accent/30 bg-accent-soft p-3">
            <p className="text-sm font-semibold text-accent">Instalar FreeChess</p>
            <p className="mt-1 text-xs text-muted">Añade la aplicación a tu pantalla de inicio para usarla como app.</p>
            <Button
              size="sm"
              className="mt-2"
              variant="primary"
              icon="install"
              onClick={() => void promptInstall().then((result) => setInstallMessage(result === "accepted" ? "Instalación iniciada." : result === "dismissed" ? "Instalación cancelada." : "Instalación no disponible en este navegador."))}
            >
              Instalar
            </Button>
            {installMessage ? <p className="mt-2 text-xs text-muted">{installMessage}</p> : null}
          </div>
        ) : null}
      </Card>

      <Card className="p-5">
        <h2 className="section-title">Acerca de FreeChess</h2>
        <div className="mt-2 space-y-1.5 text-xs leading-relaxed text-muted">
          <p>Versión 0.3.0 · sin registro · sin anuncios.</p>
          <p>El proyecto no está afiliado a Lichess ni a Chess.com.</p>
        </div>
        <details className="mt-2 rounded-lg border border-line bg-surface-2 p-2.5 text-xs text-muted">
          <summary className="cursor-pointer font-bold text-ink">Licencias y fuentes de datos</summary>
          <p className="mt-1.5 leading-relaxed">
            Motor: Stockfish 19 Lite WASM (GPLv3). Reglas: chess.js (BSD-2-Clause). Piezas: cburnett
            (CC BY-SA 3.0). Puzles: Lichess Puzzle Database (CC0). Banderas: flagcdn. Detalles en
            LICENSES.md.
          </p>
        </details>
        <div className="mt-3">
          <Button size="sm" variant="ghost" icon="rotate" onClick={() => void reset()}>
            Restaurar preferencias
          </Button>
        </div>
      </Card>

      <Modal
        open={importOpen}
        onClose={() => { setImportOpen(false); setImportMessage(null); }}
        title="Importar respaldo"
      >
        <div className="space-y-3">
          <p className="text-sm text-muted">Selecciona un archivo JSON exportado desde FreeChess.</p>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="block w-full text-xs text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-surface-3 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-ink"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void handleImport(file);
            }}
          />
          {importMessage ? <p className="text-xs text-accent">{importMessage}</p> : null}
        </div>
      </Modal>

      <Modal
        open={wipeOpen}
        onClose={() => setWipeOpen(false)}
        title="¿Borrar todos los datos?"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setWipeOpen(false)}>Cancelar</Button>
            <Button
              variant="danger"
              onClick={() => {
                void wipeData().then(() => {
                  setWipeOpen(false);
                  router.push("/");
                });
              }}
            >
              Borrar todo
            </Button>
          </div>
        }
      >
        <p className="text-sm text-muted">
          Se eliminarán partidas, progreso, repertorio, posiciones y notas de este dispositivo. Esta acción no se
          puede deshacer. Las preferencias visuales se conservan.
        </p>
      </Modal>
    </div>
  );
}
