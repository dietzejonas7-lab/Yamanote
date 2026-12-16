/**
 * Equipment under the E259 floor, after ja Wikipedia (which unit hangs under
 * which car type) and photos on Wikimedia Commons (JR-EastE259-AU302A,
 * -SC90A, -SC89A, -MH3124-C1600SN3B, -DT77, Truck TR262A TscE259): the
 * AU302A air conditioner (every car), the SC90A inverter (モハE259), the SC89A static inverter (モハE258), the
 * screw compressor (even-numbered cars). Look (brown panelled boxes with
 * louvre grilles, dark bogies) after the user's mod screenshots.
 * Yaw dampers on the bogies (DT77, TR262: 軸梁式, ヨーダンパ付).
 * PLACEHOLDER(e259-underfloor): positions along the car and sizes ≈.
 */
import { E259_BODY_BOTTOM_M, E259_BOGIE_CENTRES_M } from '../../../src/sim/e259.ts';
import { UNDERFLOOR_BOTTOM_M } from '../../../src/sim/e235Equipment.ts';
import { addBogie } from '../bogie.ts';
import type { Parts } from '../parts.ts';
import { boxFromTo, rod } from '../shapes.ts';
import { AXLE_BOX_X_M } from '../wheelset.ts';

/** Side faces of full-width boxes stand this far from the car centre. */
const FACE_X_M = 1.3;
const TOP = E259_BODY_BOTTOM_M + 0.05;

type Kind = 'ac' | 'vvvf' | 'siv' | 'compressor' | 'box' | 'tank';

interface Unit {
  kind: Kind;
  z0: number;
  z1: number;
  /** One-sided boxes reach out to this side only (+1 / −1); 0 = full width. */
  side?: -1 | 0 | 1;
  bottom?: number;
}

/** Car types: VVVF motor car (モハE259), SIV motor car (モハE258), cab car with or without compressor. */
export type UnderfloorKind = 'vvvf' | 'siv' | 'cab' | 'cabCompressor';

const LAYOUT: Record<UnderfloorKind, Unit[]> = {
  vvvf: [
    { kind: 'vvvf', z0: -5.0, z1: -1.5 },
    { kind: 'box', z0: -1.2, z1: 0.6, side: -1, bottom: 0.5 },
    { kind: 'tank', z0: -1.1, z1: 0.6, side: 1 },
    { kind: 'ac', z0: 1.0, z1: 3.7 },
    { kind: 'box', z0: 4.0, z1: 5.1, side: 1, bottom: 0.6 },
  ],
  siv: [
    { kind: 'siv', z0: -5.0, z1: -2.4 },
    { kind: 'compressor', z0: -2.1, z1: -0.8, side: 1 },
    { kind: 'tank', z0: -2.2, z1: -0.6, side: -1 },
    { kind: 'box', z0: -0.4, z1: 0.7, side: -1, bottom: 0.55 },
    { kind: 'ac', z0: 1.0, z1: 3.7 },
    { kind: 'box', z0: 4.0, z1: 5.1, bottom: 0.6 },
  ],
  cab: [
    { kind: 'box', z0: -5.0, z1: -3.9, side: -1, bottom: 0.55 },
    { kind: 'ac', z0: -3.6, z1: -0.9 },
    { kind: 'tank', z0: -0.5, z1: 1.0, side: 1 },
    { kind: 'box', z0: -0.5, z1: 1.2, side: -1, bottom: 0.5 },
    { kind: 'box', z0: 1.6, z1: 3.4, bottom: 0.6 },
    { kind: 'box', z0: 3.8, z1: 5.0, side: 1, bottom: 0.65 },
  ],
  cabCompressor: [
    { kind: 'box', z0: -5.0, z1: -3.9, side: -1, bottom: 0.55 },
    { kind: 'ac', z0: -3.6, z1: -0.9 },
    { kind: 'compressor', z0: -0.5, z1: 0.8, side: 1 },
    { kind: 'tank', z0: -0.5, z1: 1.0, side: -1 },
    { kind: 'box', z0: 1.6, z1: 3.4, bottom: 0.6 },
    { kind: 'box', z0: 3.8, z1: 5.0, side: 1, bottom: 0.65 },
  ],
};

