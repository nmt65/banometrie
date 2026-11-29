import "./ride-world.css";
import {getSharedRideAudio} from "./ride-audio";
import type {PlaceId, RideProvider} from "./transport";
export type {PlaceId, RideProvider} from "./transport";

export type Point = { x: number; y: number };

export type WorldOptions = {
  onEnter: (place: string) => void;
  onRequestRide?: (place: string) => void;
  onMove?: () => void;
  reducedMotion: boolean;
  heroUrl?: string;
  initialPlace?: PlaceId;
  carSound?: boolean;
};

export type WorldController = (() => void) & {
  rideTo: (place: PlaceId, provider: RideProvider, onArrive: () => void) => void;
  canEnter: (place: PlaceId) => boolean;
  setPlace: (place: PlaceId) => void;
};

// The path is deliberately narrower than the painted street. This keeps the
// character's feet on the cobbles instead of allowing shortcuts through the
// fountain beds and building forecourts.
// Keep entry local to the facade. The previous 22% radius reached across a
// large part of the map, so a player on the ring road could enter a building
// without walking to it. Ride stops are deliberately placed within 10%.
export const INTERACT_RADIUS = 10;
const MOVE_SPEED_PX = 90;
const RIDE_SPEED_PX = 180;
const WALK_FRAME_MS = 125;
const WALK_FRAME_WIDTH = 418;
const WALK_FRAME_HEIGHT = 627;
const WALK_FRAME_COUNT = 6;
const BOARDING_DURATION_MS = 650;
const AUDIBLE_ARRIVAL_TAIL_MS = 400;

export function rideArrivalDelay(carSound: boolean, _reducedMotion: boolean) {
  // Reduced motion removes travel animation, not explicitly enabled sound.
  return carSound ? AUDIBLE_ARRIVAL_TAIL_MS : 0;
}

// Navigation coordinates are measured in the original 1672 x 941 painting.
// Converting them here (rather than estimating percentages in several files)
// keeps feet, door hit areas and labels in the same uncropped source frame.
const SOURCE_WIDTH = 1672;
const SOURCE_HEIGHT = 941;
const sourcePoint = (x: number, y: number): Point => ({
  x: x / SOURCE_WIDTH * 100,
  y: y / SOURCE_HEIGHT * 100,
});

export const TOWN_PLACES: Record<PlaceId, Point> = {
  school: sourcePoint(836, 218),
  home: sourcePoint(285, 316),
  market: sourcePoint(313, 672),
  clothes: sourcePoint(1398, 282),
  bank: sourcePoint(1392, 506),
  cinema: sourcePoint(1404, 767),
};

const places = TOWN_PLACES;

// Cars stop on the painted pavement, never on a doorstep or staircase. The
// walking interaction radius still lets the passenger enter the destination.
export const TOWN_RIDE_STOPS: Record<PlaceId, Point> = {
  school: sourcePoint(835, 250),
  home: sourcePoint(410, 369),
  market: sourcePoint(410, 686),
  clothes: sourcePoint(1300, 320),
  bank: sourcePoint(1270, 550),
  cinema: sourcePoint(1300, 810),
};

const rideStops = TOWN_RIDE_STOPS;

// Labels remain visually above each facade even though navigation targets the
// actual doorstep/ground plane farther down the illustration.
export const TOWN_LABEL_ANCHORS: Record<PlaceId, Point> = {
  school: sourcePoint(836, 95),
  home: sourcePoint(270, 184),
  market: sourcePoint(265, 510),
  clothes: sourcePoint(1398, 132),
  bank: sourcePoint(1392, 382),
  cinema: sourcePoint(1424, 615),
};

const labelAnchors = TOWN_LABEL_ANCHORS;
const sourcePolygon = (points: Array<[number, number]>): Point[] => points.map(([x, y]) => sourcePoint(x, y));

