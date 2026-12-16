"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Chess, type Color, type Square } from "chess.js";
import { Board } from "@/components/board/Board";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Tabs } from "@/components/ui/Controls";
import { Card, Badge } from "@/components/ui/Primitives";
import { AnalysisTree, buildBookPositions, buildTreeFromPgn } from "@/lib/chess/tree";
import { buildReview } from "@/lib/chess/review";
import { validateFen } from "@/lib/chess/adapter";
import { splitPgnGames, statusLabel } from "@/lib/chess/notation";
import { applyUci } from "@/lib/chess/analysis-utils";
import { getSharedEngine } from "@/lib/engine/client";
import { scoreToWhiteCp } from "@/lib/engine/uci";
import { getGame, recordActivity, upsertGame } from "@/lib/storage/db";
import { useSettings } from "@/lib/hooks/useSettings";
import { playSound } from "@/lib/audio";
import { downloadText, scoreLabel } from "@/lib/utils";
import { EvalChart, chartPoints, ClassificationBadge } from "@/components/analysis/EvalChart";
import { EnginePanel } from "@/components/analysis/AnalysisPanels";
import { OverflowMenu } from "@/components/ui/Menu";
import { MistakeTrainer } from "@/components/analysis/MistakeTrainer";
import type { EngineLine, GameRecord, ReviewResult } from "@/lib/types";

const BOOK = buildBookPositions();

