import {describe, expect, it} from "vitest";
import {avatarMarkup} from "../src/avatars";
import {moveAlongStreet, routeBetween, type Point} from "../src/world";

const destinations: Record<string, Point> = {
  school: {x: 50, y: 25},
  home: {x: 17, y: 36},
  market: {x: 20, y: 75},
  clothes: {x: 84, y: 32},
  bank: {x: 84, y: 60},
  cinema: {x: 84, y: 88},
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
  it("keeps every destination-to-destination route outside the wide map's fountain garden", () => {
    for (const [fromName, from] of Object.entries(destinations)) {
      for (const [toName, to] of Object.entries(destinations)) {
        if (fromName === toName) continue;
        for (const point of samples(routeBetween(from, to))) {
          const insideFountainGarden = ((point.x - 49.5) / 13) ** 2 + ((point.y - 44) / 11) ** 2 < 1;
          expect(insideFountainGarden, `${fromName} → ${toName} entered the fountain garden at ${JSON.stringify(point)}`).toBe(false);
        }
      }
    }
  });

  it("walks directly along a shared street segment without endpoint backtracking", () => {
    const route = routeBetween({x: 50, y: 93}, {x: 50, y: 84});
    const travelled = route.slice(1).reduce(
      (total, point, index) => total + Math.hypot(point.x - route[index].x, point.y - route[index].y),
      0,
    );
    expect(route.length).toBeLessThanOrEqual(4);
    expect(travelled).toBeLessThan(10);
  });

  it("terminates each trip at its ground-level door coordinate", () => {
    const start = {x: 50, y: 70};
    for (const target of Object.values(destinations)) {
      expect(routeBetween(start, target).at(-1)).toEqual(target);
    }
  });

  it("manual movement follows the chosen branch through a junction without snapping backwards", () => {
    const stage = {width: 1672, height: 941};
    let point = {x: 50, y: 98};
    const history = [point];
    for (let frame = 0; frame < 80; frame += 1) {
      point = moveAlongStreet(point, {x: 0, y: -1}, 7, stage);
      history.push(point);
    }

    expect(history.at(-1)!.y).toBeLessThan(57);
    for (let index = 1; index < history.length; index += 1) {
      expect(history[index].y).toBeLessThanOrEqual(history[index - 1].y + 0.01);
      expect(Math.hypot(
        (history[index].x - history[index - 1].x) * stage.width / 100,
        (history[index].y - history[index - 1].y) * stage.height / 100,
      )).toBeLessThanOrEqual(7.01);
    }
  });
});

describe("painted-town avatar", () => {
  it("carries the chosen shirt colour into every walking frame with a garment-only mask", () => {
    const markup = avatarMarkup({style: 2, shirt: "#e68e7d", accessory: "none"});

    expect(markup).toContain('class="painted-avatar__world-colour"');
    expect(markup).toContain('fill="#e68e7d"');
    expect(markup).toContain("clip-path=");
    expect(markup).toContain("mask=");
  });

  it("does not add a walking tint when the original outfit is selected", () => {
    const markup = avatarMarkup({style: 2, shirt: "original", accessory: "none"});
    expect(markup).not.toContain('class="painted-avatar__world-colour"');
  });
});
