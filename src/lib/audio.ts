"use client";

/**
 * Sonidos del juego: archivos de la colección estándar de Lichess (dominio
 * público) con un respaldo sintetizado por Web Audio si el navegador no
 * puede decodificar los OGG o si la descarga falla.
 */

let context: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!context) context = new Ctor();
  if (context.state === "suspended") void context.resume();
  return context;
}

/* ── Respaldo sintetizado ─────────────────────────────────────────── */

function noiseBurst(duration: number, gainValue: number, filterHz: number) {
  const ctx = getContext();
  if (!ctx) return;
  const length = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = filterHz;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainValue, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
}

function tone(frequency: number, duration: number, gainValue: number, type: OscillatorType = "sine") {
  const ctx = getContext();
  if (!ctx) return;
  const oscillator = ctx.createOscillator();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainValue, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start();
  oscillator.stop(ctx.currentTime + duration);
}

function synth(kind: SoundKind, v: number) {
  switch (kind) {
    case "move":
      noiseBurst(0.05, 0.18 * v, 1400);
      tone(220, 0.06, 0.03 * v, "triangle");
      break;
    case "capture":
      noiseBurst(0.09, 0.3 * v, 900);
      tone(150, 0.09, 0.06 * v, "triangle");
      break;
    case "check":
      tone(660, 0.09, 0.06 * v, "sine");
      tone(880, 0.12, 0.05 * v, "sine");
      break;
    case "end":
      tone(523, 0.16, 0.06 * v);
      tone(659, 0.16, 0.06 * v);
      tone(784, 0.22, 0.07 * v);
      break;
    case "error":
      tone(160, 0.12, 0.05 * v, "square");
      break;
  }
}

/* ── Reproducción de archivos decodificados ───────────────────────── */

export type SoundKind =
  | "move"
  | "capture"
  | "check"
  | "castle"
  | "success"
  | "error"
  | "win"
  | "lose"
  | "end"
  | "notify";

const FILES: Partial<Record<SoundKind, string>> = {
  move: "/sounds/Move.ogg",
  capture: "/sounds/Capture.ogg",
  // El set estándar no define jaque ni enroque: usan el mismo golpe de madera.
  check: "/sounds/Move.ogg",
  castle: "/sounds/Move.ogg",
  success: "/sounds/Confirmation.ogg",
  error: "/sounds/Error.ogg",
  win: "/sounds/GenericNotify.ogg",
  lose: "/sounds/GenericNotify.ogg",
  notify: "/sounds/GenericNotify.ogg",
};

const buffers = new Map<string, AudioBuffer>();
const pending = new Map<string, Promise<AudioBuffer | null>>();

function decode(url: string): Promise<AudioBuffer | null> {
  if (buffers.has(url)) return Promise.resolve(buffers.get(url) ?? null);
  if (pending.has(url)) return pending.get(url) ?? Promise.resolve(null);
  const task = (async () => {
    const ctx = getContext();
    if (!ctx) return null;
    try {
      const response = await fetch(url);
      if (!response.ok) return null;
      const raw = await response.arrayBuffer();
      const buffer = await ctx.decodeAudioData(raw);
      buffers.set(url, buffer);
      return buffer;
    } catch {
      return null;
    } finally {
      pending.delete(url);
    }
  })();
  pending.set(url, task);
  return task;
}

function playBuffer(buffer: AudioBuffer, volume: number) {
  const ctx = getContext();
  if (!ctx) return;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const gain = ctx.createGain();
  gain.gain.value = Math.min(1, Math.max(0, volume));
  source.connect(gain).connect(ctx.destination);
  source.start();
}

/**
 * Reproduce un efecto: primero intenta el archivo (sonidos de Lichess) y si
 * no está disponible cae en la síntesis local. El audio es opcional: nunca
 * debe romper la interfaz.
 */
export function playSound(kind: SoundKind, volume = 0.5) {
  if (typeof window === "undefined" || volume <= 0) return;
  const v = Math.min(1, Math.max(0, volume));
  const url = FILES[kind];
  try {
    if (!url) {
      synth(kind, v);
      return;
    }
    void decode(url).then((buffer) => {
      if (buffer) playBuffer(buffer, v);
      else synth(kind, v);
    });
  } catch {
    /* El audio es opcional; nunca debe romper la interfaz. */
  }
}