/** x range of a unit: full width or out to one side from near the centre. */
function span(u: Unit): [number, number] {
  if (!u.side) return [-FACE_X_M, FACE_X_M];
  return u.side > 0 ? [0.15, FACE_X_M - 0.05] : [-FACE_X_M + 0.05, -0.15];
}

/** Outward faces of a unit: x of each face and its direction. */
function faces(u: Unit): [number, 1 | -1][] {
  const [x0, x1] = span(u);
  const out: [number, 1 | -1][] = [];
  if (x0 < -1) out.push([x0, -1]);
  if (x1 > 1) out.push([x1, 1]);
  return out;
}

/** Thin slab on a face at x (direction d), proud by `p`, z0..z1, y0..y1. */
function slab(parts: Parts, material: 'nexUnder' | 'nexUnderLight' | 'black', x: number, d: 1 | -1, p: number, z0: number, z1: number, y0: number, y1: number): void {
  const [a, b] = [x - d * 0.01, x + d * p];
  parts.add(material, boxFromTo(Math.min(a, b), y0, z0, Math.max(a, b), y1, z1), material);
}

/** Panel seams and latches on a plain cover. */
function cover(parts: Parts, x: number, d: 1 | -1, z0: number, z1: number, y0: number): void {
  const n = Math.max(1, Math.round((z1 - z0) / 0.8));
  const len = (z1 - z0) / n;
  for (let k = 1; k < n; k++) slab(parts, 'black', x, d, 0.004, z0 + k * len - 0.008, z0 + k * len + 0.008, y0 + 0.05, TOP - 0.1);
  // A small upright handle near the top of each panel (mod screenshots).
  for (let k = 0; k < n; k++) {
    const z = z0 + (k + 0.5) * len;
    slab(parts, 'black', x, d, 0.02, z - 0.012, z + 0.012, TOP - 0.3, TOP - 0.17);
  }
  slab(parts, 'nexUnderLight', x, d, 0.015, z0, z1, y0, y0 + 0.035);
}

/**
 * Louvre grille as in the mod screenshots: a light frame round a fine grid of
 * dark cells, standing a little proud of the box.
 */
function louvre(parts: Parts, x: number, d: 1 | -1, z0: number, z1: number, y0: number, y1: number): void {
  const p = 0.03;
  const bar = 0.012;
  slab(parts, 'black', x, d, p - 0.008, z0, z1, y0, y1);
  const cols = Math.max(3, Math.round((z1 - z0) / 0.09));
  const rows = Math.max(4, Math.round((y1 - y0) / 0.08));
  for (let k = 0; k <= cols; k++) {
    const z = z0 + ((z1 - z0) * k) / cols;
    const w = k === 0 || k === cols ? 0.03 : bar;
    slab(parts, 'nexUnderLight', x, d, p, z - w / 2, z + w / 2, y0, y1);
  }
  for (let k = 0; k <= rows; k++) {
    const y = y0 + ((y1 - y0) * k) / rows;
    const w = k === 0 || k === rows ? 0.03 : bar;
    slab(parts, 'nexUnderLight', x, d, p - 0.002, z0, z1, y - w / 2, y + w / 2);
  }
}

