/**
 * The face of the E259 cab cars (2023 colours): silver centre panel
 * (gangway door) between white cheeks, upright pentagonal headlight
 * housings with two round lamps and a red LED strip, the windscreen under
 * the dark canopy, white pillars beside it that run out over the face edge
 * into the brow of the canopy, the cab side windows wrapping round the
 * corners below them. After photos of Ne003/Ne007/Ne010 (Wikimedia Commons)
 * and the mod screenshots (shapes only).
 * PLACEHOLDER(e259-front): proportions measured on the photos (≈).
 */
import type { Parts } from '../parts.ts';
import type { Pt } from '../profile.ts';
import { at, type FaceZ, facePatch, rows } from './facePatch.ts';

export const FACE = {
  /** Plan: the corners round off from the panel edge to the side. */
  cornerR: 0.75,
  bulge: 0.06,
  /** Windscreen foot; above it the face leans back and curves over into the canopy. */
  screenFoot: 3.38,
  screenTop: 3.97,
  leanLinear: 0.5,
  leanCurve: 1.0,
  /** Centre panel (gangway door). */
  panelHalf: 0.735,
  panelBottom: 1.1,
  /** White pillar beside the windscreen; the windscreen widens upwards. */
  pillar: 0.14,
  screenSpread: 0.15,
  /** Lower edge of the cab side windows where they wrap onto the face. */
  sill: 3.15,
};
/** The face stands this far behind the end of the body length; bumpers and skirt reach out to it. */
export const FACE_BACK_M = 0.25;
/** Headlight housing: centre and half size; the bottom edge falls towards the panel. */
const HEADLIGHT = { x: 1.0, y: 2.47, halfW: 0.115, halfH: 0.345, slant: 0.13 };

