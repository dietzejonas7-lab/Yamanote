/**
 * Headlights of the E259 cab cars (2023 colours), shapes after the mod
 * close-ups, size after photos: an upright pentagonal recess in the face
 * with bevelled walls (inner edge long and upright, bottom falling towards
 * the centre panel), two round lamps (bezel, reflector bowl, bulb) and a
 * wedge of red LED dots, the tail lamp, under the lower lamp. The game
 * lights the bulbs ('lamp') at the leading end and the LEDs ('tailLamp') at the rear.
 * PLACEHOLDER(e259-front): sizes measured on the photos and screenshots (≈).
 */
import type { BufferGeometry } from 'three';
import type { MaterialName } from '../materials.ts';
import type { Parts } from '../parts.ts';
import type { Pt } from '../profile.ts';
import { type FaceZ, rows } from './facePatch.ts';
import { MeshBuilder, mirrorX, type P3 } from './mesh.ts';

export const HEADLIGHT = {
  /** Centre on the face (left housing, x > 0) and half size. */
  x: 1.0,
  y: 2.47,
  halfW: 0.135,
  halfH: 0.36,
  /** The bottom edge falls this much from the outer to the inner corner; the outer edge leans out downwards by `lean`. */
  slant: 0.2,
  lean: 0.04,
  depth: 0.06,
  /** Wall widths, edge by edge: top, outer, bottom, inner chamfer, inner. */
  walls: [0.04, 0.035, 0.03, 0.025, 0.025],
  /** Lamps: centre (u outwards, v up from the housing centre) and bezel radius; the lower one is larger. */
  lamps: [
    [-0.012, 0.165, 0.078],
    [-0.008, -0.045, 0.092],
  ],
  /** LED dots: count per row from the top, pitch, dot size. */
  leds: { rows: [10, 8, 6, 3], pitchU: 0.0125, pitchV: 0.0155, size: 0.0085 },
} as const;

/** Housing outline in local coordinates (u outwards, v up), clockwise. */
function outline(): Pt[] {
  const { halfW: w, halfH: h, slant, lean } = HEADLIGHT;
  return [
    [-w, h + 0.015],
    [w - lean, h - 0.015],
    [w, -h + slant],
    [-w + 0.03, -h],
    [-w, -h + 0.025],
  ];
}

/** Outline with every edge moved inwards by its own distance (clockwise polygon). */
function inset(poly: Pt[], d: readonly number[]): Pt[] {
  const n = poly.length;
  const line = (i: number) => {
    const [a, b] = [poly[i]!, poly[(i + 1) % n]!];
    const e: Pt = [b[0] - a[0], b[1] - a[1]];
    const l = Math.hypot(e[0], e[1]);
    const p: Pt = [a[0] + (e[1] / l) * d[i]!, a[1] - (e[0] / l) * d[i]!];
    return { p, e };
  };
  const cross = (a: Pt, b: Pt) => a[0] * b[1] - a[1] * b[0];
  return poly.map((_, i) => {
    const [l1, l2] = [line((i + n - 1) % n), line(i)];
    const s = cross([l2.p[0] - l1.p[0], l2.p[1] - l1.p[1]], l2.e) / cross(l1.e, l2.e);
    return [l1.p[0] + s * l1.e[0], l1.p[1] + s * l1.e[1]];
  });
}

/** The hole the housing leaves in the face (left side, face coordinates) and the rows the face must use round it. */
export function headlightHole(): { poly: Pt[]; rows: number[] } {
  const poly = outline().map(([u, v]): Pt => [HEADLIGHT.x + u, HEADLIGHT.y + v]);
  const ys = poly.map(([, y]) => y);
  return { poly, rows: rows(Math.min(...ys), Math.max(...ys), 0.025, ys) };
}