export function AnalysisWorkspace() {
  const router = useRouter();
  const params = useSearchParams();
  const { settings } = useSettings();
  const [tree, setTree] = useState<AnalysisTree>(() => {
    const fenParam = params.get("fen");
    if (fenParam) {
      try {
        new Chess(fenParam);
        return new AnalysisTree(fenParam);
      } catch {
        /* FEN inválido en la URL: posición inicial. */
      }
    }
    return new AnalysisTree();
  });
  const [, setTick] = useState(0);
  const bump = useCallback(() => setTick((value) => value + 1), []);
  const [orientation, setOrientation] = useState<Color>("w");
  const [tab, setTab] = useState("moves");
  const [analyzing, setAnalyzing] = useState(false);
  const [review, setReview] = useState<ReviewResult | null>(null);
  const [reviewEvals, setReviewEvals] = useState<Map<string, number | null>>(new Map());
  const [reviewing, setReviewing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(() => Boolean(params.get("importe")));
  const [fenOpen, setFenOpen] = useState(false);
  const [fenValue, setFenValue] = useState("");
  const [fenError, setFenError] = useState<string | null>(null);
  const [pgnText, setPgnText] = useState("");
  const [pgnError, setPgnError] = useState<string | null>(null);
  const [gamesList, setGamesList] = useState<string[]>([]);
  const [gameIndex, setGameIndex] = useState(0);
  const [loadedGame, setLoadedGame] = useState<GameRecord | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: Square; to: Square } | null>(null);
  const [mistakeMode, setMistakeMode] = useState(false);
  const [engineError, setEngineError] = useState<string | null>(null);
  const cancelRef = useRef(false);
  const reviewCancelRef = useRef(false);
  const reviewStartedAt = useRef(0);

  const current = tree.current;
  const fen = current.fen;
  const chess = useMemo(() => new Chess(fen), [fen]);
  const turn = chess.turn();
  const inCheck = chess.inCheck();
  const currentEval = reviewEvals.get(current.id) ?? null;

  const loadPgn = useCallback(
    (pgn: string) => {
      const built = buildTreeFromPgn(pgn);
      if (built.error) {
        setPgnError(built.error);
        return false;
      }
      setTree(built.tree);
      setReview(null);
      setReviewEvals(new Map());
      setReviewError(null);
      setPgnError(null);
      bump();
      return true;
    },
    [bump],
  );

  useEffect(() => {
    const gameId = params.get("game");
    if (gameId) {
      void getGame(gameId).then((record) => {
        if (!record) return;
        setLoadedGame(record);
        loadPgn(record.pgn);
      });
    }
  }, [params, loadPgn]);

  // PGN en tránsito: lo dejaron las herramientas o el perfil externo en
  // sessionStorage antes de navegar aquí ("freechess:pending-pgn"). Se consume
  // una sola vez al montar; los cambios de estado se difieren a una
  // microtarea para no encadenar renders síncronos.
  useEffect(() => {
    const pending = sessionStorage.getItem("freechess:pending-pgn");
    if (!pending) return;
    sessionStorage.removeItem("freechess:pending-pgn");
    const games = splitPgnGames(pending);
    if (games.length === 0) return;
    queueMicrotask(() => {
      setGamesList(games);
      setGameIndex(0);
      setLoadedGame(null);
      loadPgn(games[0]);
    });
  }, [loadPgn]);

  useEffect(() => {
    if (!analyzing) return;
    const engine = getSharedEngine();
    let active = true;
    void engine
      .analyze(fen, { depth: settings.analysisDepth, multiPv: settings.multiPv })
      .then(() => undefined)
      .catch((error) => {
        if (!active) return;
        setEngineError(error instanceof Error ? error.message : "No se pudo analizar.");
      });
    return () => {
      active = false;
      engine.cancel();
    };
  }, [fen, analyzing, settings.analysisDepth, settings.multiPv]);

  useEffect(() => {
    return () => {
      cancelRef.current = true;
      reviewCancelRef.current = true;
      getSharedEngine().cancel();
    };
  }, []);

  const handleMove = (from: Square, to: Square, promotion?: string) => {
    if (pendingPromotion) return;
    const instance = new Chess(fen);
    const piece = instance.get(from);
    if (piece?.type === "p" && (to[1] === "8" || to[1] === "1") && !promotion) {
      setPendingPromotion({ from, to });
      return;
    }
    try {
      const move = instance.move({ from, to, promotion });
      if (!move) return;
      tree.play(move);
      setReview(null);
      setReviewEvals(new Map());
      setPendingPromotion(null);
      playSound(move.captured ? "capture" : move.san.includes("+") ? "check" : "move", settings.volume);
      bump();
    } catch {
      /* jugada ilegal */
    }
  };

  const playUci = (uci: string) => {
    const result = applyUci(fen, uci);
    if (!result) return;
    const instance = new Chess(fen);
    const move = instance.move({
      from: uci.slice(0, 2) as Square,
      to: uci.slice(2, 4) as Square,
      promotion: uci.slice(4) || undefined,
    });
    if (!move) return;
    tree.play(move);
    setReview(null);
    setReviewEvals(new Map());
    playSound(move.captured ? "capture" : "move", settings.volume);
    bump();
  };

  const runReview = async () => {
    const line = tree.mainline();
    if (line.length < 2) {
      setReviewError("Importa o juega al menos una jugada antes de revisar.");
      return;
    }
    const engine = getSharedEngine();
    setAnalyzing(false);
    reviewCancelRef.current = false;
    setReviewing(true);
    reviewStartedAt.current = Date.now();
    setProgress(0);
    setReviewError(null);
    const evals = new Map<string, number | null>();
    const bests = new Map<string, string | null>();
    try {
      for (let index = 0; index < line.length; index++) {
        if (reviewCancelRef.current) return;
        const node = line[index];
        let last: EngineLine | undefined;
        const best = await engine.analyze(
          node.fen,
          { depth: settings.reviewDepth, multiPv: 1 },
          (info) => {
            if (info.score) last = info;
          },
        );
        const position = new Chess(node.fen);
        evals.set(node.id, scoreToWhiteCp(last?.score, position.turn()));
        bests.set(node.id, best);
        setProgress(index + 1);
      }
      if (reviewCancelRef.current) return;
      const result = buildReview(tree, {
        evals,
        bests,
        book: BOOK,
        thresholds: settings.thresholds,
      });
      result.depth = settings.reviewDepth;
      setReview(result);
      setReviewEvals(evals);
      // La precisión de la revisión queda ligada a la partida guardada:
      // aparece en el historial sin reanalizar.
      if (loadedGame) {
        const playerAccuracy =
          loadedGame.playerColor === "b"
            ? Math.round(result.accuracy.black * 10) / 10
            : Math.round(result.accuracy.white * 10) / 10;
        const record = { ...loadedGame, accuracy: playerAccuracy };
        setLoadedGame(record);
        void upsertGame(record);
      }
      void recordActivity({
        type: "review",
        label: "Partida revisada con el motor",
        durationSec: Math.round((Date.now() - reviewStartedAt.current) / 1000),
        at: Date.now(),
        meta: { accuracy: result.accuracy.overall, moves: result.plies.length },
      });
    } catch (error) {
      setReviewError(error instanceof Error ? error.message : "No se pudo completar la revisión.");
    } finally {
      setReviewing(false);
    }
  };

  const loadGameIndex = (index: number) => {
    const pgn = gamesList[index];
    if (!pgn) return;
    setGameIndex(index);
    if (loadPgn(pgn)) setLoadedGame(null);
  };

  const importPgn = () => {
    const games = splitPgnGames(pgnText);
    if (games.length === 0) {
      setPgnError("No se encontró ninguna partida en el texto.");
      return;
    }
    setGamesList(games);
    setGameIndex(0);
    if (loadPgn(games[0])) {
      setPgnError(null);
      setImportOpen(false);
    }
  };

  const loadFen = () => {
    const result = validateFen(fenValue);
    if (!result.ok) {
      setFenError(result.error ?? "FEN inválido.");
      return;
    }
    const fresh = new AnalysisTree(fenValue.trim());
    setTree(fresh);
    setReview(null);
    setReviewEvals(new Map());
    setFenError(null);
    setFenOpen(false);
    bump();
  };

  const exportPgn = () => {
    downloadText("freechess-analisis.pgn", tree.pgn(), "application/x-chess-pgn");
  };

  const currentPath = tree.pathTo(current);
  const branchIndex = currentPath.findIndex((node) => !tree.isOnMainline(node));
  const branchParent = branchIndex > 0 ? currentPath[branchIndex - 1] : null;
  const siblings = branchParent
    ? branchParent.children
    : current.children;
  const onMainline = branchIndex === -1;
  const chartData = review ? chartPoints(review.plies) : [];
  const selectedChartIndex = onMainline ? current.ply : undefined;

  const summary = review;
  const mistakePlies = useMemo(
    () => (review ? review.critical.filter((ply) => ply.bestUci) : []),
    [review],
  );

  if (mistakeMode && review) {
    return (
      <MistakeTrainer
        plies={mistakePlies.length ? mistakePlies : review.plies.filter((ply) => ply.bestUci)}
        onExit={() => setMistakeMode(false)}
      />
    );
  }

  return (
    <div className="page space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">Análisis</p>
          <h1 className="font-display text-2xl font-semibold">
            {loadedGame ? loadedGame.title ?? "Partida guardada" : "Tablero de análisis"}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button size="sm" variant="ghost" icon="arrow-left" onClick={() => router.push("/analizar")}>
            Historial
          </Button>
          <OverflowMenu
            items={[
              { label: "Importar PGN", icon: "upload", onClick: () => setImportOpen(true) },
              { label: "Cargar FEN", icon: "file", onClick: () => { setFenValue(fen); setFenOpen(true); } },
              { label: "Copiar FEN actual", icon: "copy", onClick: () => void navigator.clipboard?.writeText(fen) },
              { label: "Exportar PGN", icon: "download", onClick: exportPgn },
            ]}
          />
          <Button
            size="sm"
            variant={analyzing ? "primary" : "default"}
            icon="analysis"
            onClick={() => setAnalyzing((value) => !value)}
          >
            {analyzing ? "Detener" : "Analizar"}
          </Button>
          <Button
            size="sm"
            variant="primary"
            icon="sparkles"
            onClick={() => void runReview()}
            disabled={reviewing}
          >
            {reviewing ? `Revisando ${progress}/${tree.mainline().length}` : "Revisar partida"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="mx-auto min-w-0 w-full max-w-[680px]">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 pb-2 text-xs">
            <span className="font-semibold text-muted">
              {onMainline ? `Jugada ${Math.ceil(current.ply / 2)}` : "Variante"} ·{" "}
              {turn === "w" ? "mueven blancas" : "mueven negras"}
              {inCheck ? " · jaque" : ""}
            </span>
            <span className="flex items-center gap-2">
              {currentEval !== null ? <Badge tone="accent">{scoreLabel(currentEval)}</Badge> : null}
              {analyzing ? <span className="text-muted">Calculando…</span> : null}
            </span>
          </div>

          <Board
            fen={fen}
            orientation={orientation}
            onMove={(from, to) => handleMove(from, to)}
            lastMove={current.move ? { from: current.move.from, to: current.move.to } : null}
            showCoordinates={settings.showCoordinates}
            animations={settings.animations}
            ariaLabel="Tablero de análisis"
          />

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <Button size="sm" variant="ghost" icon="skip-back" onClick={() => { tree.start(); bump(); }} aria-label="Ir al inicio" />
            <Button size="sm" variant="ghost" icon="chevron-left" onClick={() => { tree.back(); bump(); }} aria-label="Jugada anterior" />
            <Button size="sm" variant="ghost" icon="chevron-right" onClick={() => { tree.forward(); bump(); }} aria-label="Jugada siguiente" />
            <Button size="sm" variant="ghost" icon="skip-forward" onClick={() => { tree.end(); bump(); }} aria-label="Ir al final" />
            <Button size="sm" variant="ghost" icon="flip" onClick={() => setOrientation(orientation === "w" ? "b" : "w")}>
              Girar
            </Button>
            <Button
              size="sm"
              variant="ghost"
              icon="play"
              onClick={() => router.push(`/jugar/motor?fen=${encodeURIComponent(fen)}`)}
            >
              Jugar desde aquí
            </Button>
          </div>

          {reviewing ? (
            <div className="mt-3 rounded-xl border border-line bg-surface-2 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold">Analizando la partida…</span>
                <span className="tabular text-muted">{progress} / {tree.mainline().length}</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-3">
                <div
                  className="h-full rounded-full bg-accent transition-all"
                  style={{ width: `${(progress / Math.max(1, tree.mainline().length)) * 100}%` }}
                />
              </div>
            </div>
          ) : null}

          {reviewError ? (
            <p className="mt-2 rounded-lg bg-danger/10 p-2 text-xs text-danger">{reviewError}</p>
          ) : null}

          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className="font-semibold text-ink">
              {statusLabel(chess) ?? (chess.isGameOver() ? "Posición terminada" : "Posición en curso")}
            </span>
            {engineError ? <span className="text-danger">{engineError}</span> : null}
          </div>
        </div>

        <aside className="space-y-3">
          <Tabs
            items={[
              { id: "moves", label: "Jugadas" },
              { id: "engine", label: "Motor" },
              { id: "chart", label: "Gráfico" },
              { id: "review", label: "Revisión", badge: review ? <span className="ml-1 text-[0.625rem]">{review.plies.length}</span> : undefined },
            ]}
            active={tab}
            onChange={setTab}
          />

          {tab === "moves" ? (
            <div className="card p-3">
              <MoveList
                tree={tree}
                review={review}
                onSelect={(node) => { tree.goTo(node); bump(); }}
              />
              {!onMainline ? (
                <div className="mt-3 border-t border-line pt-3">
                  <p className="text-xs font-bold text-accent">Estás en una variante</p>
                  <p className="mt-1 text-xs text-muted">
                    {currentPath.slice(branchIndex).map((node) => node.san).filter(Boolean).join(" ")}
                  </p>
                  <Button
                    size="sm"
                    className="mt-2"
                    onClick={() => {
                      const line = tree.mainline();
                      tree.goTo(line[Math.min(branchParent?.ply ?? 0, line.length - 1)]);
                      bump();
                    }}
                  >
                    Volver a la línea principal
                  </Button>
                </div>
              ) : null}
              {siblings.length > 1 ? (
                <div className="mt-3 border-t border-line pt-3">
                  <p className="mb-1.5 text-xs font-bold text-muted">Variantes</p>
                  <div className="flex flex-wrap gap-1.5">
                    {siblings.map((node) => (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => { tree.goTo(node); bump(); }}
                        className={`chip ${node.id === current.id ? "chip-accent" : ""}`}
                      >
                        {node.san}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
              {review ? (
                <div className="mt-3 border-t border-line pt-3">
                  <Button
                    className="w-full"
                    variant="primary"
                    icon="target"
                    onClick={() => setMistakeMode(true)}
                    disabled={!mistakePlies.length}
                  >
                    Aprender de tus errores
                  </Button>
                  {!mistakePlies.length ? (
                    <p className="mt-1 text-[0.6875rem] text-muted">No se encontraron errores claros.</p>
                  ) : (
                    <p className="mt-1 text-[0.6875rem] text-muted">{mistakePlies.length} posiciones para revisar.</p>
                  )}
                </div>
              ) : null}
            </div>
          ) : null}

          {tab === "engine" ? (
            <div className="card p-3">
              <EnginePanel
                fen={fen}
                active={analyzing}
                depth={settings.analysisDepth}
                multiPv={settings.multiPv}
                onPlayMove={playUci}
              />
            </div>
          ) : null}

          {tab === "chart" ? (
            <div className="card p-3">
              <p className="mb-2 text-sm font-bold">Evaluación por jugada</p>
              <EvalChart
                points={chartData}
                selectedIndex={selectedChartIndex}
                onSelect={(ply) => { tree.goToMainlinePly(ply); bump(); }}
              />
              {!review ? (
                <p className="mt-2 text-xs text-muted">
                  Ejecuta «Revisar partida» para calcular la evaluación de cada posición.
                </p>
              ) : null}
            </div>
          ) : null}

          {tab === "review" ? (
            <div className="space-y-3">
              {!summary ? (
                <Card className="p-4">
                  <p className="text-sm font-bold">Revisión de la partida</p>
                  <p className="mt-2 text-xs leading-relaxed text-muted">
                    Analiza cada posición a profundidad {settings.reviewDepth}, clasifica las jugadas y calcula
                    precisión y pérdida de centipeones. Los umbrales son configurables.
                  </p>
                  <Button className="mt-3 w-full" variant="primary" icon="sparkles" onClick={() => void runReview()} disabled={reviewing}>
                    Revisar partida
                  </Button>
                </Card>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <Card className="p-3">
                      <p className="text-[0.65rem] font-bold uppercase tracking-wide text-muted">Precisión blancas</p>
                      <p className="tabular mt-1 text-2xl font-bold">{summary.accuracy.white}%</p>
                    </Card>
                    <Card className="p-3">
                      <p className="text-[0.65rem] font-bold uppercase tracking-wide text-muted">Precisión negras</p>
                      <p className="tabular mt-1 text-2xl font-bold">{summary.accuracy.black}%</p>
                    </Card>
                  </div>
                  <Card className="p-4">
                    <p className="text-sm font-bold">CPL medio</p>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
                      <span>Blancas: <b className="tabular">{summary.cpl.white} cp</b></span>
                      <span>Negras: <b className="tabular">{summary.cpl.black} cp</b></span>
                    </div>
                    <p className="mt-2 text-[0.6875rem] leading-relaxed text-muted">
                      CPL = pérdida media de centipeones por jugada. No es una escala universal.
                    </p>
                  </Card>
                  <Card className="p-4">
                    <p className="text-sm font-bold">Precisión por fase</p>
                    <div className="mt-2 overflow-hidden rounded-lg border border-line">
                      <table className="w-full text-xs">
                        <thead className="bg-surface-2 text-muted">
                          <tr>
                            <th className="px-2 py-2 text-left font-semibold">Fase</th>
                            <th className="px-2 py-2 text-right font-semibold">Blancas</th>
                            <th className="px-2 py-2 text-right font-semibold">Negras</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(["opening", "middlegame", "endgame"] as const).map((phase) => (
                            <tr key={phase} className="border-t border-line">
                              <td className="px-2 py-2 capitalize">
                                {phase === "opening" ? "Apertura" : phase === "middlegame" ? "Medio juego" : "Final"}
                              </td>
                              <td className="px-2 py-2 text-right tabular">{summary.phaseAccuracy[phase].white}%</td>
                              <td className="px-2 py-2 text-right tabular">{summary.phaseAccuracy[phase].black}%</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </Card>
                  <Card className="p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold">Momentos críticos</p>
                      <span className="text-xs text-muted">{summary.critical.length}</span>
                    </div>
                    {summary.critical.length === 0 ? (
                      <p className="mt-2 text-xs text-muted">Sin errores graves. Bien jugado.</p>
                    ) : (
                      <ul className="mt-2 space-y-1.5">
                        {summary.critical.slice(0, 6).map((ply) => (
                          <li key={ply.id}>
                            <button
                              type="button"
                              onClick={() => {
                                const line = tree.mainline();
                                const node = line.find((item) => item.id === ply.id);
                                if (node) { tree.goTo(node); bump(); }
                              }}
                              className="flex w-full items-center justify-between rounded-lg border border-line bg-surface-2 px-2.5 py-2 text-xs"
                            >
                              <span className="font-semibold">{Math.ceil(ply.ply / 2)}. {ply.san}</span>
                              <span className="flex items-center gap-2">
                                <ClassificationBadge classification={ply.classification} />
                                <span className="tabular text-muted">−{ply.lossCp ?? 0} cp</span>
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </Card>
                  <Button className="w-full" variant="primary" icon="target" onClick={() => setMistakeMode(true)} disabled={!mistakePlies.length}>
                    Aprender de tus errores
                  </Button>
                </>
              )}
            </div>
          ) : null}
        </aside>
      </div>

      <Modal open={importOpen} onClose={() => setImportOpen(false)} title="Importar PGN" footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setImportOpen(false)}>Cancelar</Button>
          <Button variant="primary" icon="upload" onClick={importPgn}>Cargar partida</Button>
        </div>
      }>
        <div className="space-y-3">
          <textarea
            className="input min-h-40 resize-y font-mono text-xs"
            value={pgnText}
            onChange={(event) => { setPgnText(event.target.value); setPgnError(null); }}
            placeholder="Pega aquí una partida en formato PGN…"
            spellCheck={false}
          />
          <label className="block">
            <span className="label">O carga un archivo .pgn</span>
            <input
              type="file"
              accept=".pgn,text/plain"
              className="block w-full text-xs text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-surface-3 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-ink"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  setPgnText(String(reader.result ?? ""));
                  setPgnError(null);
                };
                reader.readAsText(file);
              }}
            />
          </label>
          {gamesList.length > 1 ? (
            <label className="block">
              <span className="label">Partidas encontradas ({gamesList.length})</span>
              <select className="input" value={gameIndex} onChange={(event) => loadGameIndex(Number(event.target.value))}>
                {gamesList.map((game, index) => (
                  <option key={index} value={index}>Partida {index + 1}</option>
                ))}
              </select>
            </label>
          ) : null}
          {pgnError ? <p className="text-xs text-danger">{pgnError}</p> : null}
          <p className="text-[0.6875rem] leading-relaxed text-muted">
            El importador acepta variantes y comentarios, pero el árbol muestra la línea principal. Puedes
            explorar variantes desde el tablero.
          </p>
        </div>
      </Modal>

      <Modal open={fenOpen} onClose={() => setFenOpen(false)} title="Cargar posición FEN" footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setFenOpen(false)}>Cancelar</Button>
          <Button variant="primary" onClick={loadFen}>Cargar</Button>
        </div>
      }>
        <div className="space-y-2">
          <input
            className="input font-mono text-xs"
            value={fenValue}
            onChange={(event) => { setFenValue(event.target.value); setFenError(null); }}
            placeholder="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
            spellCheck={false}
          />
          {fenError ? <p className="text-xs text-danger">{fenError}</p> : null}
        </div>
      </Modal>

      <Modal open={Boolean(pendingPromotion)} onClose={() => setPendingPromotion(null)} title="Elige la coronación">
        <div className="grid grid-cols-4 gap-2">
          {["q", "r", "b", "n"].map((piece) => (
            <button
              key={piece}
              type="button"
              onClick={() => {
                if (pendingPromotion) handleMove(pendingPromotion.from, pendingPromotion.to, piece);
              }}
              className="rounded-xl border border-line bg-surface-2 p-2"
            >
              <img src={`/pieces/${turn}${piece.toUpperCase()}.svg`} alt="" className="aspect-square w-full" />
            </button>
          ))}
        </div>
      </Modal>
    </div>
  );
}

function MoveList({
  tree,
  review,
  onSelect,
}: {
  tree: AnalysisTree;
  review: ReviewResult | null;
  onSelect: (node: ReturnType<AnalysisTree["mainline"]>[number]) => void;
}) {
  const line = tree.mainline();
  const pairs: { number: number; white?: typeof line[number]; black?: typeof line[number] }[] = [];
  for (let index = 1; index < line.length; index += 2) {
    pairs.push({
      number: Math.ceil(index / 2),
      white: line[index],
      black: line[index + 1],
    });
  }
  const currentId = tree.current.id;
  const classification = new Map(review?.plies.map((ply) => [ply.id, ply.classification]) ?? []);

  if (line.length <= 1) {
    return <p className="py-2 text-xs text-muted">Sin jugadas. Mueve una pieza o importa un PGN.</p>;
  }

  return (
    <div className="max-h-80 space-y-1 overflow-y-auto pr-1">
      {pairs.map((pair) => (
        <div key={pair.number} className="flex items-center gap-1.5 text-sm">
          <span className="w-6 shrink-0 text-xs text-muted tabular">{pair.number}.</span>
          {[pair.white, pair.black].map((node) =>
            node ? (
              <button
                key={node.id}
                type="button"
                onClick={() => onSelect(node)}
                className={`flex min-w-0 items-center gap-1 rounded-md px-1.5 py-0.5 font-semibold ${
                  node.id === currentId ? "bg-accent text-bg" : "hover:bg-surface-2"
                }`}
              >
                {node.san}
                {classification.get(node.id) ? (
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      classification.get(node.id) === "blunder"
                        ? "bg-danger"
                        : classification.get(node.id) === "mistake"
                          ? "bg-warning"
                          : classification.get(node.id) === "inaccuracy"
                            ? "bg-info"
                            : "bg-accent"
                    }`}
                  />
                ) : null}
              </button>
            ) : (
              <span key={`empty-${pair.number}`} className="px-1.5 text-muted">…</span>
            ),
          )}
        </div>
      ))}
    </div>
  );
}
