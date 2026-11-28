export type Point = { x: number; y: number };
type PlaceId = "school" | "home" | "market" | "clothes" | "bank" | "cinema";

export type WorldOptions = {
  onEnter: (place: string) => void;
  onMove?: () => void;
  reducedMotion: boolean;
  heroUrl?: string;
};

const SOURCE_WIDTH = 941;
const SOURCE_HEIGHT = 1672;
const SOURCE_ASPECT = SOURCE_WIDTH / SOURCE_HEIGHT;
// The path is deliberately narrower than the painted street. This keeps the
// character's feet on the cobbles instead of allowing shortcuts through the
// fountain beds and building forecourts.
const INTERACT_RADIUS = 22;
const MOVE_SPEED_PX = 118;
const WALK_FRAME_MS = 125;
const WALK_FRAME_WIDTH = 418;
const WALK_FRAME_HEIGHT = 627;
const WALK_FRAME_COUNT = 6;

const places: Record<PlaceId, Point> = {
  school: { x: 55, y: 32 },
  home: { x: 13, y: 45 },
  market: { x: 20, y: 77 },
  clothes: { x: 89, y: 38 },
  bank: { x: 87, y: 61 },
  cinema: { x: 87, y: 89 },
};

// Labels remain visually above each facade even though navigation targets the
// actual doorstep/ground plane farther down the illustration.
const labelAnchors: Record<PlaceId, Point> = {
  school: { x: 55, y: 23 },
  home: { x: 15, y: 35 },
  market: { x: 15, y: 69 },
  clothes: { x: 88, y: 32 },
  bank: { x: 85, y: 53 },
  cinema: { x: 85, y: 77 },
};

const placeNames: Record<PlaceId, string> = {
  school: "Școală",
  home: "Acasă",
  market: "Magazin",
  clothes: "Haine",
  bank: "Bancă",
  cinema: "Cinema",
};

// Rendering the surrounding UI replaces and remounts the world frequently.
// Keep the player's normalized position independent of those DOM lifetimes.
let persistedPosition: Point = { x: 50, y: 70 };

const nodes: Record<string, Point> = {
  spawn: { x: 31, y: 94 },
  lower: { x: 40, y: 84 },
  marketJunction: { x: 44, y: 74 },
  centre: { x: 48, y: 64 },
  bankJunction: { x: 50, y: 57 },
  fountainSouthWest: { x: 34, y: 53 },
  fountainWest: { x: 29, y: 48 },
  fountainNorthWest: { x: 31, y: 42 },
  fountainNorthApproach: { x: 37, y: 37 },
  fountainNorth: { x: 48, y: 34 },
  schoolJunction: { x: 54, y: 33 },
  homeJunction: { x: 24, y: 43 },
  clothesJunction: { x: 68, y: 34 },
  clothesApproach: { x: 78, y: 36 },
  marketApproach: { x: 30, y: 76 },
  bankApproach: { x: 68, y: 57 },
  bankDoorApproach: { x: 78, y: 60 },
  cinemaSouthWest: { x: 41, y: 96 },
  cinemaSouth: { x: 58, y: 96 },
  cinemaApproach: { x: 70, y: 93 },
  cinemaDoorApproach: { x: 78, y: 90 },
  school: places.school,
  home: places.home,
  market: places.market,
  clothes: places.clothes,
  bank: places.bank,
  cinema: places.cinema,
};

const edges: Array<[string, string]> = [
  ["spawn", "lower"],
  ["lower", "marketJunction"],
  ["marketJunction", "centre"],
  ["centre", "bankJunction"],
  ["bankJunction", "fountainSouthWest"],
  ["fountainSouthWest", "fountainWest"],
  ["fountainWest", "fountainNorthWest"],
  ["fountainNorthWest", "fountainNorthApproach"],
  ["fountainNorthApproach", "fountainNorth"],
  ["fountainNorth", "schoolJunction"],
  ["schoolJunction", "school"],
  ["fountainNorthWest", "homeJunction"],
  ["homeJunction", "home"],
  ["marketJunction", "marketApproach"],
  ["marketApproach", "market"],
  ["fountainNorth", "clothesJunction"],
  ["clothesJunction", "clothesApproach"],
  ["clothesApproach", "clothes"],
  ["bankJunction", "bankApproach"],
  ["bankApproach", "bankDoorApproach"],
  ["bankDoorApproach", "bank"],
  ["spawn", "cinemaSouthWest"],
  ["cinemaSouthWest", "cinemaSouth"],
  ["cinemaSouth", "cinemaApproach"],
  ["cinemaApproach", "cinemaDoorApproach"],
  ["cinemaDoorApproach", "cinema"],
];

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (value: number, min = 0, max = 100) => Math.max(min, Math.min(max, value));