/** Both headlights; the face (face.ts) leaves the hole from headlightHole() open. */
export function addHeadlights(parts: Parts, zOf: FaceZ): void {
  const h = HEADLIGHT;
  const e = 1e-3;
  const dzdx = (zOf(h.x + e, h.y) - zOf(h.x - e, h.y)) / (2 * e);
  const k = Math.hypot(dzdx, 1);
  const n: P3 = [-dzdx / k, 0, 1 / k];
  const t: P3 = [1 / k, 0, dzdx / k];
  const face = (u: number, v: number): P3 => [h.x + u, h.y + v, zOf(h.x + u, h.y + v)];
  /** Point on the back of the recess (face pushed back by the depth), `lift` m in front of it. */
  const back = (u: number, v: number, lift = 0): P3 => {
    const p = face(u, v);
    return [p[0] + n[0] * (lift - h.depth), p[1], p[2] + n[2] * (lift - h.depth)];
  };
  const out = outline();
  const inn = inset(out, h.walls);
  const hole = headlightHole();
  const mesh = new Map<MaterialName, MeshBuilder>();
  const get = (m: MaterialName) => mesh.get(m) ?? mesh.set(m, new MeshBuilder()).get(m)!;
  const [cu, cv] = [inn.reduce((s, p) => s + p[0], 0) / inn.length, inn.reduce((s, p) => s + p[1], 0) / inn.length];

  // Walls edge by edge (sharp corners), on the face through the same points as the face's own rows.
  const backRing: P3[] = [];
  out.forEach((a, i) => {
    const b = out[(i + 1) % out.length]!;
    const [ia, ib] = [inn[i]!, inn[(i + 1) % inn.length]!];
    const fs = [0, ...hole.rows.map((y) => (y - h.y - a[1]) / (b[1] - a[1])).filter((f) => f > 1e-9 && f < 1 - 1e-9).sort((p, q) => p - q), 1];
    const lerp = (p: Pt, q: Pt, f: number): Pt => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
    const rim = fs.map((f) => face(...lerp(a, b, f)));
    const bottom = fs.map((f) => back(...lerp(ia, ib, f)));
    // Hint: towards the middle of the recess and forwards.
    const [du, dv] = [cu - (a[0] + b[0]) / 2, cv - (a[1] + b[1]) / 2];
    get('nexHousing').strip(rim, bottom, () => [t[0] * du + n[0] * 0.3, dv, t[2] * du + n[2] * 0.3]);
    backRing.push(...bottom.slice(0, -1));
  });
  get('black').fan(back(cu, cv), backRing, n);

  // Lamps on the back of the recess, facing along its normal.
  const ring = (u: number, v: number, r: number, lift: number): P3[] => {
    const c = back(u, v, lift);
    return Array.from({ length: 25 }, (_, i) => {
      const a = (2 * Math.PI * i) / 24;
      return [c[0] + t[0] * r * Math.cos(a), c[1] + r * Math.sin(a), c[2] + t[2] * r * Math.cos(a)];
    });
  };
  for (const [u, v, r] of h.lamps) {
    const radial = (row: P3[], sign: number) => (i: number): P3 => {
      const c = back(u, v);
      const p = row[i]!;
      return [sign * (p[0] - c[0]), sign * (p[1] - c[1]), sign * (p[2] - c[2])];
    };
    const front = 0.03;
    const rIn = r - 0.016;
    const rim = ring(u, v, r, front);
    get('nexHousing')
      .strip(ring(u, v, r, -0.004), rim, radial(rim, 1))
      .strip(rim, ring(u, v, rIn, front), () => n);
    // Reflector bowl, open to the front.
    const bowl: [number, number][] = [
      [rIn, front],
      [rIn * 0.7, 0.018],
      [rIn * 0.4, 0.011],
      [0.024, 0.008],
    ];
    for (let i = 0; i + 1 < bowl.length; i++) {
      const [a, b] = [ring(u, v, ...bowl[i]!), ring(u, v, ...bowl[i + 1]!)];
      get('nexReflector').strip(a, b, (j) => {
        const q = radial(a, -1)(j);
        return [q[0] + n[0] * r, q[1], q[2] + n[2] * r];
      });
    }
    get('nexReflector').fan(back(u, v, 0.008), ring(u, v, 0.024, 0.008).slice(0, -1), n);
    // Bulb in the middle: the part the game lights at the leading end.
    const bulb = ring(u, v, 0.022, 0.024);
    get('lamp')
      .strip(ring(u, v, 0.022, 0.006), bulb, radial(bulb, 1))
      .fan(back(u, v, 0.024), bulb.slice(0, -1), n);
  }

  // Tail lamp: rows of LED dots, all starting at the inner end, shorter downwards (a wedge).
  const l = h.leds;
  const [lu, lv, lr] = h.lamps[1];
  const [u0, v0] = [lu - 0.05, lv - lr - 0.014];
  l.rows.forEach((count, j) => {
    for (let i = 0; i < count; i++) {
      const [u, v, s] = [u0 + i * l.pitchU, v0 - j * l.pitchV, l.size / 2];
      get('tailLamp').strip([back(u - s, v - s, 0.002), back(u + s, v - s, 0.002)], [back(u - s, v + s, 0.002), back(u + s, v + s, 0.002)], () => n);
    }
  });

  for (const [material, builder] of mesh) {
    const g: BufferGeometry = builder.geometry();
    parts.add(material, [g, mirrorX(g)]);
  }
}
