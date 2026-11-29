import {describe, expect, it} from "vitest";
import {avatarMarkup} from "../src/avatars";
import {
  moveAlongStreet,
  joystickKnobTransform,
  INTERACT_RADIUS,
  preserveRoadCorridorPosition,
  ridePhaseDurations,
  ridePickupPoint,
  rideSpriteForDelta,
  rideTravelDuration,
  routeBetween,
  TOWN_BUILDING_POLYGONS,
  TOWN_LABEL_ANCHORS,
  TOWN_PLACES,
  TOWN_RIDE_STOPS,
  type Point,
} from "../src/world";

const destinations: Record<string, Point> = TOWN_PLACES;

const SOURCE = {width: 1672, height: 941};
const px = (x: number, y: number): Point => ({x: x / SOURCE.width * 100, y: y / SOURCE.height * 100});

// Independently traced against public/painted/town-landscape.png. These are
// the visible centres of the cobbled routes, not a copy of the navigation
// graph. A route sample may be near any of these short reference segments.
const paintedRoadTrace: Point[][] = [
  [[818, 941], [808, 850], [808, 760], [813, 680], [821, 616]],
  [[821, 616], [827, 558], [790, 526], [700, 499], [620, 455], [583, 400], [603, 347], [690, 309], [833, 290]],
  [[833, 290], [955, 306], [1046, 342], [1081, 394], [1058, 449], [994, 494], [906, 526], [827, 558]],
  [[833, 290], [835, 250], [836, 218]],
  [[603, 347], [566, 375], [520, 382], [440, 378], [360, 350], [285, 316]],
  [[1080, 393], [1120, 383], [1190, 366], [1255, 354], [1288, 335], [1305, 319], [1398, 282]],
  [[821, 616], [700, 620], [596, 646], [504, 682], [410, 686], [313, 672]],
  [[821, 616], [925, 620], [1038, 606], [1156, 592], [1216, 576], [1270, 550], [1335, 530], [1392, 506]],
  [[821, 616], [900, 665], [949, 705], [1034, 755], [1130, 790], [1220, 812], [1300, 810], [1404, 767]],
].map((trace) => trace.map(([x, y]) => px(x, y)));

function distanceToSegment(point: Point, a: Point, b: Point) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared
    ? Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared))
    : 0;
  const projected = {x: a.x + dx * t, y: a.y + dy * t};
  return Math.hypot(
    (point.x - projected.x) * SOURCE.width / 100,
    (point.y - projected.y) * SOURCE.height / 100,
  );
}

function distanceToPaintedRoad(point: Point) {
  return Math.min(...paintedRoadTrace.flatMap((trace) => trace.slice(1).map((to, index) => (
    distanceToSegment(point, trace[index], to)
  ))));
}

