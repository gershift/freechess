"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Chess } from "chess.js";
import { Button } from "@/components/ui/Button";
import { Badge, Card } from "@/components/ui/Primitives";
import { Board } from "@/components/board/Board";
import { validateFen, materialBalance } from "@/lib/chess/adapter";
import { downloadText } from "@/lib/utils";
import { exportData } from "@/lib/storage/db";
import { PositionEditor } from "./PositionEditor";

export function ToolsHub() {
  const router = useRouter();
  const [fen, setFen] = useState("");
  const [fenResult, setFenResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [pgn, setPgn] = useState("");
  const [pgnError, setPgnError] = useState<string | null>(null);
  const [compareA, setCompareA] = useState("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1");
  const [compareB, setCompareB] = useState("r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3");
  const [editorOpen, setEditorOpen] = useState(false);

  const checkFen = () => {
    const result = validateFen(fen);
    if (!result.ok) {
      setFenResult({ ok: false, message: result.error ?? "FEN inválido." });
      return;
    }
    try {
      const chess = new Chess(fen);
      setFenResult({
        ok: true,
        message: `Posición válida · ${chess.turn() === "w" ? "mueven blancas" : "mueven negras"} · ${chess.moves().length} jugadas legales`,
      });
    } catch (error) {
      setFenResult({ ok: false, message: error instanceof Error ? error.message : "FEN inválido." });
    }
  };

  const importPgn = () => {
    if (!pgn.trim()) {
      setPgnError("Pega una partida PGN.");
      return;
    }
    sessionStorage.setItem("freechess:pending-pgn", pgn);
    router.push("/analizar");
  };

  const exportAll = async () => {
    const payload = await exportData();
    downloadText(
      `freechess-respaldo-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(payload, null, 2),
      "application/json",
    );
  };

  const compareInfo = (value: string) => {
    const result = validateFen(value);
    if (!result.ok) return { ok: false as const, error: result.error };
    try {
      const chess = new Chess(value);
      return { ok: true as const, turn: chess.turn(), moves: chess.moves().length, material: materialBalance(value) };
    } catch {
      return { ok: false as const, error: "FEN inválido." };
    }
  };

  const a = compareInfo(compareA);
  const b = compareInfo(compareB);

  return (
    <div className="page space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">Herramientas</p>
        <h1 className="page-title mt-1">Utilidades de estudio.</h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
          Valida posiciones, edita tableros, importa partidas y compara posiciones. Todo local, sin cuentas.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="section-title">Validador de FEN</h2>
          <p className="mt-1 text-xs text-muted">Comprueba que una posición sea legal antes de analizarla.</p>
          <div className="mt-3 flex gap-2">
            <input className="input font-mono text-xs" value={fen} onChange={(event) => setFen(event.target.value)} placeholder="Pega un FEN" />
            <Button size="sm" onClick={checkFen}>Validar</Button>
          </div>
          {fenResult ? (
            <p className={`mt-2 text-xs ${fenResult.ok ? "text-accent" : "text-danger"}`}>{fenResult.message}</p>
          ) : null}
          {fenResult?.ok ? (
            <Button size="sm" className="mt-2" icon="analysis" onClick={() => router.push(`/analizar?fen=${encodeURIComponent(fen)}`)}>
              Abrir en análisis
            </Button>
          ) : null}
        </Card>

        <Card className="p-5">
          <h2 className="section-title">Importar PGN rápido</h2>
          <p className="mt-1 text-xs text-muted">Pega una partida y ábrela directamente en el analizador.</p>
          <textarea
            className="input mt-3 min-h-24 resize-y font-mono text-xs"
            value={pgn}
            onChange={(event) => { setPgn(event.target.value); setPgnError(null); }}
            placeholder="1. e4 e5 2. Nf3 Nc6 3. Bb5 a6…"
          />
          {pgnError ? <p className="mt-1 text-xs text-danger">{pgnError}</p> : null}
          <Button className="mt-2" size="sm" variant="primary" icon="analysis" onClick={importPgn}>Analizar en el tablero</Button>
        </Card>
      </div>

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="section-title">Editor de posiciones</h2>
            <p className="mt-1 text-xs text-muted">Construye una posición desde cero o modifícala para practicar una idea.</p>
          </div>
          <Button size="sm" icon={editorOpen ? "chevron-down" : "edit"} onClick={() => setEditorOpen((value) => !value)}>
            {editorOpen ? "Ocultar" : "Abrir editor"}
          </Button>
        </div>
        {editorOpen ? <div className="mt-4"><PositionEditor /></div> : null}
      </Card>

      <Card className="p-5">
        <h2 className="section-title">Comparador de posiciones</h2>
        <p className="mt-1 text-xs text-muted">Contrasta dos FEN: turno, jugadas legales y balance material.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {[
            { label: "Posición A", value: compareA, set: setCompareA, info: a },
            { label: "Posición B", value: compareB, set: setCompareB, info: b },
          ].map((item) => (
            <div key={item.label} className="space-y-2">
              <label className="block">
                <span className="label">{item.label}</span>
                <input className="input font-mono text-xs" value={item.value} onChange={(event) => item.set(event.target.value)} />
              </label>
              {item.info.ok ? (
                <>
                  <Board fen={item.value} interactive={false} showCoordinates ariaLabel={item.label} />
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    <Badge>{item.info.turn === "w" ? "Mueven blancas" : "Mueven negras"}</Badge>
                    <Badge>{item.info.moves} jugadas legales</Badge>
                    <Badge tone={item.info.material >= 0 ? "accent" : "warning"}>
                      Material {item.info.material >= 0 ? "+" : ""}{item.info.material}
                    </Badge>
                  </div>
                </>
              ) : (
                <p className="text-xs text-danger">{item.info.error}</p>
              )}
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="section-title">Respaldo de datos</h2>
          <p className="mt-1 text-xs text-muted">
            Descarga un JSON con partidas, progreso, repertorio y notas. Puedes importarlo desde Ajustes.
          </p>
          <Button className="mt-3" size="sm" icon="download" onClick={() => void exportAll()}>Descargar respaldo</Button>
        </Card>
        <Card className="p-5">
          <h2 className="section-title">Bases de finales</h2>
          <Badge tone="warning">Investigación</Badge>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            La consulta de tablebases (posiciones con 7 piezas o menos) requiere una base local de gran tamaño.
            Está registrada como investigación en el backlog; no se simulan resultados.
          </p>
        </Card>
      </div>
    </div>
  );
}
