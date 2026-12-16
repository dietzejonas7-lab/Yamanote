/**
 * Passenger room of the E259 behind the window band, seen through the
 * tinted glass (ja Wikipedia): rotating reclining seats 2 + 2, black with
 * red head-rest covers, pitch 1,020 mm (Green car 1,160 mm, leather, walls in
 * wood grain); luggage racks over the windows without lids; ceiling
 * 2,305 mm over the floor with a louvre strip all along; floor 1,140 mm over
 * the rail. Photos: E259 interior 20091017, Baggage rack E259 (Wikimedia
 * Commons). Drawn unlit (tools/model/parts.ts), as if the lights were on.
 * PLACEHOLDER(e259-interior): seat and rack shapes and sizes ≈.
 */
import { BoxGeometry, type BufferGeometry } from 'three';
import { E259_FLOOR_HEIGHT_M } from '../../../src/sim/e259.ts';
import { loft } from '../loft.ts';
import type { MaterialName } from '../materials.ts';
import type { Parts } from '../parts.ts';
import type { Pt } from '../profile.ts';
import { sideFlat } from '../side.ts';
import { boxFromTo } from '../shapes.ts';
import { INNER_WALL_X_M } from './sides.ts';

const FLOOR = E259_FLOOR_HEIGHT_M;
const X = INNER_WALL_X_M;
/** Inner wall up to the cove, ceiling at the middle (ja: 2,305 mm over the floor). */
const WALL_TOP_M = 3.12;
const CEILING_M = FLOOR + 2.305;
/** Luggage rack: shelf height over the floor and depth from the wall. */
const RACK = { y: FLOOR + 1.76, depth: 0.44 };

export interface Saloon {
  /** Seat pitch (1.02 ordinary, 1.16 Green). */
  pitch: number;
  rows: number;
  green: boolean;
  /** Seats face +z (1) or −z (−1): towards car 6 in the parked set. */
  facing: 1 | -1;
}

const key = (m: MaterialName) => `interior_${m}`;

function add(parts: Parts, material: MaterialName, g: BufferGeometry | BufferGeometry[]): void {
  parts.add(material, g, key(material));
}

/** Box of size w × h × d with its bottom-back edge at (x, y, z), leaning back by `lean` rad (seat backs). */
function leaning(w: number, h: number, d: number, x: number, y: number, z: number, lean: number, facing: 1 | -1, dy = 0, dz = 0): BufferGeometry {
  const g = new BoxGeometry(w, h, d);
  g.translate(0, h / 2 + dy, d / 2 + dz);
  g.rotateX(-lean);
  if (facing < 0) g.rotateY(Math.PI);
  g.translate(x, y, z);
  return g;
}

/** One seat centred at x, its back at zBack, facing `f`. */
function seat(parts: Parts, x: number, zBack: number, w: number, s: Saloon): void {
  const f = s.facing;
  const seatTop = FLOOR + (s.green ? 0.46 : 0.44);
  const depth = s.green ? 0.54 : 0.5;
  const z = (a: number, b: number): [number, number] => [Math.min(zBack + f * a, zBack + f * b), Math.max(zBack + f * a, zBack + f * b)];
  const [c0, c1] = z(0.06, depth);
  add(parts, 'nexSeat', boxFromTo(x - w / 2 + 0.02, seatTop - 0.13, c0, x + w / 2 - 0.02, seatTop, c1));
  add(parts, 'nexSeatBase', boxFromTo(x - w / 2 + 0.08, FLOOR, c0 + 0.1, x + w / 2 - 0.08, seatTop - 0.13, c1 - 0.1));
  const backH = s.green ? 0.86 : 0.8;
  const lean = 0.22;
  add(parts, 'nexSeat', leaning(w - 0.04, backH, 0.14, x, seatTop - 0.08, zBack, lean, f));
  // Red cover over the head rest, on the front of the back.
  add(parts, 'nexHeadrest', leaning(w - 0.06, 0.26, 0.02, x, seatTop - 0.08, zBack, lean, f, backH - 0.28, 0.14));
}

