/**
 * The city's ground: asphalt over all free land (the streets are what the
 * lots leave over), the lots a kerb higher in their own surface (paving,
 * parking with white bays, park and field green), centre lines on the wider
 * roads. One mesh per chunk, textured in world metres.
 */
import { BufferAttribute, BufferGeometry, type Texture, Mesh, MeshStandardMaterial } from 'three';
import { GROUND_BELOW_RAIL_M } from '../trackConstants.ts';
import type { CityLayout } from './cityLayout.ts';
import type { Lot } from './cityLots.ts';
import type { Interval } from './railwayLand.ts';
import { LOT_TOP_M } from './buildingSpec.ts';
import { linear } from './meshWriter.ts';
import { ROAD_TEXTURE_GREY } from './cityTextures.ts';

// PLACEHOLDER(city-ground): colours by eye.
const ROAD = 0x5d5d5a;
const LOT_COLOURS: Record<Lot['kind'], number> = {
  house: 0x868a74,
  apartment: 0x98958b,
  mansion: 0xaaa79f,
  mixed: 0xa5a29a,
  office: 0xb2afa7,
  store: 0xa8a59d,
  tower: 0xbab6ad,
  parking: 0x4f4f4d,
  park: 0x5f7040,
  field: 0x6d6a45,
  square: 0xc2beb4,
};
const LINE = 0xd8d8d0;
/** Asphalt texture tile and its mean colour (vertex colours are divided by it). */
const TILE_M = 8;
const TEXTURE_MEAN = linear(ROAD_TEXTURE_GREY * 0x010101);
const STEP_M = 5;
const ROAD_Y = -GROUND_BELOW_RAIL_M;
const LINE_Y = ROAD_Y + 0.02;

export function createGroundMaterial(asphalt: Texture): MeshStandardMaterial {
  return new MeshStandardMaterial({ map: asphalt, vertexColors: true, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
}

export class GroundWriter {
  readonly pos: number[] = [];
  readonly col: number[] = [];
  readonly idx: number[] = [];

  quad(pts: readonly (readonly [number, number])[], y: number, hex: number): void {
    const c = linear(hex).map((v, i) => v / TEXTURE_MEAN[i]!);
    const first = this.pos.length / 3;
    for (const [x, z] of pts) {
      this.pos.push(x, y, z);
      this.col.push(c[0]!, c[1]!, c[2]!);
    }
    // Faces up whatever the order of the corners.
    const [a, b, d] = pts as [readonly [number, number], readonly [number, number], readonly [number, number]];
    const up = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) < 0;
    for (let i = 1; i + 1 < pts.length; i++) this.idx.push(first, up ? first + i : first + i + 1, up ? first + i + 1 : first + i);
  }

  toGeometry(): BufferGeometry {
    const n = this.pos.length / 3;
    const uv = new Float32Array(n * 2);
    const nor = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      uv[i * 2] = this.pos[i * 3]! / TILE_M;
      uv[i * 2 + 1] = this.pos[i * 3 + 2]! / TILE_M;
      nor[i * 3 + 1] = 1;
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('normal', new BufferAttribute(nor, 3));
    g.setAttribute('uv', new BufferAttribute(uv, 2));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.col), 3));
    g.setIndex(new BufferAttribute(n > 65535 ? new Uint32Array(this.idx) : new Uint16Array(this.idx), 1));
    g.computeBoundingSphere();
    return g;
  }
}

const overlaps = (a: Interval, b: Interval) => a.lo < b.hi && b.lo < a.hi;