function polygonContains(point: Point, polygon: Point[]) {
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const a = polygon[index];
    const b = polygon[previous];
    if ((a.y > point.y) !== (b.y > point.y)
      && point.x < (b.x - a.x) * (point.y - a.y) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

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
  it("keeps the joystick knob centred while applying pointer offsets", () => {
    expect(joystickKnobTransform({x: 0, y: 0})).toBe("translate(-50%, -50%)");
    expect(joystickKnobTransform({x: 24, y: -12})).toBe("translate(calc(-50% + 24px), calc(-50% + -12px))");
  });
  it("keeps car rides readable between two and ten seconds", () => {
    expect(rideTravelDuration(100, false)).toBe(2000);
    expect(rideTravelDuration(900, false)).toBe(5000);
    expect(rideTravelDuration(2400, false)).toBe(10000);
    expect(rideTravelDuration(900, true)).toBe(0);
  });

  it("budgets pickup, boarding and passenger travel inside the ride dialog wait", () => {
    expect(ridePhaseDurations(300, 900, false)).toEqual({pickup: 1667, boarding: 650, driving: 5000});
    const longest = ridePhaseDurations(2400, 2400, false);
    expect(longest.pickup + longest.boarding + longest.driving).toBeLessThanOrEqual(10150);
    expect(ridePhaseDurations(300, 900, true)).toEqual({pickup: 0, boarding: 0, driving: 0});
  });

  it("selects a consistent car sprite for all four road headings", () => {
    expect(rideSpriteForDelta({x: 1, y: 1})).toEqual({column: 0, row: 0});
    expect(rideSpriteForDelta({x: -1, y: 1})).toEqual({column: 1, row: 0});
    expect(rideSpriteForDelta({x: 1, y: -1})).toEqual({column: 0, row: 1});
    expect(rideSpriteForDelta({x: -1, y: -1})).toEqual({column: 1, row: 1});
  });
  it("uses door thresholds measured in the uncropped 1672×941 source image", () => {
    expect(TOWN_PLACES).toEqual({
      school: px(836, 218),
      home: px(285, 316),
      market: px(313, 672),
      clothes: px(1398, 282),
      bank: px(1392, 506),
      cinema: px(1404, 767),
    });
  });

  it("keeps ride drop-offs on pavement instead of building stairs", () => {
    expect(TOWN_RIDE_STOPS).toEqual({
      school: px(835, 250),
      home: px(410, 369),
      market: px(410, 686),
      clothes: px(1300, 320),
      bank: px(1270, 550),
      cinema: px(1300, 810),
    });
    for (const [place, stop] of Object.entries(TOWN_RIDE_STOPS)) {
      expect(stop).not.toEqual(destinations[place]);
      expect(distanceToPaintedRoad(stop)).toBeLessThanOrEqual(34);
      expect(Math.hypot(stop.x - destinations[place].x, stop.y - destinations[place].y)).toBeLessThanOrEqual(INTERACT_RADIUS);
    }
  });

  it("picks passengers up from pavement instead of stairs and doorsteps", () => {
    for (const [place, door] of Object.entries(TOWN_PLACES)) {
      const pickup = ridePickupPoint(door);
      expect(pickup).toEqual(TOWN_RIDE_STOPS[place as keyof typeof TOWN_RIDE_STOPS]);
      expect(pickup).not.toEqual(door);
      expect(distanceToPaintedRoad(pickup)).toBeLessThanOrEqual(34);
      expect(Math.hypot(pickup.x - door.x, pickup.y - door.y)).toBeLessThanOrEqual(INTERACT_RADIUS);
    }
  });

  it("projects an off-centre street pickup onto a driveable centreline", () => {
    const pickup = ridePickupPoint(px(780, 760));
    expect(pickup).toEqual(px(808, 760));
    expect(distanceToPaintedRoad(pickup)).toBeLessThanOrEqual(1);
  });

  it("requires walking close to a facade before entry is available", () => {
    expect(INTERACT_RADIUS).toBe(10);
    const ringWest = px(603, 347);
    expect(Math.hypot(ringWest.x - destinations.home.x, ringWest.y - destinations.home.y)).toBeGreaterThan(INTERACT_RADIUS);
  });

  it("anchors labels on the painted roofs instead of guessed facade percentages", () => {
    expect(TOWN_LABEL_ANCHORS).toEqual({
      school: px(836, 95),
      home: px(270, 184),
      market: px(265, 510),
      clothes: px(1398, 132),
      bank: px(1392, 382),
      cinema: px(1424, 615),
    });
  });

  it("assigns roof, facade and door clicks to one non-overlapping painted building", () => {
    const clickSamples: Record<string, Point[]> = {
      school: [px(836, 20), px(700, 100), px(836, 180)],
      home: [px(268, 160), px(160, 240), px(285, 290)],
      market: [px(235, 465), px(120, 550), px(313, 640)],
      clothes: [px(1397, 100), px(1300, 180), px(1398, 245)],
      bank: [px(1392, 335), px(1300, 420), px(1392, 465)],
      cinema: [px(1420, 580), px(1280, 680), px(1404, 735)],
    };

    for (const [place, points] of Object.entries(clickSamples)) {
      for (const point of points) {
        const matches = Object.entries(TOWN_BUILDING_POLYGONS)
          .filter(([, polygon]) => polygonContains(point, polygon))
          .map(([name]) => name);
        expect(matches, `${place} sample ${JSON.stringify(point)} matched ${matches.join(", ")}`).toEqual([place]);
      }
    }
  });

  it("keeps all navigation samples near the visually traced cobble centreline", () => {
    for (const [fromName, from] of Object.entries(destinations)) {
      for (const [toName, to] of Object.entries(destinations)) {
        if (fromName === toName) continue;
        for (const point of samples(routeBetween(from, to), 0.1)) {
          expect(
            distanceToPaintedRoad(point),
            `${fromName} → ${toName} left the painted road near ${JSON.stringify(point)}`,
          ).toBeLessThanOrEqual(34);
        }
      }
    }
  });

  it("keeps every destination-to-destination route outside the wide map's fountain garden", () => {
    for (const [fromName, from] of Object.entries(destinations)) {
      for (const [toName, to] of Object.entries(destinations)) {
        if (fromName === toName) continue;
        for (const point of samples(routeBetween(from, to))) {
          const insideFountainGarden = ((point.x - px(833, 405).x) / (205 / SOURCE.width * 100)) ** 2
            + ((point.y - px(833, 405).y) / (100 / SOURCE.height * 100)) ** 2 < 1;
          expect(insideFountainGarden, `${fromName} → ${toName} entered the fountain garden at ${JSON.stringify(point)}`).toBe(false);
        }
      }
    }
  });

  it("walks directly along a shared street segment without endpoint backtracking", () => {
    const route = routeBetween(px(808, 850), px(808, 760));
    const travelled = route.slice(1).reduce(
      (total, point, index) => total + Math.hypot(point.x - route[index].x, point.y - route[index].y),
      0,
    );
    expect(route.length).toBeLessThanOrEqual(5);
    expect(travelled).toBeLessThan(10);
  });

  it("terminates each trip at its ground-level door coordinate", () => {
    const start = {x: 50, y: 70};
    for (const target of Object.values(destinations)) {
      expect(routeBetween(start, target).at(-1)).toEqual(target);
    }
  });

  it.each([
    ["up", {x: 0, y: -1}],
    ["left", {x: -1, y: 0}],
    ["right", {x: 1, y: 0}],
    ["down", {x: 0, y: 1}],
  ] as const)("allows free %s movement across the width of a straight road", (_name, input) => {
    const stage = {width: 1672, height: 941};
    const start = px(808, 760);
    const point = moveAlongStreet(start, input, 20, stage);
    expect((point.x - start.x) * stage.width / 100).toBeCloseTo(input.x * 20, 1);
    expect((point.y - start.y) * stage.height / 100).toBeCloseTo(input.y * 20, 1);
    expect(distanceToPaintedRoad(point)).toBeLessThanOrEqual(34);
  });

  it("moves diagonally by the requested vector without axis reversal", () => {
    const stage = {width: 1672, height: 941};
    const start = px(821, 616);
    const point = moveAlongStreet(start, {x: -1, y: 1}, 20, stage);
    expect(point.x).toBeLessThan(start.x);
    expect(point.y).toBeGreaterThan(start.y);
    expect(Math.hypot(
      (point.x - start.x) * stage.width / 100,
      (point.y - start.y) * stage.height / 100,
    )).toBeCloseTo(20, 1);
    expect(distanceToPaintedRoad(point)).toBeLessThanOrEqual(34);
  });

  it("stops deterministically at the road edge instead of snapping to another branch", () => {
    const stage = {width: 1672, height: 941};
    const start = px(808, 760);
    const walkLeft = () => {
      let point = start;
      for (let frame = 0; frame < 20; frame += 1) point = moveAlongStreet(point, {x: -1, y: 0}, 7, stage);
      return point;
    };
    const first = walkLeft();
    expect(walkLeft()).toEqual(first);
    expect(first.x).toBeLessThan(start.x);
    expect(Math.abs((first.y - start.y) * stage.height / 100)).toBeLessThan(0.1);
    expect(distanceToPaintedRoad(first)).toBeLessThanOrEqual(34);
    expect(Math.abs((first.x - start.x) * stage.width / 100)).toBeLessThanOrEqual(33);
  });

  it("slides along a road edge when diagonal manual input still points forward", () => {
    const stage = {width: 1672, height: 941};
    let point = px(780, 760);
    for (let frame = 0; frame < 12; frame += 1)
      point = moveAlongStreet(point, {x: -1, y: -1}, 8, stage);

    // The left component meets the kerb, but the upward component must keep
    // moving instead of leaving the player stuck at the collision point.
    expect((px(780, 760).y - point.y) * stage.height / 100).toBeGreaterThan(45);
    expect(distanceToPaintedRoad(point)).toBeLessThanOrEqual(34);
  });

  it("uses sufficiently short centreline segments through painted curves", () => {
    for (const [fromName, from] of Object.entries(destinations)) {
      for (const [toName, to] of Object.entries(destinations)) {
        if (fromName === toName) continue;
        const route = routeBetween(from, to);
        for (let index = 1; index < route.length; index += 1) {
          const segmentPixels = Math.hypot(
            (route[index].x - route[index - 1].x) * SOURCE.width / 100,
            (route[index].y - route[index - 1].y) * SOURCE.height / 100,
          );
          expect(segmentPixels, `${fromName} → ${toName} has an abrupt ${segmentPixels}px segment`).toBeLessThanOrEqual(125);
        }
      }
    }
  });

  it("preserves a valid off-centre manual position across a world remount", () => {
    const offCentre = px(788, 760);
    expect(preserveRoadCorridorPosition(offCentre)).toEqual(offCentre);

    const offRoad = px(100, 100);
    const recovered = preserveRoadCorridorPosition(offRoad);
    expect(recovered).not.toEqual(offRoad);
    expect(preserveRoadCorridorPosition(recovered)).toEqual(recovered);
  });
  it("keeps the same source-space road width when the map is scaled down", () => {
    let point = px(808, 760);
    for (let frame = 0; frame < 80; frame += 1)
      point = moveAlongStreet(point, {x: -1, y: 0}, 1, {width: 167.2, height: 94.1});
    expect(distanceToPaintedRoad(point)).toBeLessThanOrEqual(32.01);
    expect(preserveRoadCorridorPosition(point)).toEqual(point);
  });
});

describe("painted-town avatar", () => {
  it("carries the chosen shirt colour into every walking frame with a garment-only mask", () => {
    const markup = avatarMarkup({style: 2, shirt: "#e68e7d", accessory: "none"});

    expect(markup).toContain('class="painted-avatar__world-colour"');
    expect(markup).toContain("--avatar-shirt:#e68e7d");
    expect(markup).toContain('<feColorMatrix type="matrix"');
    // #e68e7d converted through style 2's source-luminance tint gains.
    expect(markup).toContain("0.3995 1.3439 0.1357 0 0 0.2466 0.8297 0.0838 0 0 0.2171 0.7304 0.0737");
    expect(markup).toMatch(/<image class="painted-avatar__world-colour"[^>]+filter="url\(#pv-world-alpha-\d+\)"[^>]+clip-path="url\(#pv-world-garment-\d+\)"/);
  });

  it("does not add a walking tint when the original outfit is selected", () => {
    const markup = avatarMarkup({style: 2, shirt: "original", accessory: "none"});
    expect(markup).not.toContain('class="painted-avatar__world-colour"');
  });
});
