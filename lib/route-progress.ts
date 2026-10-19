import type { Coordinate, DrivingRoute } from "./mapbox-directions";

/** Metres between two [longitude, latitude] points. */
export function metresBetween(a: Coordinate, b: Coordinate) {
  const rad = Math.PI / 180;
  const dLat = (b[1] - a[1]) * rad;
  const dLon = (b[0] - a[0]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(dLon / 2) ** 2;
  return 6_371_000 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

function nearestIndex(points: Coordinate[], target: Coordinate, from = 0) {
  let best = from;
  let bestDistance = Infinity;
  for (let index = from; index < points.length; index += 1) {
    const distance = metresBetween(points[index], target);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = index;
    }
  }
  return { index: best, distance: bestDistance };
}

export type RouteProgress = {
  /** The part of the route still ahead, starting at the driver. */
  remaining: Coordinate[];
  remainingMeters: number;
  remainingSeconds: number;
  /** The next turn, and how far along the road it is. */
  nextInstruction?: string;
  metresToNext?: number;
  /** True when the driver has wandered well off the drawn route and it should be fetched again. */
  offRoute: boolean;
};

/**
 * Where the driver is along the last fetched route: what is left to drive, the time left (scaled from
 * Mapbox's estimate) and the next turn. Lets the card update every few seconds without new requests.
 */
export function routeProgress(route: DrivingRoute, driver: Coordinate): RouteProgress {
  const points = route.coordinates;
  if (points.length < 2) {
    return { remaining: points, remainingMeters: route.distanceMeters, remainingSeconds: route.durationSeconds, offRoute: false };
  }
  const here = nearestIndex(points, driver);
  const remaining: Coordinate[] = [driver, ...points.slice(here.index + 1)];

  // Distance along the road from the driver to each later point.
  const along: number[] = new Array(points.length).fill(0);
  let total = metresBetween(driver, points[Math.min(here.index + 1, points.length - 1)]);
  along[Math.min(here.index + 1, points.length - 1)] = total;
  for (let index = here.index + 2; index < points.length; index += 1) {
    total += metresBetween(points[index - 1], points[index]);
    along[index] = total;
  }

  let nextInstruction: string | undefined;
  let metresToNext: number | undefined;
  for (const step of route.steps ?? []) {
    const at = nearestIndex(points, step.location).index;
    if (at > here.index) {
      nextInstruction = step.instruction;
      metresToNext = along[at];
      break;
    }
  }

  const share = route.distanceMeters > 0 ? Math.min(1, total / route.distanceMeters) : 1;
  return {
    remaining,
    remainingMeters: total,
    remainingSeconds: route.durationSeconds * share,
    nextInstruction,
    metresToNext,
    offRoute: here.distance > 60,
  };
}

export function formatMetres(metres: number) {
  if (metres < 1000) return `${Math.max(10, Math.round(metres / 10) * 10)} m`;
  return `${(metres / 1000).toFixed(1)} km`;
}