/** A pair of seats from x0 to x1 (|x| growing outwards) with three arm rests. */
function seatPair(parts: Parts, side: 1 | -1, zBack: number, s: Saloon): void {
  const [inner, outer] = s.green ? [0.26, X - 0.06] : [0.3, X - 0.08];
  const w = (outer - inner) / 2;
  for (const k of [0, 1]) seat(parts, side * (inner + w * (k + 0.5)), zBack, w, s);
  const y = FLOOR + (s.green ? 0.64 : 0.62);
  const [a, b] = [zBack + s.facing * 0.1, zBack + s.facing * 0.42];
  for (const xr of [inner, inner + w, outer]) {
    add(parts, 'nexSeatBase', boxFromTo(side * xr - 0.03, y - 0.05, Math.min(a, b), side * xr + 0.03, y, Math.max(a, b)));
  }
}

/** Rectangle in (z, y). */
const rect = (z0: number, z1: number, y0: number, y1: number): Pt[] => [
  [z0, y0],
  [z1, y0],
  [z1, y1],
  [z0, y1],
];

/**
 * Passenger room between z0 and z1 behind the window `panes` (outlines in
 * (z, y) as cut into the outer wall): walls with the same openings, floor,
 * ceiling with its light strip, racks, end walls and the seat rows.
 */
export function addSaloon(parts: Parts, z0: number, z1: number, panes: Pt[][], s: Saloon): void {
  const wall: MaterialName = s.green ? 'nexWood' : 'nexCabinWall';
  for (const side of [1, -1] as const) {
    // Facing inwards: the outward face of the other side, moved over.
    add(parts, wall, sideFlat(rect(z0, z1, FLOOR, WALL_TOP_M), (-side) as 1 | -1, -X, panes));
    const [r0, r1] = [side * X, side * (X - RACK.depth)];
    add(parts, 'nexRack', boxFromTo(Math.min(r0, r1), RACK.y, z0, Math.max(r0, r1), RACK.y + 0.03, z1));
    add(parts, 'nexRack', boxFromTo(Math.min(r1, r1 - side * 0.03), RACK.y - 0.06, z0, Math.max(r1, r1 - side * 0.03), RACK.y + 0.05, z1));
  }
  add(parts, s.green ? 'nexCarpet' : 'nexCabinFloor', boxFromTo(-X, FLOOR - 0.04, z0, X, FLOOR, z1));
  // Ceiling: coves from the wall tops up to the flat middle (facing down), the light strip along it.
  const half: Pt[] = [
    [X, WALL_TOP_M],
    [X - 0.25, WALL_TOP_M + 0.2],
    [0.75, CEILING_M - 0.03],
    [0.3, CEILING_M],
  ];
  const ceiling: Pt[] = [...half.map(([x, y]): Pt => [-x, y]), ...[...half].reverse()];
  add(parts, 'nexCeiling', loft([{ pts: ceiling, z: z0 }, { pts: ceiling, z: z1 }], false));
  add(parts, 'nexCeilingLight', boxFromTo(-0.3, CEILING_M - 0.02, z0, 0.3, CEILING_M + 0.01, z1));
  // End walls with the glass sliding doors to the deck (1,100 mm, ja).
  for (const [z, f] of [
    [z0, 1],
    [z1, -1],
  ] as const) {
    add(parts, wall, boxFromTo(-X, FLOOR, Math.min(z, z + f * 0.03), X, CEILING_M + 0.02, Math.max(z, z + f * 0.03)));
    const zd = z + f * 0.04;
    add(parts, 'nexPartition', boxFromTo(-0.55, FLOOR, Math.min(zd, zd - f * 0.015), 0.55, FLOOR + 1.95, Math.max(zd, zd - f * 0.015)));
  }
  // Seat rows, centred in the room, all facing the same way.
  const used = s.rows * s.pitch;
  const start = (z0 + z1) / 2 - s.facing * (used / 2);
  for (let k = 0; k < s.rows; k++) {
    const zBack = start + s.facing * (k * s.pitch + 0.05);
    for (const side of [1, -1] as const) seatPair(parts, side, zBack, s);
  }
}
