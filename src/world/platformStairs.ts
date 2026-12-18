/**
 * Station kit, stairwell: an opening in the island platform with a stair and
 * an escalator down to an underpass below the tracks (the underpass itself is
 * not built yet: the well ends in a closed shaft), walled in by a parapet
 * with a handrail.
 */
import { Group, MeshStandardMaterial, type Matrix4 } from 'three';
import { boxAt, instancedBoxes } from './kitBoxes.ts';
import { stairwells, STAIR_DROP_M, STAIR_OPENING_M, type Stairwell } from './platformFurnitureLayout.ts';
import type { PlatformData } from './routeData.ts';
import { PLATFORM_HEIGHT_M } from './trackConstants.ts';
import type { TrackPath } from './trackPath.ts';

// PLACEHOLDER(platform-stairs): stair, escalator and parapet sizes.
const STEPS = 30;
const TREAD_M = 0.3;
const TOP_LANDING_M = 1.0;
const SHAFT_LENGTH_M = 13;
const PARAPET_HEIGHT_M = 1.15;
const WALL_M = 0.15;
const STAIR_WIDTH_M = 2.3;
const ESCALATOR_WIDTH_M = 1.2;
const ESCALATOR_SLOPE = Math.PI / 6;

/** Corners of the opening (lateral, s) for the hole in the platform. */
export function stairwellHoles(p: PlatformData): [number, number][][] {
  return stairwells(p).map((w) => [
    [w.centre + w.width / 2, w.s0],
    [w.centre + w.width / 2, w.s1],
    [w.centre - w.width / 2, w.s1],
    [w.centre - w.width / 2, w.s0],
  ]);
}

/** Openings of the platforms' stairwells in world (x, z): holes in the platform and the ground. */
export function stairwellOpenings(platforms: readonly PlatformData[], path: TrackPath): [number, number][][] {
  return platforms.flatMap((p) =>
    stairwellHoles(p).map((h) =>
      h.map(([o, s]): [number, number] => {
        const q = path.sample(s);
        return [q.x + q.dz * o, q.z - q.dx * o];
      }),
    ),
  );
}

interface Parts {
  wall: Matrix4[];
  step: Matrix4[];
  rail: Matrix4[];
  escalator: Matrix4[];
}

function addWell(path: TrackPath, w: Stairwell, out: Parts) {
  const top = PLATFORM_HEIGHT_M;
  const bottom = top - STAIR_DROP_M;
  const at = (u: number) => w.entry + w.down * u; // u: metres from the entry into the well
  const half = w.width / 2;
  const box = (u0: number, u1: number, lateral: number, y0: number, y1: number, across: number, list: Matrix4[], pitch = 0) =>
    list.push(boxAt(path, at((u0 + u1) / 2), lateral, (y0 + y1) / 2, [across, y1 - y0, Math.abs(u1 - u0)], 0, pitch));

  // Shaft: long walls, far wall and floor, from the platform surface down.
  for (const side of [1, -1]) box(0, SHAFT_LENGTH_M, w.centre + side * (half - WALL_M / 2), bottom - 0.3, top, WALL_M, out.wall);
  box(SHAFT_LENGTH_M - WALL_M, SHAFT_LENGTH_M, w.centre, bottom - 0.3, top, w.width, out.wall);
  box(0, SHAFT_LENGTH_M, w.centre, bottom - 0.3, bottom, w.width, out.wall);
  // Parapet around the opening, open at the entry, with a handrail on top.
  const railY = top + PARAPET_HEIGHT_M;
  for (const side of [1, -1]) {
    const lat = w.centre + side * (half - WALL_M / 2);
    box(0, STAIR_OPENING_M, lat, top, railY, WALL_M, out.wall);
    box(0, STAIR_OPENING_M, lat, railY, railY + 0.06, 0.08, out.rail);
  }
  box(STAIR_OPENING_M - WALL_M, STAIR_OPENING_M, w.centre, top, railY, w.width, out.wall);

  // Stair on the left half of the well (in our direction), escalator on the right.
  const stairLat = w.centre + half - WALL_M - STAIR_WIDTH_M / 2;
  const riser = STAIR_DROP_M / STEPS;
  for (let k = 1; k <= STEPS; k++) {
    const u0 = TOP_LANDING_M + (k - 1) * TREAD_M;
    const y = top - k * riser;
    box(u0, u0 + TREAD_M, stairLat, y - 0.35, y, STAIR_WIDTH_M, out.step);
  }
  box(TOP_LANDING_M + STEPS * TREAD_M, SHAFT_LENGTH_M, stairLat, bottom - 0.3, bottom, STAIR_WIDTH_M, out.step);
  // Partition with a handrail between stair and escalator.
  const escLat = w.centre - half + WALL_M + ESCALATOR_WIDTH_M / 2;
  const partLat = escLat + ESCALATOR_WIDTH_M / 2 + 0.1;
  const run = STAIR_DROP_M / Math.tan(ESCALATOR_SLOPE);
  const u0 = 1.5;
  const slopeLen = Math.hypot(run, STAIR_DROP_M);
  const pitch = w.down * ESCALATOR_SLOPE;
  const mid = (y: number) => [u0 + run / 2, top - STAIR_DROP_M / 2 + y] as const;
  for (const [lat, across, lift, height, list] of [
    [escLat, ESCALATOR_WIDTH_M, -0.15, 0.3, out.escalator],
    [escLat + ESCALATOR_WIDTH_M / 2 + 0.04, 0.08, 0.5, 0.9, out.wall],
    [escLat - ESCALATOR_WIDTH_M / 2 - 0.04, 0.08, 0.5, 0.9, out.wall],
    [partLat, 0.08, 0.95, 0.05, out.rail],
  ] as const) {
    const [u, y] = mid(lift);
    list.push(boxAt(path, at(u), lat, y, [across, height, slopeLen], 0, pitch));
  }
  box(0, u0, escLat, top - 0.3, top - 0.02, ESCALATOR_WIDTH_M, out.escalator);
  box(u0 + run, SHAFT_LENGTH_M, escLat, bottom - 0.3, bottom - 0.02, ESCALATOR_WIDTH_M, out.escalator);
}

export function createStairwells(platforms: readonly PlatformData[], path: TrackPath): Group {
  const group = new Group();
  group.name = 'stairwells';
  const parts: Parts = { wall: [], step: [], rail: [], escalator: [] };
  for (const p of platforms) for (const w of stairwells(p)) addWell(path, w, parts);
  group.add(
    instancedBoxes(parts.wall, new MeshStandardMaterial({ color: 0xe4e5e1, roughness: 0.8 })),
    instancedBoxes(parts.step, new MeshStandardMaterial({ color: 0x9c9d98, roughness: 0.9 })),
    instancedBoxes(parts.rail, new MeshStandardMaterial({ color: 0xb8bcbf, roughness: 0.3, metalness: 0.7 })),
    instancedBoxes(parts.escalator, new MeshStandardMaterial({ color: 0x4a4d50, roughness: 0.5, metalness: 0.4 })),
  );
  return group;
}
