import { describe, expect, it } from "vitest";
import { categoryFromTimeControl, externalGamesFromPgns, openingFromHeaders, openingFromMoves, timeControlFromHeader } from "./import-games";

const LICHESS_PGN = [
  "[Event \"Rated Blitz game\"]",
  "[Site \"https://lichess.org/qxY5fJ2c\"]",
  "[Date \"2025.12.10\"]",
  "[White \"miUsuario\"]",
  "[Black \"RivalFuerte\"]",
  "[Result \"0-1\"]",
  "[WhiteElo \"1720\"]",
  "[BlackElo \"1745\"]",
  "[TimeControl \"180+2\"]",
  "",
  "1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 0-1",
].join("\n");

const CHESSCOM_PGN = [
  "[Event \"Live Chess\"]",
  "[Site \"https://www.chess.com/game/live/12345678901\"]",
  "[Date \"2025.12.08\"]",
  "[White \"OpponentGuy\"]",
  "[Black \"miusuario\"]",
  "[Result \"1-0\"]",
  "[TimeControl \"600\"]",
  "",
  "1. d4 d5 2. c4 e6 1-0",
].join("\n");

describe("timeControlFromHeader", () => {
  it("convierte segundos de Lichess/Chess.com a etiqueta legible", () => {
    expect(timeControlFromHeader("600+0")).toBe("10 min");
    expect(timeControlFromHeader("180+2")).toBe("3 min + 2 s");
    expect(timeControlFromHeader("30+1")).toBe("30 s + 1 s");
    expect(timeControlFromHeader("86400")).toBe("1 d");
    expect(timeControlFromHeader("-")).toBeUndefined();
    expect(timeControlFromHeader(undefined)).toBeUndefined();
  });
});

describe("externalGamesFromPgns", () => {
  it("convierte un PGN de Lichess en partida guardada con id estable", () => {
    const records = externalGamesFromPgns("lichess", "miUsuario", [LICHESS_PGN]);
    expect(records).toHaveLength(1);
    const game = records[0];
    expect(game.id).toBe("ext:lichess:qxy5fj2c");
    expect(game.source).toBe("lichess");
    expect(game.playerColor).toBe("w");
    expect(game.opponent).toBe("RivalFuerte");
    expect(game.opponentElo).toBe("1745");
    expect(game.result).toBe("0-1");
    expect(game.movesCount).toBe(6);
    expect(game.timeControl).toBe("3 min + 2 s");
    expect(game.createdAt).toBe(Date.UTC(2025, 11, 10, 12));
    expect(game.title).toBe("vs RivalFuerte");
    expect(game.sourceUrl).toBe("https://lichess.org/qxY5fJ2c");
  });

  it("detecta el color del jugador sin importar mayúsculas (Chess.com)", () => {
    const records = externalGamesFromPgns("chesscom", "MiUsuario", [CHESSCOM_PGN]);
    const game = records[0];
    expect(game.playerColor).toBe("b");
    expect(game.opponent).toBe("OpponentGuy");
    expect(game.result).toBe("1-0");
    expect(game.timeControl).toBe("10 min");
  });

  it("no duplica ids: el mismo PGN produce el mismo id", () => {
    const first = externalGamesFromPgns("lichess", "miUsuario", [LICHESS_PGN]);
    const second = externalGamesFromPgns("lichess", "miUsuario", [LICHESS_PGN]);
    expect(first[0].id).toBe(second[0].id);
  });

  it("descarta PGN ilegibles o vacíos", () => {
    expect(externalGamesFromPgns("lichess", "u", ["[Event \"x\"]"])).toHaveLength(0);
    expect(externalGamesFromPgns("lichess", "u", [])).toHaveLength(0);
  });

  it("normaliza resultados desconocidos a partida sin definir", () => {
    const weird = LICHESS_PGN.replace('[Result "0-1"]', '[Result "otro"]');
    const records = externalGamesFromPgns("lichess", "miUsuario", [weird]);
    expect(records[0].result).toBe("*");
  });
});

describe("categoryFromTimeControl", () => {
  it("clasifica los ritmos como en chess.com/Lichess", () => {
    expect(categoryFromTimeControl("60+0")).toBe("bullet");
    expect(categoryFromTimeControl("30+1")).toBe("bullet");
    expect(categoryFromTimeControl("180+2")).toBe("blitz");
    expect(categoryFromTimeControl("300+0")).toBe("blitz");
    expect(categoryFromTimeControl("600+0")).toBe("rapid");
    expect(categoryFromTimeControl("1800+0")).toBe("classical");
    expect(categoryFromTimeControl("86400")).toBe("daily");
    expect(categoryFromTimeControl("-")).toBeUndefined();
    expect(categoryFromTimeControl(undefined)).toBeUndefined();
  });
});

describe("openingFromHeaders", () => {
  it("prefiere la apertura nominal y cae a ECO", () => {
    expect(openingFromHeaders({ Opening: "Sicilian Defense", ECO: "B20" })).toBe("Sicilian Defense");
    expect(openingFromHeaders({ ECO: "B50" })).toBe("ECO B50");
    expect(openingFromHeaders({})).toBeUndefined();
  });
});

describe("openingFromMoves", () => {
  it("reconoce la siciliana por la secuencia de jugadas", () => {
    const sicilian = ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6"];
    const found = openingFromMoves(sicilian);
    expect(found).toBeTruthy();
    expect(found?.toLowerCase()).toContain("sicilian");
  });

  it("devuelve undefined con pocas jugadas o sin coincidencia", () => {
    expect(openingFromMoves(["e4", "e5"])).toBeUndefined();
    expect(openingFromMoves(["a3", "a6", "b3", "b6", "c3", "c6"])).toBeUndefined();
  });
});
