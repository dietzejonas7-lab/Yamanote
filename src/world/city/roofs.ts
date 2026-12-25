/**
 * Roofs of the city's buildings: gable and hip roofs with eaves (houses,
 * small flats), flat roofs behind a parapet with the usual things on top
 * (stair and lift housing 塔屋, water tank, air-conditioning units).
 */
import type { BuildingSpec } from './buildingSpec.ts';
import { footprint, local } from './footprint.ts';
import { linear, type MeshWriter, type Vec3 } from './meshWriter.ts';
import { between, intBetween, mulberry32 } from './rng.ts';

// PLACEHOLDER(city-buildings): roof sizes by eye.
const EAVE_M = 0.45;
const VERGE_M = 0.35;
const ROOF_THICKNESS_M = 0.15;
const PARAPET_WALL_M = 0.25;
const CONCRETE_ROOF = [0x8f8d88, 0x9a9893, 0x85837f, 0xa3a19b];
const TANK_COLOURS = [0xd9dcd8, 0xb9c3c8, 0xe8e4d8];
const UNIT_COLOUR = 0xc9c7bf;

const shade = (hex: number, k: number) => linear(hex).map((c) => c * k);

/** Gable or hip roof over the walls' top (b.height). */
export function pitchedRoof(w: MeshWriter, b: BuildingSpec): void {
  const r = mulberry32(b.seed + 17);
  const gable = b.roof === 'gable';
  const alongRidge = b.halfAlong >= b.halfAcross;
  const hr = alongRidge ? b.halfAlong : b.halfAcross;
  const hq = alongRidge ? b.halfAcross : b.halfAlong;
  const tan = Math.tan((between(r, 20, 30) * Math.PI) / 180);
  const top = b.base + b.height;
  const eave = top - EAVE_M * tan;
  const ridge = top + hq * tan;
  const re = hr + (gable ? VERGE_M : EAVE_M);
  const qe = hq + EAVE_M;
  const rr = gable ? re : Math.max(0, hr - hq);
  const P = (rl: number, ql: number, y: number): Vec3 => {
    const [x, z] = alongRidge ? local(b, rl, ql) : local(b, ql, rl);
    return [x, y, z];
  };
  const faces: Vec3[][] = [
    [P(-re, qe, eave), P(re, qe, eave), P(rr, 0, ridge), P(-rr, 0, ridge)],
    [P(re, -qe, eave), P(-re, -qe, eave), P(-rr, 0, ridge), P(rr, 0, ridge)],
  ];
  if (!gable) faces.push([P(re, qe, eave), P(re, -qe, eave), P(rr, 0, ridge)], [P(-re, -qe, eave), P(-re, qe, eave), P(-rr, 0, ridge)]);
  for (const f of faces) {
    const pts = f.filter((p, i) => i === 0 || Math.hypot(p[0] - f[i - 1]![0], p[2] - f[i - 1]![2]) > 1e-3);
    w.polygon(pts, b.roofColour);
    // Underside of the eaves and the fascia board, seen from the street.
    if (b.detail > 0) {
      w.polygon(pts.map((p): Vec3 => [p[0], p[1] - ROOF_THICKNESS_M, p[2]]), shade(b.wall, 0.8), 'down');
      const [p0, p1] = pts as [Vec3, Vec3];
      w.wallQuad(p0[0], p0[2], p1[0], p1[2], eave - ROOF_THICKNESS_M, eave, b.x, b.z, b.roofColour, b.base, b.seed);
    }
  }
  if (gable) {
    // The gable ends of the walls up to the ridge.
    for (const end of [1, -1]) {
      const [ox, oz] = alongRidge ? [b.ax * end, b.az * end] : [b.az * end, -b.ax * end];
      w.polygon([P(end * hr, hq, top), P(end * hr, -hq, top), P(end * hr, 0, ridge - 0.02)], b.wall, [ox, 0, oz]);
    }
  }
}

/** Flat roof behind a parapet: roof slab, the parapet's inner walls and coping. */
export function parapetRoof(w: MeshWriter, b: BuildingSpec, parapet: number): void {
  const r = mulberry32(b.seed + 23);
  const top = b.base + b.height;
  const roofY = top - parapet;
  const outer = footprint(b).points;
  const inner = footprint(b, PARAPET_WALL_M).points;
  w.polygon(inner.map(([x, z]): Vec3 => [x, roofY, z]), CONCRETE_ROOF[intBetween(r, 0, CONCRETE_ROOF.length - 1)]!);
  inner.forEach((p, i) => {
    const q = inner[(i + 1) % inner.length]!;
    // Faces inwards: "away from" the centre mirrored across the wall.
    const mx = p[0] + q[0] - b.x;
    const mz = p[1] + q[1] - b.z;
    w.wallQuad(p[0], p[1], q[0], q[1], roofY, top, mx, mz, b.wall, b.base, b.seed);
    const o = outer[i]!;
    const o2 = outer[(i + 1) % outer.length]!;
    w.polygon([[o[0], top, o[1]], [o2[0], top, o2[1]], [q[0], top, q[1]], [p[0], top, p[1]]], shade(b.wall, 0.92));
  });
  if (b.detail === 2) roofThings(w, b, roofY);
}

/** A box on the roof: centre at (along, across) from the building's centre. */
function box(w: MeshWriter, b: BuildingSpec, along: number, across: number, ha: number, hn: number, y0: number, y1: number, hex: number): void {
  const fp = footprint(b, 0, 0, ha, hn, along, across);
  w.prism(fp.points, y0, y1, hex, b.base, b.seed, []);
}

/** Stair and lift housing, water tank and air-conditioning units on a flat roof. */
function roofThings(w: MeshWriter, b: BuildingSpec, roofY: number): void {
  const r = mulberry32(b.seed + 31);
  const ha = b.halfAlong - PARAPET_WALL_M - 0.6;
  const hn = b.halfAcross - PARAPET_WALL_M - 0.6;
  if (ha < 2 || hn < 2) return;
  const end = r() < 0.5 ? 1 : -1;
  if (b.floors >= 5) {
    const pa = Math.min(ha, between(r, 1.8, 3));
    const pn = Math.min(hn, between(r, 1.6, 2.6));
    box(w, b, end * (ha - pa), 0, pa, pn, roofY, roofY + between(r, 2.8, 3.4), b.wall);
    if (r() < 0.55 && ha > 5) {
      // Water tank on a low steel stand.
      const t = 1.1;
      const at = -end * (ha - t - 0.5);
      box(w, b, at, 0, t * 0.8, t * 0.8, roofY, roofY + 0.6, 0x55585a);
      box(w, b, at, 0, t, t, roofY + 0.6, roofY + 2.4, TANK_COLOURS[intBetween(r, 0, TANK_COLOURS.length - 1)]!);
    }
  }
  if (b.kind === 'mixed' || b.kind === 'office' || b.kind === 'store') {
    const n = intBetween(r, 2, 7);
    const across = between(r, -0.4, 0.4) * hn;
    for (let i = 0; i < n; i++) {
      const along = -end * (ha - 1 - i * 1.3);
      if (Math.abs(along) > ha) break;
      box(w, b, along, across, 0.45, 0.4, roofY, roofY + 0.75, UNIT_COLOUR);
    }
  }
}