/** Asphalt over the free land between s0 and s1, sample to sample. */
export function asphalt(w: GroundWriter, layout: CityLayout, s0: number, s1: number): void {
  const { frame } = layout.land;
  const n = Math.max(1, Math.ceil((s1 - s0) / STEP_M));
  let prev = layout.land.free(s0);
  let sp = s0;
  for (let i = 1; i <= n; i++) {
    const s = s0 + ((s1 - s0) * i) / n;
    const next = layout.land.free(s);
    for (const a of prev) {
      for (const b of next) {
        if (!overlaps(a, b)) continue;
        w.quad([frame.point(sp, a.lo), frame.point(s, b.lo), frame.point(s, b.hi), frame.point(sp, a.hi)], ROAD_Y, ROAD);
      }
    }
    prev = next;
    sp = s;
  }
}

/** The lot's surface, cut along s so it follows a curve. */
export function lotTop(w: GroundWriter, layout: CityLayout, lot: Lot): void {
  const { frame } = layout.land;
  const li = lot.side * lot.inner;
  const lo = lot.side * lot.outer;
  const n = Math.max(1, Math.ceil((lot.sb - lot.sa) / 10));
  for (let i = 0; i < n; i++) {
    const a = lot.sa + ((lot.sb - lot.sa) * i) / n;
    const b = lot.sa + ((lot.sb - lot.sa) * (i + 1)) / n;
    w.quad([frame.point(a, li), frame.point(b, li), frame.point(b, lo), frame.point(a, lo)], LOT_TOP_M, LOT_COLOURS[lot.kind]);
  }
  if (lot.kind === 'parking') {
    // White lines between the parking bays, square to the street the lot faces.
    const bay = 2.5;
    const len = Math.min(5, (lot.outer - lot.inner) * 0.45);
    const d0 = lot.facing === 'in' ? lot.inner + 0.5 : lot.outer - 0.5 - len;
    const k = Math.max(0.35, 1 - frame.curvature(lot.sa) * lot.side * d0);
    for (let s = lot.sa + bay / k; s < lot.sb - 0.5 / k; s += bay / k) {
      const ds = 0.06 / k;
      w.quad([frame.point(s - ds, lot.side * d0), frame.point(s + ds, lot.side * d0), frame.point(s + ds, lot.side * (d0 + len)), frame.point(s - ds, lot.side * (d0 + len))], LOT_TOP_M + 0.01, LINE);
    }
  }
}

/** Dashed centre lines on the wider streets between the rows and on the major cross roads. */
export function centreLines(w: GroundWriter, layout: CityLayout, s0: number, s1: number): void {
  const { frame } = layout.land;
  const isFree = (s: number, l: number) => layout.land.free(s).some((iv) => iv.lo <= l && iv.hi >= l);
  for (const row of layout.rows) {
    if (row.streetOut < 8) continue;
    const l = row.side * (row.outer + row.streetOut / 2);
    for (let s = Math.ceil(s0 / 8) * 8; s < s1; s += 8) {
      if (!isFree(s, l) || !isFree(s + 4, l)) continue;
      const k = Math.max(0.35, 1 - frame.curvature(s) * l);
      w.quad([frame.point(s, l - 0.08), frame.point(s + 4 / k, l - 0.08), frame.point(s + 4 / k, l + 0.08), frame.point(s, l + 0.08)], LINE_Y, LINE);
    }
  }
  for (const road of layout.roads) {
    if (road.s < s0 || road.s >= s1) continue;
    for (const side of [1, -1]) {
      for (let d = 30; d < 1200; d += 8) {
        if (!isFree(road.s, side * d) || !isFree(road.s, side * (d + 4))) continue;
        const k = Math.max(0.35, 1 - frame.curvature(road.s) * side * d);
        const ds = 0.08 / k;
        w.quad([frame.point(road.s - ds, side * d), frame.point(road.s + ds, side * d), frame.point(road.s + ds, side * (d + 4)), frame.point(road.s - ds, side * (d + 4))], LINE_Y, LINE);
      }
    }
  }
}

export function groundMesh(w: GroundWriter, material: MeshStandardMaterial): Mesh {
  const mesh = new Mesh(w.toGeometry(), material);
  mesh.name = 'city-ground';
  return mesh;
}
