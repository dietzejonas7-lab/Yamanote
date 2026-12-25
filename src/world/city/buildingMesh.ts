/**
 * Writes one building of the city into a mesh writer: the walls with their
 * facades, balconies and open corridors as boxes in front of the walls, the
 * roof; towers in src/world/city/towerMesh.ts.
 */
import type { BuildingSpec } from './buildingSpec.ts';
import { facadeOf, type Face, type Facade } from './facade.ts';
import { footprint } from './footprint.ts';
import { linear, type MeshWriter, type Vec3 } from './meshWriter.ts';
import { parapetRoof, pitchedRoof } from './roofs.ts';
import { tower } from './towerMesh.ts';
import { between, mulberry32 } from './rng.ts';

// PLACEHOLDER(city-buildings): sizes by eye.
const FLAT_HOUSE_ROOF = 0x6e6d6a;

export function facades(b: BuildingSpec, faces: readonly Face[], override?: (face: Face) => Facade | undefined): (Facade | undefined)[] {
  return faces.map((f) => (override ? override(f) : facadeOf(b, f)));
}

/** Balconies (front) or open corridors (back): a box in front of the wall, railings drawn by its facade. */
function galleryBox(w: MeshWriter, b: BuildingSpec, face: 'front' | 'back', from: number): void {
  const r = mulberry32(b.seed + (face === 'front' ? 41 : 43));
  const depth = face === 'front' ? between(r, 1.0, 1.6) : between(r, 1.1, 1.4);
  const dir = face === 'front' ? b.front : -b.front;
  const ha = b.halfAlong - between(r, 0.2, 0.6);
  const cn = dir * (b.halfAcross + depth / 2);
  const fp = footprint(b, 0, 0, ha, depth / 2, 0, cn);
  const y0 = b.base + from;
  const y1 = b.base + b.windowTop + 0.15;
  if (y1 - y0 < 2) return;
  const f = facadeOf(b, face, true);
  // The edge against the wall stays open: index 0 is the box's right edge, 2 its left.
  const against = dir === 1 ? 0 : 2;
  const [cx, cz] = [fp.points.reduce((s, t) => s + t[0], 0) / 4, fp.points.reduce((s, t) => s + t[1], 0) / 4];
  fp.points.forEach((p, i) => {
    if (i === against) return;
    const q = fp.points[(i + 1) % fp.points.length]!;
    w.wallQuad(p[0], p[1], q[0], q[1], y0, y1, cx, cz, b.trim, b.base, b.seed, f);
  });
  w.polygon(fp.points.map(([x, z]): Vec3 => [x, y1, z]), b.trim);
  w.polygon(fp.points.map(([x, z]): Vec3 => [x, y0, z]), linear(b.trim).map((c) => c * 0.7), 'down');
}

export function writeBuilding(w: MeshWriter, b: BuildingSpec): void {
  if (b.kind === 'tower') {
    tower(w, b);
    return;
  }
  const fp = footprint(b);
  const pitched = b.roof === 'gable' || b.roof === 'hip';
  const parapet = b.roof === 'parapet' ? b.height - b.windowTop : 0;
  const flatTop = pitched ? false : !(b.roof === 'parapet' && b.detail > 0);
  w.prism(fp.points, b.base, b.base + b.height, b.wall, b.base, b.seed, facades(b, fp.faces), flatTop, b.roof === 'flat' ? FLAT_HOUSE_ROOF : 0x8f8d88);
  if (pitched) pitchedRoof(w, b);
  else if (!flatTop) parapetRoof(w, b, parapet);
  if (b.balcony && b.detail > 0) {
    galleryBox(w, b, 'front', b.kind === 'apartment' ? b.groundH + b.floorH : b.groundH);
    if (b.corridor) galleryBox(w, b, 'back', b.kind === 'apartment' ? b.groundH + b.floorH : b.groundH);
  }
}
