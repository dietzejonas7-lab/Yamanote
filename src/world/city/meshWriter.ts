/**
 * Collects the city's flat-shaded faces into one geometry per chunk and
 * material: walls with the facade attributes the facade material reads
 * (src/world/city/facadeMaterial.ts), caps and sloped faces without windows.
 */
import { BufferAttribute, BufferGeometry, Color } from 'three';
import { styleCode, type Facade } from './facade.ts';

export type Vec3 = readonly [number, number, number];

const colourCache = new Map<number, [number, number, number]>();
/** Linear RGB of an sRGB hex colour. */
export function linear(hex: number): [number, number, number] {
  let c = colourCache.get(hex);
  if (!c) {
    const col = new Color(hex);
    c = [col.r, col.g, col.b];
    colourCache.set(hex, c);
  }
  return c;
}

const START_VERTICES = 8192;

export class MeshWriter {
  private cap = START_VERTICES;
  private pos = new Float32Array(3 * START_VERTICES);
  private nor = new Float32Array(3 * START_VERTICES);
  private col = new Float32Array(3 * START_VERTICES);
  private wall = new Float32Array(4 * START_VERTICES);
  private fac = new Float32Array(4 * START_VERTICES);
  private fac2 = new Float32Array(4 * START_VERTICES);
  private idx = new Uint32Array(6 * START_VERTICES);
  private idxLength = 0;
  private count = 0;

  get vertexCount(): number {
    return this.count;
  }

  private grow(): void {
    const more = (a: Float32Array) => {
      const b = new Float32Array(a.length * 2);
      b.set(a);
      return b;
    };
    this.pos = more(this.pos);
    this.nor = more(this.nor);
    this.col = more(this.col);
    this.wall = more(this.wall);
    this.fac = more(this.fac);
    this.fac2 = more(this.fac2);
    this.cap *= 2;
  }

  private index(a: number, b: number, c: number): void {
    if (this.idxLength + 3 > this.idx.length) {
      const next = new Uint32Array(this.idx.length * 2);
      next.set(this.idx);
      this.idx = next;
    }
    this.idx[this.idxLength++] = a;
    this.idx[this.idxLength++] = b;
    this.idx[this.idxLength++] = c;
  }

  private vertex(p: Vec3, n: Vec3, c: readonly number[], u: number, v: number, uMax: number, seed: number, f?: Facade): number {
    if (this.count >= this.cap) this.grow();
    const i = this.count;
    const i3 = i * 3;
    const i4 = i * 4;
    this.pos[i3] = p[0];
    this.pos[i3 + 1] = p[1];
    this.pos[i3 + 2] = p[2];
    this.nor[i3] = n[0];
    this.nor[i3 + 1] = n[1];
    this.nor[i3 + 2] = n[2];
    this.col[i3] = c[0]!;
    this.col[i3 + 1] = c[1]!;
    this.col[i3 + 2] = c[2]!;
    this.wall[i4] = u;
    this.wall[i4 + 1] = v;
    this.wall[i4 + 2] = uMax;
    this.wall[i4 + 3] = seed;
    if (f) {
      this.fac[i4] = f.floorH;
      this.fac[i4 + 1] = f.bay;
      this.fac[i4 + 2] = f.winW;
      this.fac[i4 + 3] = f.winH;
      this.fac2[i4] = f.groundH;
      this.fac2[i4 + 1] = f.top;
      this.fac2[i4 + 2] = f.sill;
      this.fac2[i4 + 3] = styleCode(f);
    } else {
      this.fac[i4] = 0;
      this.fac[i4 + 1] = 1;
      this.fac[i4 + 2] = 0;
      this.fac[i4 + 3] = 0;
      this.fac2[i4] = 0;
      this.fac2[i4 + 1] = 0;
      this.fac2[i4 + 2] = 0;
      this.fac2[i4 + 3] = 0;
    }
    return this.count++;
  }

