"use client";

import { useSyncExternalStore } from "react";

let deferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

export function setInstallEvent(event: BeforeInstallPromptEvent | null) {
  deferredPrompt = event;
  listeners.forEach((listener) => listener());
}

export function getInstallEvent(): BeforeInstallPromptEvent | null {
  return deferredPrompt;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useInstallable(): boolean {
  return useSyncExternalStore(subscribe, () => Boolean(deferredPrompt), () => false);
}

export async function promptInstall(): Promise<"accepted" | "dismissed" | "unavailable"> {
  if (!deferredPrompt) return "unavailable";
  await deferredPrompt.prompt();
  const choice = await deferredPrompt.userChoice;
  setInstallEvent(null);
  return choice.outcome;
}