// Tight silhouettes measured from the source painting. The old 16% square
// buttons overlapped neighbouring buildings (most visibly the clothes shop
// over the bank roof), so a click could select the wrong destination.
export const TOWN_BUILDING_POLYGONS: Record<PlaceId, Point[]> = {
  school: sourcePolygon([[570, 226], [570, 66], [685, 62], [690, 32], [836, 4], [980, 33], [985, 62], [1102, 66], [1102, 226]]),
  home: sourcePolygon([[82, 335], [82, 218], [128, 218], [157, 175], [268, 144], [356, 190], [356, 335]]),
  market: sourcePolygon([[28, 716], [28, 502], [112, 482], [235, 446], [389, 470], [494, 515], [494, 716]]),
  clothes: sourcePolygon([[1234, 306], [1234, 148], [1284, 148], [1295, 115], [1397, 82], [1498, 113], [1512, 148], [1589, 148], [1589, 306]]),
  bank: sourcePolygon([[1234, 553], [1234, 382], [1280, 382], [1280, 355], [1392, 320], [1504, 355], [1504, 381], [1599, 381], [1599, 553]]),
  cinema: sourcePolygon([[1234, 817], [1234, 630], [1290, 620], [1320, 576], [1420, 559], [1515, 580], [1540, 625], [1650, 641], [1650, 817]]),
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
let persistedPosition: Point = { x: 50, y: 68 };
let hasPersistedPosition = false;

const nodes: Record<string, Point> = {
  spawn: sourcePoint(818, 941),
  southFar: sourcePoint(808, 850),
  south: sourcePoint(808, 760),
  southNear: sourcePoint(813, 680),
  lower: sourcePoint(821, 616),
  ringSouth: sourcePoint(827, 558),
  ringSouthWest: sourcePoint(790, 526),
  ringLowerWest: sourcePoint(700, 499),
  ringWestSouth: sourcePoint(620, 455),
  ringWest: sourcePoint(583, 400),
  ringWestNorth: sourcePoint(603, 347),
  ringNorthWest: sourcePoint(690, 309),
  ringNorthWestCurve: sourcePoint(758, 296),
  ringNorth: sourcePoint(833, 290),
  ringNorthEast: sourcePoint(955, 306),
  ringEastNorth: sourcePoint(1046, 342),
  ringEast: sourcePoint(1081, 394),
  ringEastSouth: sourcePoint(1058, 449),
  ringLowerEast: sourcePoint(994, 494),
  ringSouthEast: sourcePoint(906, 526),
  schoolApproach: sourcePoint(835, 250),
  homeFork: sourcePoint(520, 380),
  homeJoin: sourcePoint(565, 375),
  homeBend: sourcePoint(438, 377),
  homeApproach: sourcePoint(360, 354),
  clothesFork: sourcePoint(1120, 380),
  clothesBend: sourcePoint(1195, 365),
  clothesCurve: sourcePoint(1255, 354),
  clothesJoin: sourcePoint(1285, 335),
  clothesApproach: sourcePoint(1300, 320),
  marketFork: sourcePoint(700, 620),
  marketBend: sourcePoint(596, 646),
  marketApproach: sourcePoint(504, 682),
  marketPlaza: sourcePoint(410, 686),
  bankFork: sourcePoint(925, 623),
  bankBend: sourcePoint(1038, 605),
  bankApproach: sourcePoint(1155, 594),
  bankCurve: sourcePoint(1215, 575),
  bankPlaza: sourcePoint(1270, 550),
  bankDoorCurve: sourcePoint(1335, 530),
  cinemaFork: sourcePoint(900, 662),
  cinemaBend: sourcePoint(948, 703),
  cinemaApproach: sourcePoint(1033, 750),
  cinemaCurve: sourcePoint(1129, 785),
  cinemaOuterCurve: sourcePoint(1220, 810),
  cinemaPlaza: sourcePoint(1300, 810),
  school: places.school,
  home: places.home,
  market: places.market,
  clothes: places.clothes,
  bank: places.bank,
  cinema: places.cinema,
};

// The driver's last road position outlives the frequently remounted world.
// On the first visit the car is already parked on the western road branch.
let persistedCarPosition: Point = {...nodes.homeFork};
let persistedCarProvider: RideProvider = "bolt";

const edges: Array<[string, string]> = [
  ["spawn", "southFar"],
  ["southFar", "south"],
  ["south", "southNear"],
  ["southNear", "lower"],
  ["lower", "ringSouth"],
  ["ringSouth", "ringSouthWest"],
  ["ringSouthWest", "ringLowerWest"],
  ["ringLowerWest", "ringWestSouth"],
  ["ringWestSouth", "ringWest"],
  ["ringWest", "ringWestNorth"],
  ["ringWestNorth", "ringNorthWest"],
  ["ringNorthWest", "ringNorthWestCurve"],
  ["ringNorthWestCurve", "ringNorth"],
  ["ringNorth", "ringNorthEast"],
  ["ringNorthEast", "ringEastNorth"],
  ["ringEastNorth", "ringEast"],
  ["ringEast", "ringEastSouth"],
  ["ringEastSouth", "ringLowerEast"],
  ["ringLowerEast", "ringSouthEast"],
  ["ringSouthEast", "ringSouth"],
  ["ringNorth", "schoolApproach"],
  ["schoolApproach", "school"],
  ["ringWestNorth", "homeJoin"],
  ["homeJoin", "homeFork"],
  ["homeFork", "homeBend"],
  ["homeBend", "homeApproach"],
  ["homeApproach", "home"],
  ["ringEast", "clothesFork"],
  ["clothesFork", "clothesBend"],
  ["clothesBend", "clothesCurve"],
  ["clothesCurve", "clothesJoin"],
  ["clothesJoin", "clothesApproach"],
  ["clothesApproach", "clothes"],
  ["lower", "marketFork"],
  ["marketFork", "marketBend"],
  ["marketBend", "marketApproach"],
  ["marketApproach", "marketPlaza"],
  ["marketPlaza", "market"],
  ["lower", "bankFork"],
  ["bankFork", "bankBend"],
  ["bankBend", "bankApproach"],
  ["bankApproach", "bankCurve"],
  ["bankCurve", "bankPlaza"],
  ["bankPlaza", "bankDoorCurve"],
  ["bankDoorCurve", "bank"],
  ["lower", "cinemaFork"],
  ["cinemaFork", "cinemaBend"],
  ["cinemaBend", "cinemaApproach"],
  ["cinemaApproach", "cinemaCurve"],
  ["cinemaCurve", "cinemaOuterCurve"],
  ["cinemaOuterCurve", "cinemaPlaza"],
  ["cinemaPlaza", "cinema"],
];

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (value: number, min = 0, max = 100) => Math.max(min, Math.min(max, value));

export function rideTravelDuration(routeLengthPixels: number, reducedMotion: boolean) {
  if (reducedMotion || routeLengthPixels <= 0) return 0;
  return clamp(routeLengthPixels / RIDE_SPEED_PX * 1000, 2000, 10000);
}

export function ridePhaseDurations(pickupPixels: number, drivingPixels: number, reducedMotion: boolean) {
  if (reducedMotion) return {pickup: 0, boarding: 0, driving: 0};
  const totalPixels = Math.max(0, pickupPixels) + Math.max(0, drivingPixels);
  if (!totalPixels) return {pickup: 0, boarding: BOARDING_DURATION_MS, driving: 0};
  const movingBudget = clamp(totalPixels / RIDE_SPEED_PX * 1000, 1600, 9500);
  const pickup = Math.max(0, pickupPixels) / totalPixels * movingBudget;
  return {
    pickup: Math.round(pickup),
    boarding: BOARDING_DURATION_MS,
    driving: Math.round(movingBudget - pickup),
  };
}

export function rideSpriteForDelta(delta: Point) {
  const towardViewer = delta.y >= 0;
  const towardRight = delta.x >= 0;
  return {
    column: towardRight ? 0 : 1,
    row: towardViewer ? 0 : 1,
  };
}

export function joystickKnobTransform(offset: Point) {
  if (!offset.x && !offset.y) return "translate(-50%, -50%)";
  return `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`;
}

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

// Cars may use the road graph but never its short terminal spurs onto stairs
// and doorsteps. A passenger already at a facade walks to that building's
// known pavement stop; elsewhere pickup is projected onto a driveable street.
export function ridePickupPoint(point: Point): Point {
  const entrance = (Object.entries(places) as Array<[PlaceId, Point]>)
    .find(([, door]) => distance(point, door) <= INTERACT_RADIUS);
  if (entrance) return {...rideStops[entrance[0]]};

  const terminalNodes = new Set<PlaceId>(Object.keys(places) as PlaceId[]);
  let best = {point: {...nodes.spawn}, distance: Number.POSITIVE_INFINITY};
  for (const edge of edges) {
    if (terminalNodes.has(edge[0] as PlaceId) || terminalNodes.has(edge[1] as PlaceId)) continue;
    const projected = projectionOnSegment(point, nodes[edge[0]], nodes[edge[1]]);
    const candidateDistance = distance(point, projected);
    if (candidateDistance < best.distance) best = {point: projected, distance: candidateDistance};
  }
  return best.point;
}

function constrainedPoint(point: Point): Point {
  const bounded = { x: clamp(point.x), y: clamp(point.y) };
  // Automatic routes join the road centreline; manual movement has its own corridor.
  return nearestPathPoint(bounded).point;
}

type StageSize = { width: number; height: number };

const metricDelta = (from: Point, to: Point, stage: StageSize): Point => ({
  x: (to.x - from.x) * stage.width / 100,
  y: (to.y - from.y) * stage.height / 100,
});

const metricLength = (from: Point, to: Point, stage: StageSize) => {
  const delta = metricDelta(from, to, stage);
  return Math.hypot(delta.x, delta.y);
};

function projectionOnSegmentMetric(point: Point, a: Point, b: Point, stage: StageSize): Point {
  const segment = metricDelta(a, b, stage);
  const offset = metricDelta(a, point, stage);
  const lengthSquared = segment.x * segment.x + segment.y * segment.y;
  const t = lengthSquared
    ? clamp((offset.x * segment.x + offset.y * segment.y) / lengthSquared, 0, 1)
    : 0;
  return {x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t};
}

function nearestRoadPointMetric(point: Point, stage: StageSize) {
  let best = {point: nodes.spawn, distance: Number.POSITIVE_INFINITY, edge: edges[0]};
  for (const edge of edges) {
    const [from, to] = edge;
    const projected = projectionOnSegmentMetric(point, nodes[from], nodes[to], stage);
    const candidateDistance = metricLength(point, projected, stage);
    if (candidateDistance < best.distance) best = {point: projected, distance: candidateDistance, edge};
  }
  return best;
}

// Surveyed from the visible paving, not inferred from navigation nodes.
const WALKABLE_APRONS = [
  sourcePolygon([[222,343],[275,334],[340,331],[396,343],[414,356],[425,374],[360,383],[280,374],[226,361]]),
  sourcePolygon([[1245,295],[1365,292],[1398,282],[1460,295],[1550,302],[1540,319],[1460,320],[1400,315],[1350,324],[1300,342],[1265,365],[1220,378],[1215,361],[1258,341],[1274,325],[1276,315],[1245,305]]),
];
function polygonContains(point:Point,polygon:Point[]){
  let inside=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const a=polygon[i],b=polygon[j];
    if((a.y>point.y)!==(b.y>point.y)&&point.x<(b.x-a.x)*(point.y-a.y)/(b.y-a.y)+a.x)inside=!inside;
  }
  return inside;
}
function roadHalfWidth(edge:[string,string]){
  if(edge.some(node=>node.startsWith('home')))return 20;
  if(edge.some(node=>node.startsWith('clothes')))return 22;
  if(edge.some(node=>node.startsWith('cinema')))return 24;
  if(edge.some(node=>node.startsWith('bank')))return 24;
  return 32;
}
function blockedByFacade(point:Point){
  const base:Record<PlaceId,number>={home:335,school:230,market:678,clothes:290,bank:530,cinema:790};
  for(const place of Object.keys(places) as PlaceId[]){
    if(!polygonContains(point,TOWN_BUILDING_POLYGONS[place]))continue;
    const x=point.x*SOURCE_WIDTH/100,y=point.y*SOURCE_HEIGHT/100,door=places[place];
    const stepWidth=place==='bank'||place==='cinema'?55:38;
    const onSteps=Math.abs(x-door.x*SOURCE_WIDTH/100)<=stepWidth&&y>=door.y*SOURCE_HEIGHT/100-.01;
    if(y<base[place]&&!onSteps)return true;
  }
  return false;
}
export function isTownWalkable(point:Point,stage:StageSize={width:SOURCE_WIDTH,height:SOURCE_HEIGHT}){
  if(blockedByFacade(point))return false;
  if(WALKABLE_APRONS.some(polygon=>polygonContains(point,polygon)))return true;
  const scale=Math.min(stage.width/SOURCE_WIDTH,stage.height/SOURCE_HEIGHT);
  return edges.some(edge=>{
    const projected=projectionOnSegmentMetric(point,nodes[edge[0]],nodes[edge[1]],stage);
    return metricLength(point,projected,stage)<= (roadHalfWidth(edge)+.001)*scale;
  });
}
export function preserveRoadCorridorPosition(point: Point): Point {
  const bounded = { x: clamp(point.x), y: clamp(point.y) };
  if(isTownWalkable(bounded))return bounded;
  const sourceStage={width:SOURCE_WIDTH,height:SOURCE_HEIGHT};
  let best={point:{...nodes.spawn},distance:Number.POSITIVE_INFINITY};
  const consider=(candidate:Point)=>{if(!isTownWalkable(candidate))return;const d=metricLength(bounded,candidate,sourceStage);if(d<best.distance)best={point:candidate,distance:d};};
  for(const [from,to] of edges){
    const a=nodes[from],b=nodes[to];
    const projected=projectionOnSegmentMetric(bounded,a,b,sourceStage);
    if(isTownWalkable(projected)){consider(projected);continue;}
    // Click silhouettes can cover a short part of an entrance spur. Recover
    // to legal paving rather than stranding a previous position in a facade.
    const count=Math.max(1,Math.ceil(metricLength(a,b,sourceStage)/4));
    for(let i=0;i<=count;i++)consider({x:a.x+(b.x-a.x)*i/count,y:a.y+(b.y-a.y)*i/count});
  }
  return best.point;
}

