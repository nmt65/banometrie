export type PlaceId =
  | "home"
  | "school"
  | "market"
  | "clothes"
  | "bank"
  | "cinema";

export type RideProvider = "bolt" | "uber";

export const ONLINE_PRODUCTS = [
  {
    id: "ebook",
    name: "Carte digitală",
    price: 1_200,
    description: "O carte digitală fictivă pentru lectura de pe telefon.",
    frequency: "once",
  },
  {
    id: "phone-case",
    name: "Husă pentru telefon",
    price: 2_000,
    description: "O husă fictivă pentru protejarea telefonului personal.",
    frequency: "once",
  },
  {
    id: "mobile-data",
    name: "Date mobile",
    price: 800,
    description:
      "Un pachet fictiv de date mobile, disponibil o dată pe săptămână.",
    frequency: "week",
  },
  {
    id: "music-pass",
    name: "Abonament muzical",
    price: 700,
    description: "Acces muzical fictiv, disponibil o dată pe săptămână.",
    frequency: "week",
  },
] as const;

export type OnlineProductId = (typeof ONLINE_PRODUCTS)[number]["id"];

export const PLACE_NAMES: Readonly<Record<PlaceId, string>> = {
  home: "Acasă",
  school: "Școală",
  market: "Magazin",
  clothes: "Haine",
  bank: "Bancă",
  cinema: "Cinema",
};

export const PLACE_SOURCE_COORDINATES: Readonly<
  Record<PlaceId, { x: number; y: number }>
> = {
  school: { x: 836, y: 218 },
  home: { x: 285, y: 316 },
  market: { x: 313, y: 672 },
  clothes: { x: 1398, y: 282 },
  bank: { x: 1392, y: 506 },
  cinema: { x: 1404, y: 767 },
};

export const isPlaceId = (value: unknown): value is PlaceId =>
  typeof value === "string" &&
  Object.prototype.hasOwnProperty.call(PLACE_SOURCE_COORDINATES, value);

export const isRideProvider = (value: unknown): value is RideProvider =>
  value === "bolt" || value === "uber";

export function quoteRide(
  from: PlaceId,
  to: PlaceId,
  provider: RideProvider,
): number | null {
  if (!isPlaceId(from) || !isPlaceId(to) || !isRideProvider(provider))
    return null;
  const start = PLACE_SOURCE_COORDINATES[from];
  const destination = PLACE_SOURCE_COORDINATES[to];
  if (from === to) return null;
  const steps = Math.ceil(
    Math.hypot(destination.x - start.x, destination.y - start.y) / 300,
  );
  if (provider === "bolt") return 400 + 100 * steps;
  return 500 + 150 * steps;
}
