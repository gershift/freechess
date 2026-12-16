import type { EngineLine } from "@/lib/types";
import { parseInfoLine } from "./uci";

export interface SearchOptions {
  depth?: number;
  movetime?: number;
  multiPv?: number;
  skillLevel?: number;
  limitStrength?: boolean;
}

type InfoListener = (line: EngineLine) => void;

/**
 * Adaptador UCI sobre Web Worker para Stockfish 19 (build lite, un hilo).
 * El motor se carga bajo demanda y nunca bloquea el hilo principal.
 */
export class StockfishClient {
  private worker: Worker | null = null;
  private readyPromise: Promise<void> | null = null;
  private infoListeners = new Set<InfoListener>();
  private bestMoveResolver: ((move: string) => void) | null = null;
  private queue: Promise<unknown> = Promise.resolve();
  private searching = false;
  private destroyed = false;
  private initialized = false;

  static isSupported(): boolean {
    return typeof window !== "undefined" && typeof Worker !== "undefined";
  }

  onInfo(listener: InfoListener): () => void {
    this.infoListeners.add(listener);
    return () => this.infoListeners.delete(listener);
  }

  async init(): Promise<void> {
    if (this.destroyed) throw new Error("El motor fue cerrado.");
    if (this.readyPromise) return this.readyPromise;
    this.readyPromise = new Promise<void>((resolve, reject) => {
      if (!StockfishClient.isSupported()) {
        reject(new Error("Este navegador no admite Web Workers."));
        return;
      }
      const worker = new Worker("/engine/stockfish.js");
      this.worker = worker;
      const timeout = window.setTimeout(() => {
        reject(new Error("Stockfish tardó demasiado en iniciar."));
      }, 20000);

      worker.onmessage = (event: MessageEvent) => {
        const line = typeof event.data === "string" ? event.data.trim() : "";
        if (!line) return;
        if (line === "uciok") {
          this.send("setoption name Hash value 16");
          this.send("setoption name Threads value 1");
          this.send("isready");
          return;
        }
        if (line === "readyok") {
          if (!this.initialized) {
            this.initialized = true;
            window.clearTimeout(timeout);
            resolve();
          }
          return;
        }
        if (line.startsWith("bestmove")) {
          const parts = line.split(/\s+/);
          const move = parts[1] ?? "(none)";
          this.searching = false;
          const resolver = this.bestMoveResolver;
          this.bestMoveResolver = null;
          resolver?.(move);
          return;
        }
        if (line.startsWith("info")) {
          const info = parseInfoLine(line);
          if (info) this.infoListeners.forEach((listener) => listener(info));
        }
      };

      worker.onerror = (event) => {
        window.clearTimeout(timeout);
        reject(new Error(event.message || "No se pudo cargar Stockfish."));
      };

      this.sendRaw("uci");
    });
    return this.readyPromise;
  }

  private send(command: string) {
    this.worker?.postMessage(command);
  }

  private sendRaw(command: string) {
    this.worker?.postMessage(command);
  }

  /**
   * Lanza una búsqueda. Las llamadas se encolan; `cancel()` detiene la
   * búsqueda activa y permite que la siguiente empiece.
   */
  analyze(
    fen: string,
    options: SearchOptions = {},
    onInfo?: InfoListener,
  ): Promise<string> {
    const run = this.queue.then(async () => {
      await this.init();
      if (this.destroyed) return "(none)";
      const multiPv = Math.max(1, Math.min(5, options.multiPv ?? 1));
      this.send("setoption name MultiPV value " + multiPv);
      if (options.limitStrength) {
        this.send("setoption name UCI_LimitStrength value true");
        this.send("setoption name Skill Level value " + (options.skillLevel ?? 20));
      } else {
        this.send("setoption name UCI_LimitStrength value false");
      }
      this.send("position fen " + fen);
      if (options.movetime) this.send("go movetime " + options.movetime);
      else this.send("go depth " + (options.depth ?? 12));
      this.searching = true;

      const unsubscribe = onInfo ? this.onInfo(onInfo) : undefined;
      try {
        return await new Promise<string>((resolve) => {
          this.bestMoveResolver = resolve;
        });
      } finally {
        unsubscribe?.();
      }
    });

    this.queue = run.catch(() => undefined);
    return run;
  }

  cancel() {
    if (this.searching && this.worker) {
      this.send("stop");
    }
  }

  destroy() {
    this.destroyed = true;
    this.cancel();
    this.worker?.postMessage("quit");
    this.worker?.terminate();
    this.worker = null;
    this.bestMoveResolver?.("(none)");
    this.bestMoveResolver = null;
    this.infoListeners.clear();
  }
}

/** Cliente compartido por la aplicación (se crea al primer uso). */
let sharedClient: StockfishClient | null = null;

export function getSharedEngine(): StockfishClient {
  if (!sharedClient) sharedClient = new StockfishClient();
  return sharedClient;
}
