import {describe, expect, it} from "vitest";
import {routeBetween, type Point} from "../src/world";

const destinations: Record<string, Point> = {
  school: {x: 55, y: 32},
  home: {x: 13, y: 45},
  market: {x: 20, y: 77},
  clothes: {x: 89, y: 38},
  bank: {x: 87, y: 61},
  cinema: {x: 87, y: 89},
};

function samples(route: Point[], spacing = 0.2): Point[] {
  return route.slice(1).flatMap((to, index) => {
    const from = route[index];
    const count = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / spacing));
    return Array.from({length: count + 1}, (_, step) => ({
      x: from.x + (to.x - from.x) * step / count,
      y: from.y + (to.y - from.y) * step / count,
    }));
  });
}

describe("painted-town road geometry", () => {
  it("keeps every destination-to-destination route outside the fountain and cinema gardens", () => {
    for (const [fromName, from] of Object.entries(destinations)) {
      for (const [toName, to] of Object.entries(destinations)) {
        if (fromName === toName) continue;
        for (const point of samples(routeBetween(from, to))) {
          const insideFountainGarden = ((point.x - 53) / 18) ** 2 + ((point.y - 44) / 9) ** 2 < 1;
          const insideCinemaGarden = ((point.x - 56) / 16) ** 2 + ((point.y - 89) / 6) ** 2 < 1;
          expect(insideFountainGarden, `${fromName} → ${toName} entered the fountain garden at ${JSON.stringify(point)}`).toBe(false);
          expect(insideCinemaGarden, `${fromName} → ${toName} entered the cinema garden at ${JSON.stringify(point)}`).toBe(false);
        }
      }
    }
  });

  it("walks directly along a shared street segment without endpoint backtracking", () => {
    const route = routeBetween({x: 33, y: 92}, {x: 38, y: 86});
    const travelled = route.slice(1).reduce(
      (total, point, index) => total + Math.hypot(point.x - route[index].x, point.y - route[index].y),
      0,
    );
    expect(route.length).toBeLessThanOrEqual(4);
    expect(travelled).toBeLessThan(9);
  });

  it("terminates each trip at its ground-level door coordinate", () => {
    const start = {x: 50, y: 70};
    for (const target of Object.values(destinations)) {
      expect(routeBetween(start, target).at(-1)).toEqual(target);
    }
  });
});
