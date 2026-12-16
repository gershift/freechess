"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Board } from "@/components/board/Board";
import { ConnectForm } from "@/components/profile/ConnectForm";
import { useSettings } from "@/lib/hooks/useSettings";
import type { ExternalProfileSnapshot } from "@/lib/external/profile";

/**
 * Pantalla de bienvenida de la primera visita: tablero protagonista y
 * enlace opcional de una cuenta pública de Lichess o Chess.com.
 */
export function WelcomeOverlay() {
  const { update } = useSettings();
  const [step, setStep] = useState<"intro" | "connect">("intro");
  const [linked, setLinked] = useState<ExternalProfileSnapshot | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (step !== "connect") return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") void update({ onboarded: true });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, update]);

  useEffect(() => {
    const first = dialogRef.current?.querySelector<HTMLElement>("button, input");
    first?.focus();
  }, [step]);

  const finish = async (snapshot: ExternalProfileSnapshot | null) => {
    setLinked(snapshot);
    await update({ onboarded: true });
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[rgba(2,8,24,0.72)] p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Bienvenida a FreeChess"
    >
      <div
        ref={dialogRef}
        className="hero w-full max-w-md animate-scale-in"
        style={{ padding: "1.5rem" }}
      >
        <div className="flex items-center justify-center gap-3">
          <img
            src="/brand/logo-192.png"
            alt=""
            width={56}
            height={56}
            className="h-14 w-14 rounded-xl shadow-md"
          />
          <div>
            <h1 className="font-display text-2xl font-semibold leading-tight">Bienvenido a FreeChess</h1>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">Ajedrez libre</p>
          </div>
        </div>

        <div className="mx-auto mt-5 w-[220px]">
          <div className="board-frame !p-1.5">
            <Board
              fen="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
              interactive={false}
              showCoordinates={false}
              ariaLabel="Tablero de ajedrez"
              className="w-full"
            />
          </div>
        </div>

        {step === "intro" ? (
          <div className="mt-6 grid gap-2">
            <Button variant="primary" icon="user" onClick={() => setStep("connect")}>
              Conectar Lichess o Chess.com
            </Button>
            <Button variant="ghost" icon="play" onClick={() => void finish(null)}>
              Jugar sin cuenta
            </Button>
          </div>
        ) : linked ? (
          <div className="mt-6 rounded-lg border border-accent/40 bg-accent-soft p-4 animate-pop">
            <p className="text-sm font-bold text-accent">
              Perfil conectado: {linked.displayName}
            </p>
            <Button variant="primary" className="mt-3 w-full" icon="play" onClick={() => void finish(linked)}>
              Entrar a FreeChess
            </Button>
          </div>
        ) : (
          <div className="mt-5 border-t border-line pt-5">
            <ConnectForm onLinked={(snapshot) => setLinked(snapshot)} autoFocus />
            <button
              type="button"
              className="mt-3 w-full text-center text-xs font-semibold text-muted transition-colors hover:text-ink"
              onClick={() => void finish(null)}
            >
              Ahora no, jugar sin cuenta
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
