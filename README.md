# FreeChess — Ajedrez libre

Aprende, entrena y analiza ajedrez gratis. **Local-first**: sin registro, sin servidores propios, sin anuncios. Instálalo como PWA y funciona sin conexión.

> **Estándar del proyecto:** todo el trabajo (features, fixes, refactors, tests) se rige por [`SKILL.md`](./SKILL.md), la guía maestra de producto, diseño y desarrollo. Léela antes de tocar el código.

## Qué incluye

| Módulo | Descripción |
| --- | --- |
| **Jugar** | Partidas contra Stockfish (10 niveles honestos por profundidad/habilidad) o local a dos bandos, con reloj y promoción. |
| **Puzles** | Base de puzles de Lichess (CC0) validada con el motor: entrenamiento, racha, contrarreloj, Woodpecker y repaso de errores (SRS). |
| **Ejercicio diario** | Puzle del día: con conexión se usa el diario oficial de Lichess; sin conexión, uno determinista de la base local. Racha de días resueltos en la portada. |
| **Cuentas externas** | Enlaza cuentas públicas de **Lichess o Chess.com** (solo lectura, sin contraseñas): foto, nombre, ratings y últimas partidas se importan al perfil y al historial. Selector multi-cuenta. |
| **Analizar** | Historial de partidas por cuenta con revisión estilo chess.com: precisión, clasificación de jugadas, variantes, motor multipv y gráfico de evaluación. También PGN/FEN y tablero libre. |
| **Aperturas** | Líneas ECO con repertorio y repaso espaciado (SRS, variante SM-2). |
| **Aprender** | Lecciones y ejercicios guiados. |
| **Herramientas** | Editor de posiciones, importar/exportar PGN, respaldo completo de datos. |

## Identidad y sistema visual

- Tokens CSS por tema: **oscuro** (por defecto), **claro** y **alto contraste**.
- Base oscura neutra no profunda (`#141519`) con **azul de marca** (`#4f8dfd`) como acento y colores por sección (jugar, puzles, análisis, aperturas, aprender, perfil) para que la app no sea monocroma.
- 9 temas de tablero (algunos con texturas PNG procedurales sin copyright) y 3 sets de piezas (PNG).
- Iconografía propia, números tabulares, `prefers-reduced-motion` respetado.
- Piezas cburnett (CC BY-SA 3.0). Logo propio en `public/brand/`.

## Arquitectura

- **Next.js 16 (App Router) + React 19 + TypeScript + Tailwind 4** con tokens CSS por tema.
- **Stockfish 19 (WASM)** en Web Worker, con niveles por profundidad/habilidad.
- **chess.js** como motor de reglas (legalidad, enroque, al paso, coronación, jaque/mate/ahogado).
- **IndexedDB** (`idb`): partidas, intentos de puzles, SRS, posiciones, actividad y errores.
- **PWA**: manifest + service worker (caché del shell, motor, piezas y marca).
- Exportable como sitio estático (`BUILD_EXPORT=1 npm run build` → `out/`).
- Sonidos sintetizados con WebAudio; gráficos procedurales sin dependencias.

```
src/
  app/            rutas (jugar, entrenar, analizar, aperturas, aprender, …)
  components/     board, analysis, puzzles, play, profile, onboarding, dashboard, …
  lib/            chess (reglas, review, tree), engine, puzzles, openings, srs, storage, external
public/           brand/, icons/, engine/, pieces/, pieces-sets/, textures/, sounds/
SKILL.md          estándar de producto y desarrollo (leer primero)
```

## Desarrollo

```bash
npm install
npm run dev          # desarrollo
npm run test         # vitest (71 tests)
npm run typecheck    # tsc --noEmit
npm run lint         # eslint
npm run build        # producción
```

## Binarios y assets

`public/` incluye los binarios del proyecto: sets de piezas, texturas, sonidos, iconos de marca/PWA y el motor **Stockfish (WASM)**. Si algún asset faltara o se corrompiera, se puede recuperar con:

```bash
npm run assets   # re-descarga los 55 binarios desde la instancia desplegada, verificando MD5 y tamaño
```

Si faltaran `package-lock.json` o `bun.lock`, se regeneran con `npm install` / `bun install`.

## Privacidad y licencias

- Todos los datos del usuario viven en el dispositivo (IndexedDB); exportables y borrables desde Ajustes.
- El enlace con Lichess/Chess.com es de **solo lectura pública**: no se piden contraseñas ni se envía nada.
- Puzles: base pública de Lichess (CC0). Piezas: cburnett (CC BY-SA 3.0). Motor: Stockfish (GPLv3, sin modificación).
- El proyecto se distribuye bajo **GPL-3.0** por incluir Stockfish (GPLv3). Ver [`LICENSE`](./LICENSE).
