#!/usr/bin/env python3
"""Selecciona puzles de la base pública de Lichess (CC0) y deja un JSON bruto.

La validación con Stockfish se hace después en scripts/validate-puzzles.mjs.
"""
import csv
import io
import json
import random
import zstandard

RAW = "/tmp/puzzles_part.csv.zst"
OUT = "src/lib/puzzles/puzzles-raw.json"

THEME_ES = {
    "mateIn1": "Mate en 1",
    "mateIn2": "Mate en 2",
    "mateIn3": "Mate en 3",
    "mate": "Jaque mate",
    "fork": "Horquilla",
    "pin": "Clavada",
    "skewer": "Ensartada",
    "xRayAttack": "Ataque de rayos X",
    "discoveredAttack": "Ataque descubierto",
    "deflection": "Desviación",
    "attraction": "Atracción",
    "sacrifice": "Sacrificio",
    "quietMove": "Jugada tranquila",
    "defensiveMove": "Defensa",
    "trappedPiece": "Pieza atrapada",
    "overloadedPiece": "Pieza sobrecargada",
    "advancedPawn": "Peón avanzado",
    "promotion": "Coronación",
    "conversion": "Conversión de ventaja",
    "advantage": "Ventaja",
    "crushing": "Golpe decisivo",
    "endgame": "Final",
    "middlegame": "Medio juego",
    "opening": "Apertura",
    "interference": "Interferencia",
    "intermezzo": "Jugada intermedia",
    "kingsideAttack": "Ataque al flanco de rey",
    "queensideAttack": "Ataque al flanco de dama",
    "backRankMate": "Mate del pasillo",
    "doubleCheck": "Jaque doble",
    "hangingPiece": "Pieza colgada",
    "exposedKing": "Rey expuesto",
    "capturingDefender": "Capturar al defensor",
    "attackingDefender": "Atacar al defensor",
    "long": "Línea larga",
    "short": "Línea corta",
    "oneMove": "Una jugada",
    "veryLong": "Línea muy larga",
    "equality": "Igualdad",
    "master": "Partida de maestros",
    "masterVsMaster": "Maestros",
    "superGM": "Super GM",
}

TARGETS = {
    "mateIn1": 8,
    "mateIn2": 10,
    "mateIn3": 8,
    "fork": 8,
    "pin": 8,
    "skewer": 5,
    "discoveredAttack": 7,
    "deflection": 6,
    "sacrifice": 7,
    "endgame": 10,
    "middlegame": 10,
    "opening": 5,
    "defensiveMove": 5,
    "quietMove": 5,
    "promotion": 4,
    "advancedPawn": 4,
    "trappedPiece": 5,
    "overloadedPiece": 4,
    "interference": 4,
    "kingsideAttack": 5,
    "backRankMate": 4,
    "conversion": 5,
    "advantage": 5,
}

raw = open(RAW, "rb").read()
text = zstandard.ZstdDecompressor().stream_reader(io.BytesIO(raw)).read(20_000_000).decode("utf-8", "ignore")
reader = csv.DictReader(io.StringIO(text))
rows = []
for row in reader:
    if not row.get("PuzzleId") or not row.get("Rating") or not row.get("Moves"):
        continue
    try:
        rating = int(row["Rating"])
        popularity = int(row["Popularity"])
        plays = int(row["NbPlays"])
    except (KeyError, ValueError, TypeError):
        continue
    themes = row["Themes"].split()
    moves = row["Moves"].split()
    if not (600 <= rating <= 2300 and popularity >= 88 and plays >= 100):
        continue
    # La base de Lichess incluye primero la jugada del rival que plantea
    # el puzle; la solución empieza en moves[1].
    if not (2 <= len(moves) <= 6):
        continue
    if not themes:
        continue
    rows.append(
        {
            "id": row["PuzzleId"],
            "fen": row["FEN"],
            "moves": moves,
            "setupMove": moves[0],
            "solution": moves[1:],
            "rating": rating,
            "popularity": popularity,
            "themes": themes,
            "sourceUrl": row["GameUrl"],
            "openingTags": row.get("OpeningTags", "").split(),
        }
    )

print("candidatos:", len(rows))
random.seed(42)
chosen = {}
used = set()

for theme, quota in TARGETS.items():
    pool = [r for r in rows if theme in r["themes"] and r["id"] not in used]
    pool.sort(key=lambda r: (-r["popularity"], -r["rating"]))
    # Alterna entre los más populares y valores medios para variar dificultad.
    picked = []
    if pool:
        picked.append(pool[0])
        if len(pool) > 4 and quota > 1:
            picked.append(pool[len(pool) // 3])
        if len(pool) > 8 and quota > 2:
            picked.append(pool[2 * len(pool) // 3])
    for candidate in pool:
        if len(picked) >= quota:
            break
        if candidate not in picked:
            picked.append(candidate)
    for candidate in picked:
        used.add(candidate["id"])
        chosen[candidate["id"]] = candidate

# Rellenar hasta 120 con variedad restante.
for row in sorted(rows, key=lambda r: (-r["popularity"], -r["rating"])):
    if len(chosen) >= 120:
        break
    if row["id"] in used:
        continue
    chosen[row["id"]] = row
    used.add(row["id"])

out = []
for row in chosen.values():
    themes_es = [THEME_ES.get(t, t) for t in row["themes"] if t in THEME_ES]
    if not themes_es:
        themes_es = ["Táctica"]
    out.append(
        {
            "id": row["id"],
            "fen": row["fen"],
            "moves": row["moves"],
            "setupMove": row["setupMove"],
            "solution": row["solution"],
            "themes": themes_es,
            "themesRaw": row["themes"],
            "rating": row["rating"],
            "popularity": row["popularity"],
            "sourceUrl": row["sourceUrl"],
            "source": "Lichess Puzzle Database",
            "license": "CC0-1.0",
            "openingTags": row["openingTags"],
        }
    )

out.sort(key=lambda p: p["rating"])
with open(OUT, "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, indent=2)
print("seleccionados:", len(out))
print("ratings:", min(p["rating"] for p in out), max(p["rating"] for p in out))
from collections import Counter

c = Counter(t for p in out for t in p["themes"])
print("temas:", c.most_common())