/**
 * Manual controls move freely inside the painted road corridor. The automatic
 * building route still follows the centreline graph, but keyboard/joystick
 * input is never reinterpreted as a different axis at bends or junctions.
 */
export function moveAlongStreet(
  start: Point,
  input: Point,
  travelPixels: number,
  stage: StageSize,
): Point {
  const boundedStart = {x: clamp(start.x), y: clamp(start.y)};
  if (!stage.width || !stage.height || travelPixels <= 0) return boundedStart;
  const inputMagnitude = Math.hypot(input.x, input.y);
  if (!inputMagnitude) return boundedStart;

  const scale = Math.min(stage.width / SOURCE_WIDTH, stage.height / SOURCE_HEIGHT);
  const current = isTownWalkable(boundedStart,stage) ? boundedStart : preserveRoadCorridorPosition(boundedStart);
  const desired = {x: input.x / inputMagnitude, y: input.y / inputMagnitude};
  const target = {
    x: clamp(current.x + desired.x * travelPixels / stage.width * 100),
    y: clamp(current.y + desired.y * travelPixels / stage.height * 100),
  };
  if (isTownWalkable(target,stage)) return target;

  // Find the road edge along the requested vector. This cannot reverse an
  // axis, jump to a neighbouring branch, or travel farther than this frame.
  let inside = 0;
  let outside = 1;
  for (let iteration = 0; iteration < 14; iteration += 1) {
    const progress = (inside + outside) / 2;
    const candidate = {
      x: current.x + (target.x - current.x) * progress,
      y: current.y + (target.y - current.y) * progress,
    };
    if (isTownWalkable(candidate,stage)) inside = progress;
    else outside = progress;
  }
  const collision = {
    x: current.x + (target.x - current.x) * inside,
    y: current.y + (target.y - current.y) * inside,
  };

  // Preserve the component that still points along the kerb. This is ordinary
  // collision sliding: it cannot reverse input, jump branches or add distance.
  const nearest = nearestRoadPointMetric(collision, stage);
  const [edgeFrom, edgeTo] = nearest.edge;
  let tangentMetric = metricDelta(nodes[edgeFrom], nodes[edgeTo], stage);
  // On a plaza, slide along its physical boundary rather than a distant route.
  let boundaryDistance=2*scale;
  for(const polygon of [...WALKABLE_APRONS,...Object.values(TOWN_BUILDING_POLYGONS)]){
    for(let i=0;i<polygon.length;i++){
      const a=polygon[i],b=polygon[(i+1)%polygon.length];
      const projected=projectionOnSegmentMetric(collision,a,b,stage);
      const candidateDistance=metricLength(collision,projected,stage);
      if(candidateDistance<boundaryDistance){boundaryDistance=candidateDistance;tangentMetric=metricDelta(a,b,stage);}
    }
  }
  const tangentLength = Math.hypot(tangentMetric.x, tangentMetric.y);
  if (!tangentLength) return collision;
  let tangent = {x: tangentMetric.x / tangentLength, y: tangentMetric.y / tangentLength};
  let along = desired.x * tangent.x + desired.y * tangent.y;
  if (along < 0) {
    tangent = {x: -tangent.x, y: -tangent.y};
    along = -along;
  }
  if (along <= 0.01) return collision;
  const slidePixels = travelPixels * (1 - inside) * along;
  const slideTarget = {
    x: clamp(collision.x + tangent.x * slidePixels / stage.width * 100),
    y: clamp(collision.y + tangent.y * slidePixels / stage.height * 100),
  };
  if (isTownWalkable(slideTarget,stage)) return slideTarget;

  let slideInside = 0;
  let slideOutside = 1;
  for (let iteration = 0; iteration < 12; iteration += 1) {
    const progress = (slideInside + slideOutside) / 2;
    const candidate = {
      x: collision.x + (slideTarget.x - collision.x) * progress,
      y: collision.y + (slideTarget.y - collision.y) * progress,
    };
    if (isTownWalkable(candidate,stage)) slideInside = progress;
    else slideOutside = progress;
  }
  return {
    x: collision.x + (slideTarget.x - collision.x) * slideInside,
    y: collision.y + (slideTarget.y - collision.y) * slideInside,
  };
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

export function mountWorld(root: HTMLElement, options: WorldOptions): WorldController {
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
  const carAudio = getSharedRideAudio();
  const joystick = root.querySelector<HTMLElement>("#joystick");
  const knob = joystick?.querySelector<HTMLElement>(".joystick-knob");
  const interact = root.querySelector<HTMLButtonElement>("#interact-nearby");
  const hotspots = [...root.querySelectorAll<HTMLButtonElement>(".world-hotspot[data-place]")];
  const buildingEntries = [...root.querySelectorAll<HTMLButtonElement>(".building-entry[data-place]")];
  const background = stage.querySelector<HTMLImageElement>(".world-image");
  const walkCycle = hero.querySelector<SVGSVGElement>(".painted-avatar__world");
  const car = document.createElement("div");
  car.className = "ride-car";
  car.setAttribute("aria-hidden", "true");
  car.dataset.active = "true";
  car.dataset.phase = "parked";
  car.dataset.provider = persistedCarProvider;
  stage.append(car);
  hero.style.visibility = "";
  hero.classList.remove("is-boarding-ride");
  root.classList.remove("is-ride-active", "is-ride-boarding");

  if (hero instanceof HTMLImageElement && options.heroUrl) {
    hero.src = options.heroUrl;
    hero.draggable = false;
  }
  if (background) background.draggable = false;

  if (!hasPersistedPosition && options.initialPlace) {
    persistedPosition = {...places[options.initialPlace]};
    hasPersistedPosition = true;
  }
  let position = preserveRoadCorridorPosition(persistedPosition);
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
  let riding = false;
  let cameraFocus: Point | null = null;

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
    for (const hotspot of hotspots) {
      const place = hotspot.dataset.place as PlaceId;
      if (!(place in places)) continue;
      const anchor = labelAnchors[place];
      hotspot.style.left = `${anchor.x}%`;
      hotspot.style.top = `${anchor.y}%`;
      hotspot.style.pointerEvents = "none";
      const near = renderDistance(position, places[place]) <= Math.max(210, stageSize.width * 0.25);
      hotspot.hidden = !near;
      hotspot.disabled = true;
      hotspot.style.display = near ? "" : "none";
      hotspot.setAttribute("aria-hidden", "true");
      hotspot.tabIndex = -1;
    }

    for (const entry of buildingEntries) {
      const place = entry.dataset.place as PlaceId;
      if (!(place in places)) continue;
      const polygon = TOWN_BUILDING_POLYGONS[place];
      const xs = polygon.map((point) => point.x);
      const ys = polygon.map((point) => point.y);
      const left = Math.min(...xs);
      const top = Math.min(...ys);
      const width = Math.max(...xs) - left;
      const height = Math.max(...ys) - top;
      entry.style.left = `${left}%`;
      entry.style.top = `${top}%`;
      entry.style.width = `${width}%`;
      entry.style.height = `${height}%`;
      entry.style.minWidth = "0";
      entry.style.minHeight = "0";
      entry.style.transform = "none";
      entry.style.clipPath = `polygon(${polygon.map((point) => (
        `${((point.x - left) / width * 100).toFixed(2)}% ${((point.y - top) / height * 100).toFixed(2)}%`
      )).join(", ")})`;
      entry.style.background = "transparent";
    }
  };

  const updateCamera = () => {
    if (!stageSize.width || !stageSize.height) return;
    const viewportRect = viewport.getBoundingClientRect();
    const canPanX = stageSize.width > viewportRect.width + 0.5;
    const canPanY = stageSize.height > viewportRect.height + 0.5;
    const focus = cameraFocus ?? position;
    const offsetX = canPanX
      ? clamp(viewportRect.width * 0.5 - stageSize.width * focus.x / 100, viewportRect.width - stageSize.width, 0)
      : 0;
    // On short laptop/phone landscapes the character's feet sit lower than
    // centre, leaving useful headroom for the destination ahead.
    const offsetY = canPanY
      ? clamp(viewportRect.height * 0.7 - stageSize.height * focus.y / 100, viewportRect.height - stageSize.height, 0)
      : 0;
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
    hasPersistedPosition = true;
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

  const placeCar = (point: Point, delta: Point = {x: 1, y: 1}) => {
    const sprite = rideSpriteForDelta(delta);
    persistedCarPosition = {x: clamp(point.x), y: clamp(point.y)};
    car.style.left = `${persistedCarPosition.x.toFixed(3)}%`;
    car.style.top = `${persistedCarPosition.y.toFixed(3)}%`;
    car.style.setProperty("--ride-car-column", String(sprite.column));
    car.style.setProperty("--ride-car-row", String(sprite.row));
    car.style.setProperty("--ride-car-depth", clamp(0.7 + persistedCarPosition.y * 0.004, 0.78, 1.08).toFixed(3));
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
    const available = Boolean(!riding && nearby && nearby.distance <= INTERACT_RADIUS);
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

  const fitStage = () => {
    const rect = viewport.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const shortLandscape = rect.width > rect.height && rect.height <= 500;
    const scale = shortLandscape
      ? Math.max(rect.width / SOURCE_WIDTH, rect.height / SOURCE_HEIGHT)
      : Math.min(rect.width / SOURCE_WIDTH, rect.height / SOURCE_HEIGHT);
    const width = SOURCE_WIDTH * scale;
    const height = SOURCE_HEIGHT * scale;
    stageSize = { width, height };
    stage.style.width = `${width}px`;
    stage.style.height = `${height}px`;
    stage.style.left = shortLandscape ? "0px" : `${(rect.width - width) / 2}px`;
    stage.style.top = shortLandscape ? "0px" : `${(rect.height - height) / 2}px`;
    updateCamera();
  };

  const resizeObserver = new ResizeObserver(fitStage);
  resizeObserver.observe(viewport);
  fitStage();
  hero.dataset.facing = "right";
  setWalkFrame(0);
  setPosition(position);
  placeCar(persistedCarPosition);

  for (const target of buildingEntries) {
    target.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const place = target.dataset.place as PlaceId;
      if (!riding && place in places) options.onRequestRide?.(place);
    }, { signal });
  }
  updateHotspotPlacement();

  interact?.addEventListener("click", () => {
    const nearby = nearestPlace();
    if (!riding && nearby && nearby.distance <= INTERACT_RADIUS) options.onEnter(nearby.id);
  }, { signal });

  const keyboardEligible = () => {
    if (riding) return false;
    if (document.querySelector('[role="dialog"][aria-modal="true"], .modal-backdrop:not(.phone-overlay)')) return false;
    if (root.closest("[inert]") || viewport.closest("[inert]")) return false;
    const active = document.activeElement;
    if (!(active instanceof HTMLElement)) return true;
    return !active.matches("input, textarea, select, [contenteditable]:not([contenteditable='false'])")
      && !active.closest("input, textarea, select, [contenteditable]:not([contenteditable='false'])");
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
    if (!keyboardEligible() && !joystickVector.x && !joystickVector.y) {
      keys.clear();
    }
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
    if (delta) setPosition(moveAlongStreet(position, vector, MOVE_SPEED_PX * delta, stageSize));
    continuousFrame = requestAnimationFrame(continuousStep);
  };

  const startContinuous = () => {
    if (riding || continuousFrame) return;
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
      knob.style.transform = joystickKnobTransform({x, y});
      joystickVector = { x: x / radius, y: y / radius };
      startContinuous();
    };
    const endJoystick = (event: PointerEvent) => {
      if (event.pointerId !== joystickPointer) return;
      joystickPointer = null;
      joystickVector = { x: 0, y: 0 };
      knob.style.transform = joystickKnobTransform({x: 0, y: 0});
    };
    joystick.addEventListener("pointerdown", (event) => {
      if (riding) return;
      joystickPointer = event.pointerId;
      joystick.setPointerCapture(event.pointerId);
      updateJoystick(event);
    }, { signal });
    joystick.addEventListener("pointermove", updateJoystick, { signal });
    joystick.addEventListener("pointerup", endJoystick, { signal });
    joystick.addEventListener("pointercancel", endJoystick, { signal });
  }

  window.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || !keyboardEligible()) return;
    const key = event.key.toLowerCase();
    if (key === "enter") {
      const active = document.activeElement;
      // Keep native keyboard activation for the HUD and dialog buttons.
      if (active instanceof HTMLElement && active.closest("button, a, [role='button']")) return;
    }
    if (key === "enter" || key === "e") {
      const nearby = nearestPlace();
      if (nearby && nearby.distance <= INTERACT_RADIUS) {
        event.preventDefault();
        options.onEnter(nearby.id);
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

  const releaseControls = () => {
    keys.clear();
    joystickVector = { x: 0, y: 0 };
    joystickPointer = null;
    if (knob) knob.style.transform = joystickKnobTransform({x: 0, y: 0});
    cancelAnimationFrame(continuousFrame);
    continuousFrame = 0;
    continuousLast = 0;
    movementNotified = false;
    hero.classList.remove("is-walking");
    setWalkFrame(0);
  };

  window.addEventListener("blur", releaseControls, { signal });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) releaseControls();
  }, { signal });

  const finishRide = (place: PlaceId, onArrive?: () => void) => {
    if (options.carSound !== false) carAudio.phase("arrival");
    placeCar(rideStops[place]);
    // Leave the passenger at the entrance, clear of the parked car sprite.
    setPosition(places[place]);
    car.dataset.phase = "parked";
    hero.style.visibility = "";
    hero.classList.remove("is-boarding-ride");
    cameraFocus = null;
    root.classList.remove("is-ride-active");
    root.classList.remove("is-ride-boarding");
    updateCamera();
    updateNearby();
    const completeArrival = () => {
      enterTimer = 0;
      riding = false;
      movementNotified = false;
      updateNearby();
      onArrive?.();
    };
    const arrivalDelay = rideArrivalDelay(options.carSound !== false, options.reducedMotion);
    if (arrivalDelay) enterTimer = window.setTimeout(completeArrival, arrivalDelay);
    else completeArrival();
  };

  const rideTo = (place: PlaceId, provider: RideProvider, onArrive: () => void) => {
    if (riding || !(place in places)) return;
    if (options.carSound !== false) carAudio.start();
    releaseControls();
    stopRoute();
    riding = true;
    notifyMovement();
    root.classList.add("is-ride-active");
    car.dataset.phase = "pickup";
    car.dataset.provider = provider;
    persistedCarProvider = provider;

    const passengerPosition = {...position};
    const pickupPosition = ridePickupPoint(passengerPosition);
    const pickupRoute = routeBetween(persistedCarPosition, pickupPosition);
    const drivingRoute = routeBetween(pickupPosition, rideStops[place]);
    const routeMetrics = (route: Point[]) => {
      const segments = route.slice(1).map((point, index) => renderDistance(route[index], point));
      return {segments, total: segments.reduce((sum, length) => sum + length, 0)};
    };
    const pickupMetrics = routeMetrics(pickupRoute);
    const drivingMetrics = routeMetrics(drivingRoute);
    const durations = ridePhaseDurations(pickupMetrics.total, drivingMetrics.total, options.reducedMotion);

    const animateRoute = (
      route: Point[],
      metrics: {segments: number[]; total: number},
      duration: number,
      movePassenger: boolean,
      done: () => void,
    ) => {
      const finalPoint = route.at(-1) ?? persistedCarPosition;
      if (!metrics.total || duration <= 0) {
        const previous = route.at(-2) ?? finalPoint;
        const delta = {x: finalPoint.x - previous.x, y: finalPoint.y - previous.y};
        placeCar(finalPoint, delta);
        if (movePassenger) setPosition(finalPoint);
        done();
        return;
      }

      const started = performance.now();
      const frame = (now: number) => {
        const travelled = metrics.total * clamp((now - started) / duration, 0, 1);
        let accumulated = 0;
        for (let index = 0; index < metrics.segments.length; index += 1) {
          const segment = metrics.segments[index];
          if (travelled <= accumulated + segment || index === metrics.segments.length - 1) {
            const progress = segment ? clamp((travelled - accumulated) / segment, 0, 1) : 1;
            const from = route[index];
            const to = route[index + 1];
            const next = {x: from.x + (to.x - from.x) * progress, y: from.y + (to.y - from.y) * progress};
            placeCar(next, {x: to.x - from.x, y: to.y - from.y});
            if (movePassenger) setPosition(next);
            else {
              cameraFocus = next;
              updateCamera();
            }
            break;
          }
          accumulated += segment;
        }
        if (now - started < duration) animationFrame = requestAnimationFrame(frame);
        else {
          animationFrame = 0;
          done();
        }
      };
      animationFrame = requestAnimationFrame(frame);
    };

    const beginDriving = () => {
      if (options.carSound !== false) carAudio.phase("driving");
      hero.style.visibility = "hidden";
      hero.classList.remove("is-boarding-ride");
      root.classList.remove("is-ride-boarding");
      car.dataset.phase = "driving";
      cameraFocus = null;
      animateRoute(drivingRoute, drivingMetrics, durations.driving, true, () => finishRide(place, onArrive));
    };

    const beginBoarding = () => {
      if (options.carSound !== false) carAudio.phase("boarding");
      placeCar(pickupPosition);
      cameraFocus = pickupPosition;
      updateCamera();
      car.dataset.phase = "boarding";
      root.classList.add("is-ride-boarding");
      hero.classList.add("is-boarding-ride");
      if (!durations.boarding) {
        setPosition(pickupPosition);
        beginDriving();
        return;
      }

      // The passenger visibly walks from the entrance to the curb during the
      // existing boarding phase; no extra wait and no doorway teleport.
      const started = performance.now();
      hero.classList.add("is-walking");
      const approachCurb = (now: number) => {
        const progress = clamp((now - started) / durations.boarding, 0, 1);
        setPosition({
          x: passengerPosition.x + (pickupPosition.x - passengerPosition.x) * progress,
          y: passengerPosition.y + (pickupPosition.y - passengerPosition.y) * progress,
        });
        setWalkFrame(Math.floor((now - started) / WALK_FRAME_MS) % WALK_FRAME_COUNT);
        if (progress < 1) animationFrame = requestAnimationFrame(approachCurb);
        else {
          animationFrame = 0;
          hero.classList.remove("is-walking");
          setWalkFrame(0);
          beginDriving();
        }
      };
      animationFrame = requestAnimationFrame(approachCurb);
    };

    const initialDelta = pickupRoute[1]
      ? {x: pickupRoute[1].x - pickupRoute[0].x, y: pickupRoute[1].y - pickupRoute[0].y}
      : {x: 1, y: 1};
    placeCar(pickupRoute[0] ?? persistedCarPosition, initialDelta);
    cameraFocus = persistedCarPosition;
    updateCamera();
    animateRoute(pickupRoute, pickupMetrics, durations.pickup, false, beginBoarding);
  };

  const setPlace = (place: PlaceId) => {
    if (riding || !(place in places)) return;
    stopRoute();
    releaseControls();
    hero.style.visibility = "";
    setPosition(places[place]);
  };

  const canEnter = (place: PlaceId) => !riding && distance(position, places[place]) <= INTERACT_RADIUS;

  const cleanup = (() => {
    carAudio.stop(true);
    abort.abort();
    resizeObserver.disconnect();
    stopRoute();
    cancelAnimationFrame(continuousFrame);
    continuousFrame = 0;
    keys.clear();
    if (knob) knob.style.transform = joystickKnobTransform({x: 0, y: 0});
    setWalkFrame(0);
    hero.style.visibility = "";
    hero.classList.remove("is-boarding-ride");
    root.classList.remove("is-ride-active", "is-ride-boarding");
    car.remove();
  }) as WorldController;
  cleanup.rideTo = rideTo;
  cleanup.canEnter = canEnter;
  cleanup.setPlace = setPlace;
  return cleanup;
}
