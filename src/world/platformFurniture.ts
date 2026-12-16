/**
 * Station kit, the rest of the platform: benches back to back on the
 * centreline, light fittings under the canopy, railings across the platform
 * ends, and the track signs (番線表示) in front of the stairwells.
 */
import { Group, MeshStandardMaterial, type Matrix4 } from 'three';
import { boxAt, instancedBoxes } from './kitBoxes.ts';
import { BENCH_LENGTH_M, trackSignSpots } from './platformFurnitureLayout.ts';
import { platformEdges } from './platformEdges.ts';
import type { LineName, PlatformData, RouteData } from './routeData.ts';
import { canopyLayout, directionOf, ROOF_EAVE_HEIGHT_M, ROOF_RIDGE_HEIGHT_M, type CanopyLayout } from './stationLayout.ts';
import { LINE_GREEN } from './stationSign.ts';
import { PLATFORM_HEIGHT_M } from './trackConstants.ts';
import type { TrackPath } from './trackPath.ts';
import { createTrackSign, TRACK_SIGN_BOTTOM_M } from './trackSign.ts';

// PLACEHOLDER(platform-benches): seat height and depth, colours.
const SEAT_HEIGHT_M = 0.42;
const SEAT_DEPTH_M = 0.42;
const BACK_HEIGHT_M = 0.4;
// PLACEHOLDER(platform-lights): LED line fittings under the roof, one per bay and roof half.
const LIGHT_LENGTH_M = 4;
const LIGHT_EVERY_M = 5;
// PLACEHOLDER(platform-end-railing): railing across the platform ends.
const RAILING_HEIGHT_M = 1.2;
const RAILING_INSET_M = 0.3;

/** Height of the roof underside (above our rail) at a lateral offset under the canopy. */
export function roofUndersideAt(c: CanopyLayout, lateral: number): number {
  const edge = lateral >= c.centre ? c.left : c.right;
  const f = Math.min(1, Math.abs(lateral - c.centre) / Math.abs(edge - c.centre));
  return PLATFORM_HEIGHT_M + ROOF_RIDGE_HEIGHT_M + (ROOF_EAVE_HEIGHT_M - ROOF_RIDGE_HEIGHT_M) * f;
}

interface Parts {
  seat: Matrix4[];
  frame: Matrix4[];
  light: Matrix4[];
}

function addBenches(path: TrackPath, c: CanopyLayout, out: Parts) {
  const y = PLATFORM_HEIGHT_M;
  for (const s of c.benches) {
    for (const side of [1, -1]) {
      const back = c.centre + side * 0.08;
      out.seat.push(boxAt(path, s, back + side * SEAT_DEPTH_M / 2, y + SEAT_HEIGHT_M - 0.03, [SEAT_DEPTH_M, 0.06, BENCH_LENGTH_M]));
      out.seat.push(boxAt(path, s, back + side * 0.03, y + SEAT_HEIGHT_M + BACK_HEIGHT_M / 2, [0.05, BACK_HEIGHT_M, BENCH_LENGTH_M]));
    }
    for (const ds of [-BENCH_LENGTH_M * 0.35, BENCH_LENGTH_M * 0.35]) {
      out.frame.push(boxAt(path, s + ds, c.centre, y + (SEAT_HEIGHT_M - 0.06) / 2, [0.9, SEAT_HEIGHT_M - 0.06, 0.06]));
    }
  }
}

function addLights(path: TrackPath, c: CanopyLayout, out: Parts) {
  for (const edge of [c.left, c.right]) {
    const lateral = (c.centre * 2 + edge) / 3;
    const y = roofUndersideAt(c, lateral) - 0.08;
    for (let s = c.s0 + LIGHT_EVERY_M / 2; s + LIGHT_LENGTH_M / 2 < c.s1; s += LIGHT_EVERY_M) {
      out.light.push(boxAt(path, s, lateral, y, [0.12, 0.05, LIGHT_LENGTH_M]));
    }
  }
}

function addEndRailings(path: TrackPath, p: PlatformData, out: Parts) {
  const width = p.left - p.right - 2 * RAILING_INSET_M;
  const centre = (p.left + p.right) / 2;
  const y = PLATFORM_HEIGHT_M;
  for (const s of [p.s0 + 0.3, p.s1 - 0.3]) {
    for (const h of [RAILING_HEIGHT_M, RAILING_HEIGHT_M * 0.5, 0.12]) out.frame.push(boxAt(path, s, centre, y + h, [width, 0.05, 0.05]));
    const posts = Math.ceil(width / 1.5);
    for (let i = 0; i <= posts; i++) {
      out.frame.push(boxAt(path, s, centre - width / 2 + (width * i) / posts, y + RAILING_HEIGHT_M / 2, [0.06, RAILING_HEIGHT_M, 0.06]));
    }
  }
}

export function createPlatformFurniture(route: RouteData, path: TrackPath): Group {
  const group = new Group();
  group.name = 'platform-furniture';
  const parts: Parts = { seat: [], frame: [], light: [] };
  for (const p of route.platforms) {
    const c = canopyLayout(p);
    addBenches(path, c, parts);
    addLights(path, c, parts);
    addEndRailings(path, p, parts);
  }
  group.add(
    instancedBoxes(parts.seat, new MeshStandardMaterial({ color: 0x3b6aa0, roughness: 0.5 })),
    instancedBoxes(parts.frame, new MeshStandardMaterial({ color: 0x8d9296, roughness: 0.4, metalness: 0.6 })),
    instancedBoxes(parts.light, new MeshStandardMaterial({ color: 0xffffff, emissive: 0xf4f8ff, emissiveIntensity: 1.6 })),
  );

  // Track signs: one per served edge in front of each stairwell.
  const yamanote: LineName = { nameJa: route.line.nameJa, nameEn: route.line.nameEn, colour: LINE_GREEN };
  const edges = platformEdges(route).filter((e) => e.served);
  for (const p of route.platforms) {
    const c = canopyLayout(p);
    const station = route.stations.findIndex((st) => st.id === p.station);
    const numbers = p.tracks.split(';');
    for (const spot of trackSignSpots(p)) {
      const edge = edges.find((e) => e.platform === p && e.side === spot.side);
      if (!edge) continue;
      const line = edge.yamanote ? yamanote : route.parallelLine;
      if (!line) continue;
      const track = numbers[spot.side === 1 ? 0 : numbers.length - 1]!;
      const text = { track, line, towards: directionOf(route, station, edge.forward) };
      group.add(createTrackSign(path, spot.s, spot.lateral, PLATFORM_HEIGHT_M + TRACK_SIGN_BOTTOM_M, roofUndersideAt(c, spot.lateral), text));
    }
  }
  return group;
}