function addUnit(parts: Parts, u: Unit, zShift: number): void {
  const [z0, z1] = [u.z0 + zShift, u.z1 + zShift];
  const bottom = u.bottom ?? UNDERFLOOR_BOTTOM_M;
  if (u.kind === 'tank') {
    const x = (u.side ?? 1) * 0.85;
    const y = E259_BODY_BOTTOM_M - 0.32;
    parts.add('nexUnder', rod([x, y, z0 + 0.1], [x, y, z1 - 0.1], 0.2, 0.2, 14), 'nexUnder');
    for (const dz of [0.35, -0.35]) {
      const z = (z0 + z1) / 2 + dz * (z1 - z0);
      parts.add('black', boxFromTo(x - 0.22, y - 0.03, z - 0.03, x + 0.22, TOP, z + 0.03), 'black');
    }
    return;
  }
  const [x0, x1] = span(u);
  parts.add('nexUnder', boxFromTo(x0, bottom, z0, x1, TOP, z1), 'nexUnder');
  for (const [x, d] of faces(u)) {
    switch (u.kind) {
      case 'ac': {
        // Air conditioner: louvres at both ends, panels between.
        const g0 = bottom + 0.06;
        const g1 = TOP - 0.14;
        louvre(parts, x, d, z0 + 0.12, z0 + 0.72, g0, g1);
        louvre(parts, x, d, z1 - 0.72, z1 - 0.12, g0, g1);
        cover(parts, x, d, z0 + 0.82, z1 - 0.82, bottom);
        break;
      }
      case 'vvvf': {
        const len = z1 - z0;
        louvre(parts, x, d, z0 + 0.2, z0 + 0.2 + len * 0.22, bottom + 0.06, TOP - 0.14);
        louvre(parts, x, d, z1 - 0.2 - len * 0.22, z1 - 0.2, bottom + 0.06, TOP - 0.14);
        cover(parts, x, d, z0 + 0.3 + len * 0.22, z1 - 0.3 - len * 0.22, bottom);
        break;
      }
      case 'siv': {
        const len = z1 - z0;
        cover(parts, x, d, z0, z0 + len * 0.6, bottom);
        louvre(parts, x, d, z0 + len * 0.66, z1 - 0.15, bottom + 0.06, TOP - 0.14);
        break;
      }
      case 'compressor': {
        cover(parts, x, d, z0, z1, bottom);
        for (const dz of [0.15, 0.85]) {
          const z = z0 + dz * (z1 - z0);
          slab(parts, 'black', x, d, 0.02, z - 0.02, z + 0.02, bottom + 0.12, TOP - 0.2);
        }
        break;
      }
      default:
        cover(parts, x, d, z0, z1, bottom);
    }
  }
}

/** Yaw dampers: one per side, from a bracket on the body to the side frame, pointing opposite ways. */
function yawDampers(parts: Parts, zc: number): void {
  for (const side of [-1, 1] as const) {
    const x = side * (AXLE_BOX_X_M + 0.17);
    const zb = zc - side * 0.12;
    const zf = zc + side * 0.62;
    const y = 0.74;
    parts.add('nexBogie', boxFromTo(x - 0.06, y - 0.08, zb - 0.09, x + 0.06, TOP, zb + 0.09), 'nexBogie');
    parts.add('stainless', rod([x, y, zb], [x, y, zb + side * 0.42], 0.045, 0.045, 10), 'stainless');
    parts.add('nexBogie', rod([x, y, zb + side * 0.42], [x, y, zf], 0.032, 0.032, 10), 'nexBogie');
    parts.add('nexBogie', boxFromTo(x - 0.05, y - 0.06, zf - 0.04, x + 0.05, y + 0.06, zf + 0.04), 'nexBogie');
  }
}

/** Bogies (with yaw dampers) and equipment of a car whose centre is at zc. */
export function addE259RunningGear(parts: Parts, zc: number, kind: UnderfloorKind): void {
  const motor = kind === 'vvvf' || kind === 'siv';
  for (const dz of [-1, 1]) {
    const zb = zc + (dz * E259_BOGIE_CENTRES_M) / 2;
    addBogie(parts, zb, motor);
    yawDampers(parts, zb);
  }
  for (const u of LAYOUT[kind]) addUnit(parts, u, zc);
}