export function smoothstep(a: number, b: number, v: number): number {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** How far the face lies behind its foremost line at (x, y); w = body half-width. */
function setback(x: number, y: number, w: number): number {
  const over = Math.max(0, Math.abs(x) - (w - FACE.cornerR));
  const plan = FACE.cornerR - Math.sqrt(Math.max(0, FACE.cornerR ** 2 - over ** 2)) + FACE.bulge * (x / w) ** 2;
  const rise = Math.max(0, y - FACE.screenFoot);
  return plan + FACE.leanLinear * rise + FACE.leanCurve * rise * rise;
}

/** The face surface z(x, y) of a cab whose body ends at zTip. */
export function faceZ(zTip: number, w: number): FaceZ {
  return (x, y) => zTip - FACE_BACK_M - setback(x, y, w);
}

/** Half-width at height y of a right-half profile going up (x ≥ 0). */
export function halfWidth(pts: readonly (readonly number[])[]): (y: number) => number {
  return (y) => {
    for (let i = 1; i < pts.length; i++) {
      const [xa, ya] = pts[i - 1] as [number, number];
      const [xb, yb] = pts[i] as [number, number];
      if (y <= yb) return yb === ya ? xb : xa + ((xb - xa) * (y - ya)) / (yb - ya);
    }
    return 0;
  };
}

const innerRaw = (y: number) => FACE.panelHalf + 0.03 + FACE.screenSpread * Math.max(0, y - FACE.screenFoot);
const pillarRaw = (y: number) => innerRaw(y) + FACE.pillar;

/** Where the pillar's outer (e1) and inner (e2) edge run out over the face edge: the brow of the canopy there. */
export interface FaceEdges {
  e1: number;
  e2: number;
}

export function faceEdges(hw: (y: number) => number, yTop: number): FaceEdges {
  const cross = (raw: (y: number) => number) => {
    let [a, b] = [FACE.sill, yTop];
    for (let i = 0; i < 40; i++) {
      const m = (a + b) / 2;
      if (raw(m) >= hw(m)) b = m;
      else a = m;
    }
    return b;
  };
  return { e1: cross(pillarRaw), e2: cross(innerRaw) };
}

/** Fills a convex polygon (x, y) on the face. */
function polygon(parts: Parts, material: Parameters<Parts['add']>[0], poly: Pt[], zOf: FaceZ, lift: number): void {
  const ys = poly.map(([, y]) => y);
  const span = (y: number): [number, number] => {
    const xs: number[] = [];
    poly.forEach(([xa, ya], i) => {
      const [xb, yb] = poly[(i + 1) % poly.length]!;
      if ((y - ya) * (y - yb) <= 0 && ya !== yb) xs.push(xa + ((xb - xa) * (y - ya)) / (yb - ya));
    });
    return xs.length ? [Math.min(...xs), Math.max(...xs)] : [0, 0];
  };
  const r = rows(Math.min(...ys) + 1e-4, Math.max(...ys) - 1e-4, 0.02, ys);
  parts.add(material, facePatch(r, (y) => span(y)[0], (y) => span(y)[1], 6, zOf, lift));
}

/** Headlight at side ±1: bevelled housing, two lamps, red LED strip along the slanted bottom. */
function addHeadlight(parts: Parts, side: 1 | -1, zOf: FaceZ): void {
  const h = HEADLIGHT;
  const outline = (grow: number): Pt[] => {
    const [w, t, b] = [h.halfW + grow, h.halfH + grow, h.halfH + grow];
    // Inner edge (towards the panel) long and upright, outer edge shorter, bottom falling inwards.
    const pts: Pt[] = [
      [-w, t + 0.015],
      [w, t - 0.015],
      [w, -b + h.slant],
      [-w + 0.05, -b],
      [-w, -b + 0.03],
    ];
    return pts.map(([x, y]): Pt => [side * (h.x + x), h.y + y]);
  };
  polygon(parts, 'bogie', outline(0.025), zOf, 0.004);
  polygon(parts, 'black', outline(0), zOf, 0.008);
  for (const dy of [0.13, -0.06]) {
    const r = 0.072;
    const xc = side * (h.x - 0.005);
    const yc = h.y + dy;
    const half = (y: number) => r * Math.sqrt(Math.max(0, 1 - ((y - yc) / r) ** 2));
    parts.add('lamp', facePatch(rows(yc - r, yc + r, 0.012), (y) => xc - half(y), (y) => xc + half(y), 8, zOf, 0.014));
  }
  // LED strip parallel to the bottom edge.
  const yAt = (x: number) => h.y - h.halfH + 0.05 + ((h.slant - 0.03) * (x + h.halfW)) / (2 * h.halfW);
  const strip: Pt[] = [
    [-h.halfW + 0.03, yAt(-h.halfW + 0.03)],
    [h.halfW - 0.03, yAt(h.halfW - 0.03)],
    [h.halfW - 0.03, yAt(h.halfW - 0.03) + 0.04],
    [-h.halfW + 0.03, yAt(-h.halfW + 0.03) + 0.04],
  ];
  polygon(parts, 'red', strip.map(([x, y]): Pt => [side * (h.x + x), y]), zOf, 0.014);
}

/**
 * The face from yBottom to yTop, hw(y) its half-width (the last ring of the
 * nose), `ringYs` the heights of that ring's points.
 */
export function addFace(parts: Parts, hw: (y: number) => number, ringYs: number[], edges: FaceEdges, zOf: FaceZ): void {
  const f = FACE;
  const yBottom = Math.min(...ringYs);
  const yTop = Math.max(...ringYs);
  // The face is upright below the sill (rows only where its outline bends), curved above it.
  const lower = rows(yBottom, f.sill, 0.3, ringYs);
  parts.add('nexWhite', facePatch(lower, (y) => -hw(y), hw, 48, zOf));

  const upper = rows(f.sill, yTop, 0.04, [...ringYs, f.screenFoot, edges.e1, edges.e2]);
  const inner = (y: number) => Math.min(hw(y), innerRaw(y));
  const pillar = (y: number) => Math.min(hw(y), pillarRaw(y));
  // Right side, then mirrored (bounds swapped so that the patches keep facing forward).
  const band = (material: Parameters<Parts['add']>[0], a: (y: number) => number, b: (y: number) => number, cols: number) => {
    parts.add(material, facePatch(upper, a, b, cols, zOf));
    parts.add(material, facePatch(upper, (y) => -b(y), (y) => -a(y), cols, zOf));
  };
  band('nexWhite', inner, pillar, 4);
  band('glass', pillar, hw, 10);
  const mid = (y: number) => -inner(y);
  parts.add('nexWhite', facePatch(upper.filter((y) => y <= f.screenFoot), mid, inner, 20, zOf));
  parts.add('nexDark', facePatch(upper.filter((y) => y >= f.screenFoot), mid, inner, 40, zOf));
  // Windscreen: two panes on a black frame, three wipers parked at the foot.
  const glass = (y: number) => inner(y) - 0.05;
  const screen = rows(f.screenFoot + 0.04, f.screenTop, 0.03);
  parts.add('black', facePatch(rows(f.screenFoot, f.screenTop + 0.03, 0.03), (y) => -inner(y), inner, 30, zOf, 0.006));
  parts.add('glass', facePatch(screen, (y) => -glass(y), glass, 30, zOf, 0.012));
  parts.add('black', facePatch(screen, at(-0.012), at(0.012), 1, zOf, 0.018));
  for (const [a, b] of [
    [-0.64, -0.26],
    [-0.19, 0.19],
    [0.26, 0.64],
  ] as const) {
    parts.add('black', facePatch(rows(f.screenFoot + 0.06, f.screenFoot + 0.085, 0.03), at(a), at(b), 6, zOf, 0.03));
  }

  // Centre panel (gangway door): dark seam round it and down its middle.
  const p = f.panelHalf;
  parts.add('black', facePatch(rows(f.panelBottom - 0.03, f.screenFoot, 0.1), at(-p - 0.015), at(p + 0.015), 10, zOf, 0.008));
  parts.add('stainless', facePatch(rows(f.panelBottom, f.screenFoot - 0.03, 0.1), at(-p + 0.005), at(p - 0.005), 12, zOf, 0.02));
  parts.add('black', facePatch(rows(f.panelBottom, f.screenFoot - 0.03, 0.2), at(-0.006), at(0.006), 1, zOf, 0.026));
  for (const side of [1, -1] as const) addHeadlight(parts, side, zOf);
}
