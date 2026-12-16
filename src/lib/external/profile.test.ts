import { describe, expect, it } from "vitest";
import { normalizeUsername, ratingsFromChesscom, ratingsFromLichess, validUsername } from "./profile";

describe("ratingsFromLichess", () => {
  it("extrae los ratings en el orden habitual", () => {
    const ratings = ratingsFromLichess({
      bullet: { rating: 2100, games: 40 },
      blitz: { rating: 1987, games: 1200 },
      rapid: { rating: 1750, games: 300 },
      puzzle: { rating: 2001, games: 90 },
    });
    expect(ratings.map((rating) => rating.key)).toEqual(["bullet", "blitz", "rapid", "puzzle"]);
    expect(ratings[1]).toEqual({ key: "blitz", label: "Blitz", rating: 1987, games: 1200 });
  });

  it("ignora categorías sin rating o con rating provisional en 0", () => {
    const ratings = ratingsFromLichess({
      bullet: { rating: 0, games: 0 },
      classical: { games: 0 },
    });
    expect(ratings).toEqual([]);
  });

  it("tolera perfs indefinidos", () => {
    expect(ratingsFromLichess(undefined)).toEqual([]);
  });
});

describe("ratingsFromChesscom", () => {
  it("mapea las categorías de chess.com", () => {
    const ratings = ratingsFromChesscom({
      chess_bullet: { last: { rating: 2400 } },
      chess_blitz: { last: { rating: 2050 } },
      chess_rapid: { last: { rating: 1600 } },
      tactics: { last: { rating: 2100 } },
    });
    expect(ratings.map((rating) => rating.label)).toEqual(["Bullet", "Blitz", "Rapid", "Táctica"]);
    expect(ratings[0].rating).toBe(2400);
  });

  it("descarta buckets vacíos", () => {
    expect(ratingsFromChesscom({ chess_daily: {} })).toEqual([]);
    expect(ratingsFromChesscom(undefined)).toEqual([]);
  });
});

describe("usuario externo", () => {
  it("normaliza @ y espacios", () => {
    expect(normalizeUsername("  @DrNykterstein ")).toBe("DrNykterstein");
  });

  it("valida el rango de caracteres", () => {
    expect(validUsername("ab")).toBe(false);
    expect(validUsername("User_99")).toBe(true);
    expect(validUsername("user#123")).toBe(false);
    expect(validUsername("nombre demasiado largo para una cuenta de ajedrez")).toBe(false);
  });
});
