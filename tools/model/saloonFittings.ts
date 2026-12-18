/**
 * Fittings of the passenger room (src/sim/e235Interior.ts): long seats with
 * their partitions, stanchions and strap bars ("roll bar"), straps, luggage
 * racks, door headers with screens, floor markings, free space, ceiling
 * grilles and light strips.
 */
import type { BufferGeometry } from 'three';
import { DOOR_HEIGHT_M, DOOR_LEAVES_WIDTH_M, FLOOR_HEIGHT_M as F } from '../../src/sim/e235Body.ts';
import {
  type Bench,
  CEILING_Y as C,
  DOOR_HEADER_DEPTH_M,
  DOOR_MAT_M,
  FREE_SPACE,
  PARTITION_OUTLINE,
  PARTITION_THICKNESS_M as PT,
  POLE_RADIUS_M,
  RACK,
  SCREEN_17_M,
  SEAT,
  SEAT_WIDTH_M,
  STRAP,
  STRAP_BAR,
  type SaloonLayout,
  WALL_TOP_Y as WT,
  WALL_X_M as W,
} from '../../src/sim/e235Interior.ts';
import type { Parts } from './parts.ts';
import type { Pt } from './profile.ts';
import { ccw, planeX } from './cabShapes.ts';
import { prism } from './loft.ts';
import { boxFromTo, rod } from './shapes.ts';

type V3 = [number, number, number];
/** x of a point `d` in from the wall on `side`. */
const xIn = (side: number, d: number): number => side * (W - d);

/** Prism of an outline in (distance from wall, height above floor), from z0 to z1. */
function wallPrism(outline: readonly (readonly [number, number])[], side: number, z0: number, z1: number): BufferGeometry[] {
  const pts = ccw(outline.map(([d, h]): Pt => [xIn(side, d), F + h]));
  return prism(pts, z0, z1);
}

/** Stanchion positions in a bench: between seat groups 2|3|2 (seven) or halves. */
function stanchionSeats(seats: number): number[] {
  if (seats >= 7) return [2, seats - 2];
  if (seats >= 4) return [Math.floor(seats / 2)];
  return [];
}

function bench(parts: Parts, b: Bench, zRear: number): void {
  const { side } = b;
  const z0 = zRear + b.u0;
  const z1 = zRear + b.u1;
  const cushion = b.priority ? 'priorityCushion' : 'cushion';
  const back = b.priority ? 'priorityBack' : 'seatBack';
  const seats: BufferGeometry[] = [];
  for (let i = 0; i < b.seats; i++) {
    const a = z0 + i * SEAT_WIDTH_M + 0.006;
    seats.push(boxFromTo(xIn(side, SEAT.depth), F + SEAT.height - SEAT.thickness, a, xIn(side, 0.04), F + SEAT.height, a + SEAT_WIDTH_M - 0.012));
  }
  parts.add(cushion, seats, cushion);
  const bf = SEAT.backFoot;
  const bt = SEAT.backTop;
  const backRest: [number, number][] = [
    [bf.d, bf.h],
    [bt.d, bt.h],
    [0, bt.h],
    [0, bf.h],
  ];
  parts.add(back, wallPrism(backRest, side, z0, z1), back);
  const p = SEAT.plinth;
  parts.add('interiorDark', boxFromTo(xIn(side, p.d), F, z0, xIn(side, 0), F + p.h, z1), 'interiorDark');
  // Partitions at both ends, and the roll bar: up from the partition, across the car.
  for (const z of [z0 - PT / 2 - 0.006, z1 + PT / 2 + 0.006]) {
    parts.add('partition', wallPrism(PARTITION_OUTLINE, side, z - PT / 2, z + PT / 2), 'partition');
    const [d, h] = PARTITION_OUTLINE[3]!;
    parts.add('pole', rod([xIn(side, d), F + h, z], [side * STRAP_BAR.x, F + STRAP_BAR.height, z], POLE_RADIUS_M), 'pole');
  }
  // Stanchions from the seat front up to the luggage rack.
  const front = xIn(side, SEAT.depth + 0.02);
  const rackY = F + RACK.height;
  for (const k of stanchionSeats(b.seats)) {
    const z = z0 + k * SEAT_WIDTH_M;
    const bend: V3 = [front, rackY - 0.12, z];
    parts.add('pole', [rod([front, F + SEAT.height, z], bend, POLE_RADIUS_M), rod(bend, [xIn(side, RACK.depth), rackY, z], POLE_RADIUS_M)], 'pole');
  }
  // Luggage rack above the seats: shelf, front rail, end brackets.
  const r0 = z0 - 0.05;
  const r1 = z1 + 0.05;
  parts.add('rack', boxFromTo(xIn(side, RACK.depth), rackY - RACK.thickness, r0, xIn(side, 0), rackY, r1), 'rack');
  parts.add('pole', rod([xIn(side, RACK.depth), rackY, r0], [xIn(side, RACK.depth), rackY, r1], 0.012, 0.012, 8), 'pole');
  // Strap bar along the bench with its straps, hung from the ceiling.
  const sy = F + STRAP_BAR.height;
  const sx = side * STRAP_BAR.x;
  const b0 = z0 - PT - 0.006;
  const b1 = z1 + PT + 0.006;
  parts.add('pole', rod([sx, sy, b0], [sx, sy, b1], STRAP_BAR.radius, STRAP_BAR.radius, 8), 'pole');
  parts.add('pole', [b0 + 0.3, b1 - 0.3].map((z) => rod([sx, sy, z], [sx, C, z], 0.01, 0.01, 6)), 'pole');
  const n = Math.floor((b1 - b0 - 0.2) / STRAP.pitch) + 1;
  const start = (b0 + b1) / 2 - ((n - 1) * STRAP.pitch) / 2;
  const straps: BufferGeometry[] = [];
  for (let i = 0; i < n; i++) straps.push(...strap(sx, sy, start + i * STRAP.pitch));
  // Yellow straps over the priority seats (mod).
  if (b.priority) parts.add('yellow', straps, 'yellow');
  else parts.add('strap', straps, 'strap');
  // Cross bars over the gangway between both strap bars at the bench ends.
  for (const z of [b0, b1]) if (side > 0) parts.add('pole', rod([STRAP_BAR.x, sy, z], [-STRAP_BAR.x, sy, z], STRAP_BAR.radius, STRAP_BAR.radius, 8), 'pole');
}