function projectionOnSegment(point: Point, a: Point, b: Point): Point {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  if (!lengthSquared) return { ...a };
  const t = clamp(((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared, 0, 1);
  return { x: a.x + dx * t, y: a.y + dy * t };
}

function nearestPathPoint(point: Point) {
  let best = {
    point: { ...nodes.spawn },
    edge: edges[0],
    distance: Number.POSITIVE_INFINITY,
  } as { point: Point; edge: [string, string]; distance: number };

  for (const edge of edges) {
    const projected = projectionOnSegment(point, nodes[edge[0]], nodes[edge[1]]);
    const candidateDistance = distance(point, projected);
    if (candidateDistance < best.distance) {
      best = { point: projected, edge, distance: candidateDistance };
    }
  }
  return best;
}

function constrainedPoint(point: Point): Point {
  const bounded = { x: clamp(point.x), y: clamp(point.y) };
  // Feet always resolve to the painted centreline. Keeping a broad free-roam
  // corridor was the source of visible lawn/building shortcuts.
  return nearestPathPoint(bounded).point;
}

function shortestNodeRoute(start: string, goal: string): string[] {
  const queue = new Set(Object.keys(nodes));
  const costs = new Map<string, number>([...queue].map((key) => [key, Number.POSITIVE_INFINITY]));
  const previous = new Map<string, string>();
  costs.set(start, 0);

  while (queue.size) {
    let current = "";
    let currentCost = Number.POSITIVE_INFINITY;
    for (const candidate of queue) {
      const candidateCost = costs.get(candidate) ?? Number.POSITIVE_INFINITY;
      if (candidateCost < currentCost) {
        current = candidate;
        currentCost = candidateCost;
      }
    }
    if (!current || current === goal) break;
    queue.delete(current);
    for (const edge of edges) {
      const neighbour = edge[0] === current ? edge[1] : edge[1] === current ? edge[0] : "";
      if (!neighbour || !queue.has(neighbour)) continue;
      const nextCost = currentCost + distance(nodes[current], nodes[neighbour]);
      if (nextCost < (costs.get(neighbour) ?? Number.POSITIVE_INFINITY)) {
        costs.set(neighbour, nextCost);
        previous.set(neighbour, current);
      }
    }
  }

  const route = [goal];
  while (route[0] !== start && previous.has(route[0])) route.unshift(previous.get(route[0])!);
  return route[0] === start ? route : [start];
}

export function routeBetween(start: Point, target: Point): Point[] {
  const startPath = nearestPathPoint(start);
  const targetPath = nearestPathPoint(target);

  // When both points lie on one street segment, walking straight along it is
  // always correct. Routing via the nearest endpoints caused visible U-turns.
  const sameEdge = startPath.edge.every((node) => targetPath.edge.includes(node));
  if (sameEdge) {
    const route = [start, startPath.point, targetPath.point, target];
    return route.filter((point, index) => !index || distance(point, route[index - 1]) > 0.1);
  }

  // A projection is not necessarily closest to the endpoint that yields the
  // shortest complete trip. Evaluate all four endpoint pairs so a character
  // cannot first walk backwards before joining the useful part of the graph.
  let bestRoute: Point[] = [];
  let bestLength = Number.POSITIVE_INFINITY;
  for (const startNode of startPath.edge) {
    for (const targetNode of targetPath.edge) {
      const nodeRoute = shortestNodeRoute(startNode, targetNode);
      const nodeLength = nodeRoute.slice(1).reduce(
        (sum, node, index) => sum + distance(nodes[nodeRoute[index]], nodes[node]),
        0,
      );
      const candidateLength = distance(startPath.point, nodes[startNode])
        + nodeLength
        + distance(nodes[targetNode], targetPath.point);
      if (candidateLength < bestLength) {
        bestLength = candidateLength;
        bestRoute = nodeRoute.map((key) => nodes[key]);
      }
    }
  }

  const route = [start, startPath.point, ...bestRoute, targetPath.point, target];
  return route.filter((point, index) => !index || distance(point, route[index - 1]) > 0.1);
}

export function mountWorld(root: HTMLElement, options: WorldOptions): () => void {
  const viewport = root.matches(".painted-world")
    ? root
    : root.querySelector<HTMLElement>(".painted-world");
  const stage = viewport?.querySelector<HTMLElement>(".painted-stage");
  const hero = stage?.querySelector<HTMLElement>(".painted-hero");

  if (!viewport || !stage || !hero) {
    throw new Error("mountWorld requires .painted-world > .painted-stage with a .painted-hero image.");
  }

  const abort = new AbortController();
  const { signal } = abort;
  const joystick = root.querySelector<HTMLElement>("#joystick");
  const knob = joystick?.querySelector<HTMLElement>(".joystick-knob");
  const interact = root.querySelector<HTMLButtonElement>("#interact-nearby");
  const hotspots = [...root.querySelectorAll<HTMLButtonElement>(".world-hotspot[data-place]")];
  const background = stage.querySelector<HTMLImageElement>(".world-image");
  const walkCycle = hero.querySelector<SVGSVGElement>(".painted-avatar__world");

  if (hero instanceof HTMLImageElement && options.heroUrl) {
    hero.src = options.heroUrl;
    hero.draggable = false;
  }
  if (background) background.draggable = false;

  let position = constrainedPoint(persistedPosition);
  let animationFrame = 0;
  let continuousFrame = 0;
  let enterTimer = 0;
  let joystickPointer: number | null = null;
  let joystickVector = { x: 0, y: 0 };
  let continuousLast = 0;
  let movementNotified = false;
  let stageSize = { width: 0, height: 0 };
  const keys = new Set<string>();
  let walkFrame = -1;

  const renderDistance = (a: Point, b: Point) => Math.hypot(
    (a.x - b.x) * stageSize.width / 100,
    (a.y - b.y) * stageSize.height / 100,
  );

  const setWalkFrame = (frame: number) => {
    if (!walkCycle) return;
    const safeFrame = options.reducedMotion ? 0 : ((frame % WALK_FRAME_COUNT) + WALK_FRAME_COUNT) % WALK_FRAME_COUNT;
    if (safeFrame === walkFrame) return;
    walkFrame = safeFrame;
    const col = safeFrame % 3;
    const row = Math.floor(safeFrame / 3);
    walkCycle.setAttribute("viewBox", `${col * WALK_FRAME_WIDTH} ${row * WALK_FRAME_HEIGHT} ${WALK_FRAME_WIDTH} ${WALK_FRAME_HEIGHT}`);
    walkCycle.dataset.walkFrame = String(safeFrame);
  };

  const updateHotspotPlacement = () => {
    const viewportRect = viewport.getBoundingClientRect();
    const stageRect = stage.getBoundingClientRect();
    if (!viewportRect.width || !viewportRect.height || !stageRect.width || !stageRect.height) return;

    const overlaps = (a: DOMRect, b: DOMRect, gap = 8) => !(
      a.right + gap <= b.left
      || a.left >= b.right + gap
      || a.bottom + gap <= b.top
      || a.top >= b.bottom + gap
    );
    const hudRoot = viewport.closest<HTMLElement>(".android-game") ?? root;
    const reserved = [
      hudRoot.querySelector<HTMLElement>(".android-profile"),
      hudRoot.querySelector<HTMLElement>(".android-values"),
      hudRoot.querySelector<HTMLElement>(".android-quest"),
      hudRoot.querySelector<HTMLElement>(".android-menu"),
      hudRoot.querySelector<HTMLElement>("#joystick"),
      hudRoot.querySelector<HTMLElement>(".android-actions"),
    ].filter((element): element is HTMLElement => Boolean(element && element.offsetParent))
      .map((element) => element.getBoundingClientRect());
    const placed: DOMRect[] = [];

    for (const hotspot of hotspots) {
      const place = hotspot.dataset.place as PlaceId;
      if (!(place in places)) continue;
      const anchor = labelAnchors[place];
      const halfWidth = Math.max(hotspot.offsetWidth / 2, 30);
      const halfHeight = Math.max(hotspot.offsetHeight / 2, 22);
      const desiredX = stageRect.left + stageRect.width * anchor.x / 100;
      const desiredY = stageRect.top + stageRect.height * (anchor.y - 4) / 100;
      const clampedX = clamp(
        desiredX,
        viewportRect.left + halfWidth + 8,
        viewportRect.right - halfWidth - 8,
      );
      const clampedY = clamp(
        desiredY,
        viewportRect.top + halfHeight + 72,
        viewportRect.bottom - halfHeight - 88,
      );
      const directionalOffsets: Partial<Record<PlaceId, Array<[number, number]>>> = {
        school: [[0, 0], [0, halfHeight * 2 + 26], [halfWidth + 22, halfHeight + 14]],
        clothes: [[0, 0], [-halfWidth - 22, halfHeight + 10], [0, halfHeight * 2 + 18]],
        cinema: [[0, 0], [0, -halfHeight * 2 - 18], [-halfWidth - 22, -halfHeight - 10]],
      };
      const offsets = directionalOffsets[place] ?? [
        [0, 0],
        [0, halfHeight * 2 + 18],
        [0, -halfHeight * 2 - 18],
        [-halfWidth - 22, 0],
        [halfWidth + 22, 0],
      ];
      let safeX = clampedX;
      let safeY = clampedY;
      for (const [offsetX, offsetY] of offsets) {
        const candidateX = clamp(
          clampedX + offsetX,
          viewportRect.left + halfWidth + 8,
          viewportRect.right - halfWidth - 8,
        );
        const candidateY = clamp(
          clampedY + offsetY,
          viewportRect.top + halfHeight + 72,
          viewportRect.bottom - halfHeight - 88,
        );
        const candidate = new DOMRect(
          candidateX - halfWidth,
          candidateY - halfHeight,
          halfWidth * 2,
          halfHeight * 2,
        );
        if (![...reserved, ...placed].some((rect) => overlaps(candidate, rect))) {
          safeX = candidateX;
          safeY = candidateY;
          placed.push(candidate);
          break;
        }
      }
      hotspot.style.left = `${((safeX - stageRect.left) / stageRect.width * 100).toFixed(3)}%`;
      hotspot.style.top = `${((safeY - stageRect.top) / stageRect.height * 100).toFixed(3)}%`;
    }
  };

  const updateCamera = () => {
    if (!stageSize.width || !stageSize.height) return;
    const viewportRect = viewport.getBoundingClientRect();
    const desiredX = viewportRect.width / 2 - stageSize.width * position.x / 100;
    const desiredY = viewportRect.height / 2 - stageSize.height * position.y / 100;
    const offsetX = clamp(desiredX, viewportRect.width - stageSize.width, 0);
    const offsetY = clamp(desiredY, viewportRect.height - stageSize.height, 0);
    stage.style.transform = `translate3d(${offsetX.toFixed(2)}px, ${offsetY.toFixed(2)}px, 0)`;
    stage.style.setProperty("--camera-x", `${offsetX.toFixed(2)}px`);
    stage.style.setProperty("--camera-y", `${offsetY.toFixed(2)}px`);
    updateHotspotPlacement();
  };

  const setPosition = (next: Point) => {
    const horizontal = next.x - position.x;
    if (Math.abs(horizontal) > 0.025) hero.dataset.facing = horizontal < 0 ? "left" : "right";
    position = { x: clamp(next.x), y: clamp(next.y) };
    persistedPosition = { ...position };
    const x = `${position.x.toFixed(3)}%`;
    const y = `${position.y.toFixed(3)}%`;
    hero.style.left = x;
    hero.style.top = y;
    hero.style.setProperty("--hero-x", x);
    hero.style.setProperty("--hero-y", y);
    // The background has a strong isometric depth cue. Match it continuously:
    // characters near the school are small, then grow toward the foreground.
    const depthScale = clamp(0.56 + position.y * 0.0055, 0.70, 1.08);
    hero.style.setProperty("--world-depth-scale", depthScale.toFixed(3));
    updateCamera();
    updateNearby();
  };

  const nearestPlace = () => {
    let best: { id: PlaceId; distance: number } | null = null;
    for (const [id, door] of Object.entries(places) as Array<[PlaceId, Point]>) {
      const candidate = distance(position, door);
      if (!best || candidate < best.distance) best = { id, distance: candidate };
    }
    return best;
  };

  function updateNearby() {
    if (!interact) return;
    const nearby = nearestPlace();
    const available = Boolean(nearby && nearby.distance <= INTERACT_RADIUS);
    interact.disabled = !available;
    interact.classList.toggle("is-available", available);
    if (available && nearby) {
      interact.dataset.place = nearby.id;
      interact.setAttribute("aria-label", `Intră: ${placeNames[nearby.id]}`);
    } else {
      delete interact.dataset.place;
      interact.setAttribute("aria-label", "Apropie-te de un loc pentru a intra");
    }
  }

  const notifyMovement = () => {
    if (!movementNotified) options.onMove?.();
    movementNotified = true;
  };

  const stopRoute = () => {
    cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    window.clearTimeout(enterTimer);
    enterTimer = 0;
    hero.classList.remove("is-walking");
    setWalkFrame(0);
  };

  const animateRoute = (route: Point[], duration: number, finished?: () => void) => {
    stopRoute();
    notifyMovement();
    const segments = route.slice(1).map((point, index) => renderDistance(route[index], point));
    const total = segments.reduce((sum, length) => sum + length, 0);
    if (!total || duration <= 0) {
      setPosition(route.at(-1) ?? position);
      movementNotified = false;
      finished?.();
      return;
    }

    hero.classList.add("is-walking");
    const started = performance.now();
    const frame = (now: number) => {
      setWalkFrame(Math.floor((now - started) / WALK_FRAME_MS));
      const travelled = total * clamp((now - started) / duration, 0, 1);
      let accumulated = 0;
      for (let index = 0; index < segments.length; index += 1) {
        const segment = segments[index];
        if (travelled <= accumulated + segment || index === segments.length - 1) {
          const progress = segment ? clamp((travelled - accumulated) / segment, 0, 1) : 1;
          const from = route[index];
          const to = route[index + 1];
          setPosition({ x: from.x + (to.x - from.x) * progress, y: from.y + (to.y - from.y) * progress });
          break;
        }
        accumulated += segment;
      }
      if (now - started < duration) {
        animationFrame = requestAnimationFrame(frame);
      } else {
        animationFrame = 0;
        hero.classList.remove("is-walking");
        setWalkFrame(0);
        movementNotified = false;
        finished?.();
      }
    };
    animationFrame = requestAnimationFrame(frame);
  };

  const walkTo = (target: Point, duration?: number, finished?: () => void) => {
    const constrained = constrainedPoint(target);
    const route = routeBetween(position, constrained);
    const routeLength = route.slice(1).reduce((sum, point, index) => sum + renderDistance(route[index], point), 0);
    const travelTime = options.reducedMotion ? 0 : duration ?? clamp(routeLength / MOVE_SPEED_PX * 1000, 180, 8000);
    animateRoute(route, travelTime, finished);
  };

  const enterPlace = (place: PlaceId) => {
    walkTo(places[place], undefined, () => {
      enterTimer = window.setTimeout(() => options.onEnter(place), 0);
    });
  };

  const fitStage = () => {
    const rect = viewport.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const width = Math.max(rect.width, rect.height * SOURCE_ASPECT);
    const height = width / SOURCE_ASPECT;
    stageSize = { width, height };
    stage.style.width = `${width}px`;
    stage.style.height = `${height}px`;
    stage.style.left = "0px";
    stage.style.top = "0px";
    updateCamera();
  };

  const resizeObserver = new ResizeObserver(fitStage);
  resizeObserver.observe(viewport);
  fitStage();
  hero.dataset.facing = "right";
  setWalkFrame(0);
  setPosition(position);

  stage.addEventListener("click", (event) => {
    const element = event.target as Element;
    if (element.closest("button, input, select, textarea, a, [data-place], #joystick, #interact-nearby")) return;
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    walkTo({
      x: ((event.clientX - rect.left) / rect.width) * 100,
      y: ((event.clientY - rect.top) / rect.height) * 100,
    });
  }, { signal });

  for (const hotspot of hotspots) {
    const hotspotPlace = hotspot.dataset.place as PlaceId;
    hotspot.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const place = hotspot.dataset.place as PlaceId;
      if (place in places) enterPlace(place);
    }, { signal });
  }
  updateHotspotPlacement();

  interact?.addEventListener("click", () => {
    const nearby = nearestPlace();
    if (nearby && nearby.distance <= INTERACT_RADIUS) enterPlace(nearby.id);
  }, { signal });

  const keyboardEligible = () => {
    if (document.querySelector('[role="dialog"], .modal-backdrop')) return false;
    if (root.closest("[inert]") || viewport.closest("[inert]")) return false;
    const active = document.activeElement;
    return !active || active === document.body || active === document.documentElement || active === root || active === viewport || active === stage;
  };

  const inputVector = () => {
    let x = joystickVector.x;
    let y = joystickVector.y;
    if (keys.has("arrowleft") || keys.has("a")) x -= 1;
    if (keys.has("arrowright") || keys.has("d")) x += 1;
    if (keys.has("arrowup") || keys.has("w")) y -= 1;
    if (keys.has("arrowdown") || keys.has("s")) y += 1;
    const magnitude = Math.hypot(x, y);
    return magnitude > 1 ? { x: x / magnitude, y: y / magnitude } : { x, y };
  };

  const continuousStep = (now: number) => {
    const vector = inputVector();
    if (!vector.x && !vector.y) {
      continuousFrame = 0;
      continuousLast = 0;
      movementNotified = false;
      hero.classList.remove("is-walking");
      setWalkFrame(0);
      return;
    }
    const delta = continuousLast ? Math.min((now - continuousLast) / 1000, 0.05) : 0;
    continuousLast = now;
    notifyMovement();
    hero.classList.add("is-walking");
    setWalkFrame(Math.floor(now / WALK_FRAME_MS));
    if (delta) {
      setPosition(constrainedPoint({
        x: position.x + vector.x * MOVE_SPEED_PX * delta / stageSize.width * 100,
        y: position.y + vector.y * MOVE_SPEED_PX * delta / stageSize.height * 100,
      }));
    }
    continuousFrame = requestAnimationFrame(continuousStep);
  };

  const startContinuous = () => {
    if (continuousFrame) return;
    stopRoute();
    continuousLast = 0;
    continuousFrame = requestAnimationFrame(continuousStep);
  };

  if (joystick && knob) {
    const updateJoystick = (event: PointerEvent) => {
      if (event.pointerId !== joystickPointer) return;
      const rect = joystick.getBoundingClientRect();
      const radius = Math.max(1, Math.min(rect.width, rect.height) * 0.32);
      const dx = event.clientX - (rect.left + rect.width / 2);
      const dy = event.clientY - (rect.top + rect.height / 2);
      const length = Math.hypot(dx, dy);
      const scale = length > radius ? radius / length : 1;
      const x = dx * scale;
      const y = dy * scale;
      knob.style.transform = `translate(${x}px, ${y}px)`;
      joystickVector = { x: x / radius, y: y / radius };
      startContinuous();
    };
    const endJoystick = (event: PointerEvent) => {
      if (event.pointerId !== joystickPointer) return;
      joystickPointer = null;
      joystickVector = { x: 0, y: 0 };
      knob.style.transform = "translate(0px, 0px)";
    };
    joystick.addEventListener("pointerdown", (event) => {
      joystickPointer = event.pointerId;
      joystick.setPointerCapture(event.pointerId);
      updateJoystick(event);
    }, { signal });
    joystick.addEventListener("pointermove", updateJoystick, { signal });
    joystick.addEventListener("pointerup", endJoystick, { signal });
    joystick.addEventListener("pointercancel", endJoystick, { signal });
  }

  window.addEventListener("keydown", (event) => {
    if (!keyboardEligible()) return;
    const key = event.key.toLowerCase();
    if (key === "enter" || key === "e") {
      const nearby = nearestPlace();
      if (nearby && nearby.distance <= INTERACT_RADIUS) {
        event.preventDefault();
        enterPlace(nearby.id);
      }
      return;
    }
    if (!["arrowleft", "arrowright", "arrowup", "arrowdown", "w", "a", "s", "d"].includes(key)) return;
    event.preventDefault();
    keys.add(key);
    startContinuous();
  }, { signal });

  window.addEventListener("keyup", (event) => {
    keys.delete(event.key.toLowerCase());
  }, { signal });

  return () => {
    abort.abort();
    resizeObserver.disconnect();
    stopRoute();
    cancelAnimationFrame(continuousFrame);
    continuousFrame = 0;
    keys.clear();
    if (knob) knob.style.transform = "translate(0px, 0px)";
    setWalkFrame(0);
  };
}