  /**
   * A vertical wall from (x0, z0) to (x1, z1) between heights y0 and y1,
   * facing away from (cx, cz). `base` is the building's ground level (window
   * heights count from it); window bays are centred on the wall.
   */
  wallQuad(x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, cx: number, cz: number, hex: number, base: number, seed: number, f?: Facade): void {
    let dx = x1 - x0;
    let dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (len < 1e-6 || y1 <= y0) return;
    const mx = (x0 + x1) / 2 - cx;
    const mz = (z0 + z1) / 2 - cz;
    // Counter-clockwise seen from outside: the face normal (−dz, 0, dx) must point away from the centre.
    if (-dz * mx + dx * mz < 0) {
      [x0, z0, x1, z1] = [x1, z1, x0, z0];
      dx = -dx;
      dz = -dz;
    }
    const n: Vec3 = [-dz / len, 0, dx / len];
    const c = linear(hex);
    const bays = f && f.bay > 0 ? Math.floor(len / f.bay) : 0;
    const uMax = f ? bays * f.bay : 0;
    const u0 = -(len - uMax) / 2;
    const s = seed % 997;
    const a = this.vertex([x0, y0, z0], n, c, u0, y0 - base, uMax, s, f);
    this.vertex([x1, y0, z1], n, c, u0 + len, y0 - base, uMax, s, f);
    this.vertex([x1, y1, z1], n, c, u0 + len, y1 - base, uMax, s, f);
    this.vertex([x0, y1, z0], n, c, u0, y1 - base, uMax, s, f);
    this.index(a, a + 1, a + 2);
    this.index(a, a + 2, a + 3);
  }

  /**
   * A planar convex polygon (points in order). Its face looks up, or down, or
   * towards the direction `facing` (x, y, z) when one is given.
   */
  polygon(points: readonly Vec3[], hex: number | readonly number[], facing: 'up' | 'down' | Vec3 = 'up'): void {
    if (points.length < 3) return;
    const [p0, p1, p2] = points as [Vec3, Vec3, Vec3];
    const ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2];
    const bx = p2[0] - p0[0], by = p2[1] - p0[1], bz = p2[2] - p0[2];
    let nx = ay * bz - az * by;
    let ny = az * bx - ax * bz;
    let nz = ax * by - ay * bx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l;
    ny /= l;
    nz /= l;
    const flip = facing === 'up' ? ny < 0 : facing === 'down' ? ny > 0 : nx * facing[0] + ny * facing[1] + nz * facing[2] < 0;
    const pts = flip ? [...points].reverse() : points;
    const n: Vec3 = flip ? [-nx, -ny, -nz] : [nx, ny, nz];
    const c = typeof hex === 'number' ? linear(hex) : hex;
    const first = this.vertexCount;
    for (const p of pts) this.vertex(p, n, c, 0, 0, 0, 0);
    for (let i = 1; i + 1 < pts.length; i++) this.index(first, first + i, first + i + 1);
  }

  /** A box-like prism: walls round a convex footprint (x/z, in order) from y0 to y1, with a top cap. */
  prism(footprint: readonly (readonly [number, number])[], y0: number, y1: number, hex: number, base: number, seed: number, facades: readonly (Facade | undefined)[], top = true, roofHex = hex): void {
    const cx = footprint.reduce((s, p) => s + p[0], 0) / footprint.length;
    const cz = footprint.reduce((s, p) => s + p[1], 0) / footprint.length;
    footprint.forEach((p, i) => {
      const q = footprint[(i + 1) % footprint.length]!;
      this.wallQuad(p[0], p[1], q[0], q[1], y0, y1, cx, cz, hex, base, seed, facades[i]);
    });
    if (top) this.polygon(footprint.map(([x, z]): Vec3 => [x, y1, z]), roofHex);
  }

  toGeometry(): BufferGeometry {
    const n = this.count;
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(this.pos.slice(0, n * 3), 3));
    g.setAttribute('normal', new BufferAttribute(this.nor.slice(0, n * 3), 3));
    g.setAttribute('color', new BufferAttribute(this.col.slice(0, n * 3), 3));
    g.setAttribute('aWall', new BufferAttribute(this.wall.slice(0, n * 4), 4));
    g.setAttribute('aFacade', new BufferAttribute(this.fac.slice(0, n * 4), 4));
    g.setAttribute('aFacade2', new BufferAttribute(this.fac2.slice(0, n * 4), 4));
    const idx = this.idx.subarray(0, this.idxLength);
    g.setIndex(new BufferAttribute(n > 65535 ? idx.slice() : Uint16Array.from(idx), 1));
    g.computeBoundingSphere();
    return g;
  }
}