/** Hanging strap: band from the bar, triangular ring across the car. */
function strap(x: number, y: number, z: number): BufferGeometry[] {
  const yb = y - STRAP.band;
  const r = STRAP.ring;
  const h = r * 0.87;
  const top: V3 = [x, yb, z];
  const left: V3 = [x - r / 2, yb - h, z];
  const right: V3 = [x + r / 2, yb - h, z];
  const t = STRAP.radius;
  return [
    boxFromTo(x - 0.012, yb, z - 0.003, x + 0.012, y, z + 0.003),
    rod(top, left, t, t, 5),
    rod(left, right, t, t, 5),
    rod(right, top, t, t, 5),
  ];
}

/** Box above a door with two 17-inch screens facing into the room. */
function doorHeader(parts: Parts, zc: number, side: number): void {
  const y0 = F + DOOR_HEIGHT_M;
  const half = DOOR_LEAVES_WIDTH_M / 2 + 0.05;
  const d = DOOR_HEADER_DEPTH_M;
  parts.add('saloonWall', boxFromTo(xIn(side, d), y0, zc - half, xIn(side, 0), WT + 0.06, zc + half), 'saloonWall');
  const sc = SCREEN_17_M;
  const sy = y0 + 0.02;
  const screens = [-1, 1].map((dir) => {
    const z = zc + dir * (sc.width / 2 + 0.02);
    const pts: Pt[] = [
      [z - sc.width / 2, sy],
      [z + sc.width / 2, sy],
      [z + sc.width / 2, sy + sc.height],
      [z - sc.width / 2, sy + sc.height],
    ];
    return planeX(xIn(side, d + 0.002), side > 0 ? -1 : 1, pts);
  });
  parts.add('screen', screens, 'screen');
}

function floorMarks(parts: Parts, layout: SaloonLayout, zRear: number): void {
  const mats: BufferGeometry[] = [];
  const half = DOOR_LEAVES_WIDTH_M / 2;
  for (const u of layout.doors) {
    for (const side of [1, -1]) mats.push(boxFromTo(xIn(side, 0), F, zRear + u - half, xIn(side, DOOR_MAT_M), F + 0.004, zRear + u + half));
  }
  parts.add('yellow', mats, 'yellow');
  // Stripes across the floor in front of the priority seats (mod).
  const pf = layout.priorityFloor;
  const stripes: BufferGeometry[] = [];
  for (let z = zRear + pf.u0 + 0.02; z + 0.1 <= zRear + pf.u1; z += 0.2) stripes.push(boxFromTo(pf.x0, F, z, pf.x1, F + 0.004, z + 0.1));
  parts.add('pink', stripes, 'pink');
  const fs = layout.freeSpace;
  if (!fs) return;
  const z0 = zRear + fs.u0;
  const z1 = zRear + fs.u1;
  parts.add('pink', boxFromTo(xIn(fs.side, 0), F, z0, xIn(fs.side, FREE_SPACE.width), F + 0.004, z1 - 0.02), 'pink');
  // Two handrails along the wall and a leaning cushion on the end wall.
  const rails = FREE_SPACE.rails.map((h) => rod([xIn(fs.side, 0.06), F + h, z0 + 0.15], [xIn(fs.side, 0.06), F + h, z1 - 0.3], POLE_RADIUS_M, POLE_RADIUS_M, 8));
  parts.add('pole', rails, 'pole');
  parts.add('priorityCushion', boxFromTo(xIn(fs.side, 0.15), F + 0.7, z0, xIn(fs.side, 0.8), F + 1.1, z0 + 0.08), 'priorityCushion');
}

function ceilingFittings(parts: Parts, z0: number, z1: number): void {
  // Light strips on both sides of the air duct, grilles in the duct.
  const lights = [1, -1].map((side) => boxFromTo(side * 0.36, C - 0.012, z0 + 0.1, side * 0.5, C, z1 - 0.1));
  parts.add('saloonLight', lights, 'saloonLight');
  const grilles: BufferGeometry[] = [];
  for (let z = z0 + 1.2; z + 1.0 < z1; z += 2.5) grilles.push(boxFromTo(-0.16, C - 0.006, z, 0.16, C, z + 1.0));
  parts.add('interiorDark', grilles, 'interiorDark');
}

/** All fittings of the passenger room of a car whose rear body end is at `zRear`. */
export function addSaloonFittings(parts: Parts, layout: SaloonLayout, zRear: number): void {
  for (const b of layout.benches) bench(parts, b, zRear);
  for (const u of layout.doors) for (const side of [1, -1]) doorHeader(parts, zRear + u, side);
  floorMarks(parts, layout, zRear);
  ceilingFittings(parts, zRear + layout.u0, zRear + layout.u1);
}
