/**
 * High-rise towers: a podium with shops, the shaft (some stepped back once
 * above two thirds of their height), a louvred crown round the roof plant,
 * aircraft warning lights from 60 m, and on the tallest an emergency
 * helicopter pad on the roof.
 */
import type { BuildingSpec } from './buildingSpec.ts';
import { facades } from './buildingMesh.ts';
import type { Face, Facade } from './facade.ts';
import { footprint, local } from './footprint.ts';
import type { MeshWriter, Vec3 } from './meshWriter.ts';
import { between, mulberry32 } from './rng.ts';

// PLACEHOLDER(city-buildings): sizes and colours by eye.
const TOWER_ROOF = 0x7d7b77;
const PODIUM_WALL = 0xc9c4ba;
const WARNING_LIGHT = 0xd0281e;
/** Towers this tall carry aircraft warning lights (Japanese rule: 60 m). */
const WARNING_FROM_M = 60;
/** Tokyo asks buildings over 100 m for an emergency helicopter space on the roof. */
const HELIPAD_FROM_M = 100;
const PAD = 0x50555a;
const PAD_MARK = 0xdcd8c8;
/** The shaft keeps at least this half width when it steps back. */
const MIN_HALF_M = 8;

/** Emergency helicopter pad: a square, a ring and an H, centred on the building. */
function helipad(w: MeshWriter, b: BuildingSpec, y: number, half: number): void {
  const flat = (pts: readonly (readonly [number, number])[], yy: number, hex: number) =>
    w.polygon(pts.map(([x, z]): Vec3 => [x, yy, z]), hex);
  flat(footprint(b, 0, 0, half, half).points, y, PAD);
  const r0 = half * 0.82;
  const r1 = r0 - 0.5;
  const n = 28;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2;
    const a1 = ((i + 1) / n) * Math.PI * 2;
    flat([local(b, Math.cos(a0) * r1, Math.sin(a0) * r1), local(b, Math.cos(a1) * r1, Math.sin(a1) * r1), local(b, Math.cos(a1) * r0, Math.sin(a1) * r0), local(b, Math.cos(a0) * r0, Math.sin(a0) * r0)], y + 0.03, PAD_MARK);
  }
  const h = half * 0.42;
  const bar = 0.45;
  flat(footprint(b, 0, 0, bar, h, -h * 0.62, 0).points, y + 0.03, PAD_MARK);
  flat(footprint(b, 0, 0, bar, h, h * 0.62, 0).points, y + 0.03, PAD_MARK);
  flat(footprint(b, 0, 0, h * 0.62, bar).points, y + 0.03, PAD_MARK);
}

export function tower(w: MeshWriter, b: BuildingSpec): void {
  const r = mulberry32(b.seed + 53);
  const podium = b.podium ?? { floors: 3, inset: 4 };
  const podiumTop = b.base + b.groundH + (podium.floors - 1) * b.floorH + 1.2;
  const base = footprint(b);
  const podiumFacade = (face: Face): Facade => ({
    floorH: b.floorH,
    bay: 1.8,
    winW: 1.7,
    winH: 2.3,
    sill: 0.6,
    groundH: b.groundH,
    top: podiumTop - b.base - 1.2,
    glass: b.glass,
    balcony: false,
    shop: face === 'front',
  });
  w.prism(base.points, b.base, podiumTop, b.curtain ? b.wall : PODIUM_WALL, b.base, b.seed, facades(b, base.faces, podiumFacade), true, TOWER_ROOF);

  const top = b.base + b.height;
  const half = Math.min(b.halfAlong, b.halfAcross) - podium.inset;
  const step = between(r, 2.5, 5);
  let inset = podium.inset;
  if (b.height > 90 && half - step >= MIN_HALF_M && r() < 0.45) {
    // Stepped back once, on a floor line, so the last windows below are whole.
    const floors = Math.round(((top - b.base - b.groundH) * between(r, 0.6, 0.78)) / b.floorH);
    const split = b.base + b.groundH + floors * b.floorH;
    const lower = footprint(b, inset, b.chamfer);
    w.prism(lower.points, podiumTop, split, b.wall, b.base, b.seed, facades(b, lower.faces), true, TOWER_ROOF);
    inset += step;
    const upper = footprint(b, inset, b.chamfer);
    w.prism(upper.points, split, top, b.wall, b.base, b.seed, facades(b, upper.faces), true, TOWER_ROOF);
  } else {
    const shaft = footprint(b, inset, b.chamfer);
    w.prism(shaft.points, podiumTop, top, b.wall, b.base, b.seed, facades(b, shaft.faces), true, TOWER_ROOF);
  }

  // Crown: a screen of louvres round the plant on the roof.
  const crownH = between(r, 4, 7);
  const crownInset = inset + between(r, 1, 2.5);
  const crown = footprint(b, crownInset, b.chamfer);
  const louvre: Facade = { floorH: 0.6, bay: 1, winW: 0.96, winH: 0.32, sill: 0.14, groundH: top - b.base, top: top - b.base + crownH, glass: 6, balcony: false, shop: false };
  w.prism(crown.points, top, top + crownH, b.wall, b.base, b.seed, crown.faces.map(() => louvre), true, TOWER_ROOF);
  const roof = top + crownH;
  if (roof - b.base >= WARNING_FROM_M) {
    for (const [x, z] of crown.points.filter((_, i) => b.chamfer === 0 || i % 2 === 0)) {
      const s = 0.25;
      w.prism([[x - s, z - s], [x + s, z - s], [x + s, z + s], [x - s, z + s]], roof, roof + 0.5, WARNING_LIGHT, b.base, b.seed, []);
    }
  }
  const padHalf = Math.min(10, Math.min(b.halfAlong, b.halfAcross) - crownInset - 1);
  if (roof - b.base >= HELIPAD_FROM_M && padHalf >= 6) helipad(w, b, roof + 0.03, padHalf);
}
