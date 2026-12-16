"use client";

import { useEffect } from "react";
import { setInstallEvent } from "@/lib/pwa";

export function PwaRegister() {
  useEffect(() => {
    const onInstallable = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onInstallable);

    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      const register = () => {
        navigator.serviceWorker.register("/sw.js").catch(() => {
          /* El service worker es opcional; la app sigue funcionando. */
        });
      };
      if (document.readyState === "complete") register();
      else window.addEventListener("load", register, { once: true });
    }

    return () => window.removeEventListener("beforeinstallprompt", onInstallable);
  }, []);

  return null;
}
