import type { LatLng } from '../types';

const R = 6371008.8;
const toRad = (d: number) => (d * Math.PI) / 180;

export function haversine(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Projection d'un point sur un segment (approximation équirectangulaire, suffisante à l'échelle urbaine). */
function projectOnSegment(p: LatLng, a: LatLng, b: LatLng): { point: LatLng; t: number } {
  const k = Math.cos(toRad(p.latitude));
  const ax = a.longitude * k, ay = a.latitude;
  const bx = b.longitude * k, by = b.latitude;
  const px = p.longitude * k, py = p.latitude;
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  return { point: { latitude: ay + t * dy, longitude: (ax + t * dx) / k }, t };
}

export interface RouteProgress {
  /** Distance du point au tracé (m). */
  offRouteMeters: number;
  /** Distance restante le long du tracé (m). */
  remainingMeters: number;
  /** Distance déjà parcourue le long du tracé (m). */
  travelledMeters: number;
  segmentIndex: number;
  snapped: LatLng;
}

/** Localise la position sur l'itinéraire : écart au tracé et distance restante réelle. */
export function routeProgress(position: LatLng, line: LatLng[]): RouteProgress {
  if (line.length < 2) {
    return { offRouteMeters: 0, remainingMeters: 0, travelledMeters: 0, segmentIndex: 0, snapped: position };
  }
  const segLengths: number[] = [];
  let total = 0;
  for (let i = 0; i < line.length - 1; i++) {
    const l = haversine(line[i], line[i + 1]);
    segLengths.push(l);
    total += l;
  }
  let best = { dist: Infinity, index: 0, t: 0, point: line[0] };
  for (let i = 0; i < line.length - 1; i++) {
    const { point, t } = projectOnSegment(position, line[i], line[i + 1]);
    const d = haversine(position, point);
    if (d < best.dist) best = { dist: d, index: i, t, point };
  }
  let travelled = 0;
  for (let i = 0; i < best.index; i++) travelled += segLengths[i];
  travelled += segLengths[best.index] * best.t;
  return {
    offRouteMeters: best.dist,
    remainingMeters: Math.max(0, total - travelled),
    travelledMeters: travelled,
    segmentIndex: best.index,
    snapped: best.point,
  };
}

export function polylineLength(line: LatLng[]): number {
  let total = 0;
  for (let i = 0; i < line.length - 1; i++) total += haversine(line[i], line[i + 1]);
  return total;
}

/** Région de carte englobant un ensemble de points. */
export function regionFor(points: LatLng[], padding = 1.35) {
  const lats = points.map((p) => p.latitude);
  const lngs = points.map((p) => p.longitude);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max(0.01, (maxLat - minLat) * padding),
    longitudeDelta: Math.max(0.01, (maxLng - minLng) * padding),
  };
}
