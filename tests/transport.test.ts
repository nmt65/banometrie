import { describe, expect, it } from "vitest";
import { ONLINE_PRODUCTS, PLACE_NAMES, quoteRide } from "../src/transport";

describe("tarifele fictive de transport", () => {
  it.each([
    ["bolt", 600],
    ["uber", 800],
  ] as const)("calculează cursa Acasă–Școală pentru %s", (provider, price) => {
    expect(quoteRide("home", "school", provider)).toBe(price);
  });

  it("folosește coordonatele sursă ale orașului pentru distanțele lungi", () => {
    expect(quoteRide("home", "cinema", "bolt")).toBe(900);
    expect(quoteRide("home", "cinema", "uber")).toBe(1_250);
  });

  it("nu oferă tarif pentru aceeași destinație sau date necunoscute", () => {
    expect(quoteRide("home", "home", "bolt")).toBeNull();
    expect(quoteRide("home", "airport" as any, "bolt")).toBeNull();
    expect(quoteRide("home", "__proto__" as any, "bolt")).toBeNull();
    expect(quoteRide("home", "school", "taxi" as any)).toBeNull();
  });

  it("expune denumirile românești ale celor șase locuri", () => {
    expect(PLACE_NAMES).toEqual({
      home: "Acasă",
      school: "Școală",
      market: "Magazin",
      clothes: "Haine",
      bank: "Bancă",
      cinema: "Cinema",
    });
  });

  it("expune cele patru produse fictive cu prețuri și frecvențe stabile", () => {
    expect(
      ONLINE_PRODUCTS.map(({ id, price, frequency }) => ({
        id,
        price,
        frequency,
      })),
    ).toEqual([
      { id: "ebook", price: 1_200, frequency: "once" },
      { id: "phone-case", price: 2_000, frequency: "once" },
      { id: "mobile-data", price: 800, frequency: "week" },
      { id: "music-pass", price: 700, frequency: "week" },
    ]);
  });
});
