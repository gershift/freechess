/* Service worker de FreeChess.
 * - Precachea el shell y los recursos estáticos del motor y las piezas.
 * - Caché primero para assets versionados; red primero para navegación.
 * Solo se registra en producción para evitar interferencias en desarrollo.
 */
const VERSION = "freechess-v4";
const PRECACHE = [
  "/",
  "/jugar",
  "/jugar/motor",
  "/jugar/local",
  "/entrenar",
  "/entrenar/puzles",
  "/entrenar/puzles/dia",
  "/analizar",
  "/aperturas",
  "/aprender",
  "/progreso",
  "/perfil",
  "/herramientas",
  "/mas",
  "/ajustes",
  "/offline",
  "/manifest.webmanifest",
  "/engine/stockfish.js",
  "/engine/stockfish.wasm",
  "/pieces/wK.svg",
  "/pieces/wQ.svg",
  "/pieces/wR.svg",
  "/pieces/wB.svg",
  "/pieces/wN.svg",
  "/pieces/wP.svg",
  "/pieces/bK.svg",
  "/pieces/bQ.svg",
  "/pieces/bR.svg",
  "/pieces/bB.svg",
  "/pieces/bN.svg",
  "/pieces/bP.svg",
  "/textures/wood.png",
  "/textures/marble.png",
  "/textures/felt.png",
  "/textures/grain.png",
  "/pieces-sets/ivory/wP.png",
  "/pieces-sets/ivory/wN.png",
  "/pieces-sets/ivory/wB.png",
  "/pieces-sets/ivory/wR.png",
  "/pieces-sets/ivory/wQ.png",
  "/pieces-sets/ivory/wK.png",
  "/pieces-sets/ivory/bP.png",
  "/pieces-sets/ivory/bN.png",
  "/pieces-sets/ivory/bB.png",
  "/pieces-sets/ivory/bR.png",
  "/pieces-sets/ivory/bQ.png",
  "/pieces-sets/ivory/bK.png",
  "/pieces-sets/carbon/wP.png",
  "/pieces-sets/carbon/wN.png",
  "/pieces-sets/carbon/wB.png",
  "/pieces-sets/carbon/wR.png",
  "/pieces-sets/carbon/wQ.png",
  "/pieces-sets/carbon/wK.png",
  "/pieces-sets/carbon/bP.png",
  "/pieces-sets/carbon/bN.png",
  "/pieces-sets/carbon/bB.png",
  "/pieces-sets/carbon/bR.png",
  "/pieces-sets/carbon/bQ.png",
  "/pieces-sets/carbon/bK.png",
  "/pieces-sets/neon/wP.png",
  "/pieces-sets/neon/wN.png",
  "/pieces-sets/neon/wB.png",
  "/pieces-sets/neon/wR.png",
  "/pieces-sets/neon/wQ.png",
  "/pieces-sets/neon/wK.png",
  "/pieces-sets/neon/bP.png",
  "/pieces-sets/neon/bN.png",
  "/pieces-sets/neon/bB.png",
  "/pieces-sets/neon/bR.png",
  "/pieces-sets/neon/bQ.png",
  "/pieces-sets/neon/bK.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/brand/logo-192.png",
  "/brand/favicon-32.png",
  "/sounds/Move.ogg",
  "/sounds/Capture.ogg",
  "/sounds/Confirmation.ogg",
  "/sounds/Error.ogg",
  "/sounds/GenericNotify.ogg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(VERSION).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          return cached ?? caches.match("/offline");
        }),
    );
    return;
  }

  if (
    url.pathname.startsWith("/engine/") ||
    url.pathname.startsWith("/pieces/") ||
    url.pathname.startsWith("/pieces-sets/") ||
    url.pathname.startsWith("/textures/") ||
    url.pathname.startsWith("/sounds/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.startsWith("/brand/") ||
    url.pathname === "/manifest.webmanifest"
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      }),
    );
  }
});
