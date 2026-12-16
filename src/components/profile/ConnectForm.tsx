"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { fetchExternalProfile, PROVIDER_LABEL, type ExternalProfileSnapshot } from "@/lib/external/profile";
import { addAccount } from "@/lib/hooks/useExternalProfile";
import { useSettings } from "@/lib/hooks/useSettings";
import type { ExternalAccount, ExternalProvider } from "@/lib/types";
import { cn } from "@/lib/utils";

const PROVIDERS: { id: ExternalProvider; icon: "globe" | "target"; hint: string }[] = [
  { id: "lichess", icon: "globe", hint: "lichess.org/@/tuUsuario" },
  { id: "chesscom", icon: "target", hint: "miembro de chess.com" },
];

interface ConnectFormProps {
  onLinked?: (snapshot: ExternalProfileSnapshot) => void;
  variant?: "full" | "compact";
  autoFocus?: boolean;
}

export function ConnectForm({ onLinked, variant = "full", autoFocus = false }: ConnectFormProps) {
  const { settings, update } = useSettings();
  const [provider, setProvider] = useState<ExternalProvider>("lichess");
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const connect = async () => {
    const name = username.trim();
    if (!name) {
      setError("Escribe tu nombre de usuario.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const snapshot = await fetchExternalProfile(provider, name);
      const account: ExternalAccount = { provider, username: snapshot.username, linkedAt: Date.now() };
      const nextAccounts = await addAccount(settings.accounts, account);
      await update({ external: account, accounts: nextAccounts });
      onLinked?.(snapshot);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo conectar la cuenta.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={variant === "compact" ? "space-y-2.5" : "space-y-3"}>
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Plataforma">
        {PROVIDERS.map((option) => (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={provider === option.id}
            onClick={() => setProvider(option.id)}
            className={cn(
              "flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-semibold transition-all",
              provider === option.id
                ? "border-accent bg-accent-soft text-accent"
                : "border-line bg-surface-2 text-muted hover:border-line-strong hover:text-ink",
            )}
          >
            <Icon name={option.icon} size={17} />
            {PROVIDER_LABEL[option.id]}
          </button>
        ))}
      </div>
      <div>
        <label htmlFor={`connect-username-${variant}`} className="label">
          Usuario de {PROVIDER_LABEL[provider]}
        </label>
        <input
          id={`connect-username-${variant}`}
          className="input"
          type="text"
          autoComplete="off"
          spellCheck={false}
          autoCapitalize="off"
          placeholder={PROVIDERS.find((option) => option.id === provider)?.hint}
          value={username}
          autoFocus={autoFocus}
          onChange={(event) => setUsername(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") void connect();
          }}
        />
      </div>
      {error ? (
        <p className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-xs font-semibold text-danger" role="alert">
          {error}
        </p>
      ) : null}
      <Button variant="primary" icon="external" onClick={() => void connect()} disabled={busy} className="w-full">
        {busy ? "Buscando perfil…" : "Conectar mi perfil"}
      </Button>
      <p className="text-[0.6875rem] leading-relaxed text-muted">
        Datos públicos de solo lectura: foto, nombre, ratings y últimas partidas. Sin contraseñas.
      </p>
    </div>
  );
}
