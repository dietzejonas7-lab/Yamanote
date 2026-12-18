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
import type { MaterialName } from '../materials.ts';
import type { Parts } from '../parts.ts';
import type { Pt } from '../profile.ts';
import { at, type FaceZ, facePatch, rows } from './facePatch.ts';
import { decal, LIFT_M } from './sides.ts';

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
  panelBottom: 0.98,
  /** Thin white pillar beside the windscreen; the windscreen widens upwards. */
  pillar: 0.05,
  screenSpread: 0.15,
  /** Above sweepFrom the pillar sweeps outwards over the side window into the brow (k · rise²). */
  sweepFrom: 3.62,
  sweep: 2.3,
  /**
   * The cab side window shows on the face as an upright "ear" beside the
   * pillar (earWidth, rounded bottom at earFoot); from earTop it widens to
   * the face edge, which it reaches at sillEdge, the window sill there.
   */
  earFoot: 3.34,
  earWidth: 0.12,
  earTop: 3.6,
  sillEdge: 3.72,
  /** Rows of the face corners start here (white cheeks below the side window). */
  sill: 3.15,
};
/** The face stands this far behind the end of the body length; bumpers and skirt reach out to it. */
export const FACE_BACK_M = 0.25;
/**
 * Lettering on the centre panel (lettering.ts): "SERIES" over a large
 * "E259" from x0, their heights; "JR" and the set number low on the right.
 * Measured on the mod screenshots against the panel width. PLACEHOLDER(e259-lettering).
 */
export const FRONT_TEXT = { x0: -0.66, bottom: 2.45, big: 0.34, gap: 0.05, small: 0.125, top: 2.965, jrX0: 0.48, jrBase: 1.37, jr: 0.09, setBase: 1.27, set: 0.045 };
/** Crease along the top of the bumper bulge on the cheeks: height at the panel and at the face edge. */
const BUMPER_EDGE_M: [number, number] = [1.2, 1.27];
/** Fold near the top of the centre panel (mod screenshots). */
const PANEL_FOLD_M = 3.17;
/** Notch in the bottom of the centre panel over the coupler (half-width, top, depth of the pocket behind). */
export const NOTCH = { half: 0.4, top: 1.12, depth: 0.3 };
/** Headlight housing: centre and half size; the bottom edge falls towards the panel. */
const HEADLIGHT = { x: 1.0, y: 2.47, halfW: 0.12, halfH: 0.36, slant: 0.13 };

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
const pillarRaw = (y: number) => innerRaw(y) + FACE.pillar + FACE.sweep * Math.max(0, y - FACE.sweepFrom) ** 2;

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

/** Paint on the face: rows ys, x from x0(y) to x1(y), in the decal mesh of `layer`. */
export function onFace(parts: Parts, material: MaterialName, ys: number[], x0: (y: number) => number, x1: (y: number) => number, cols: number, zOf: FaceZ, layer: 1 | 2): void {
  parts.add(material, facePatch(ys, x0, x1, cols, zOf, LIFT_M * layer), decal(material, layer));
}

/** Left and right edge of a convex polygon (x, y) at height y. */
function spanOf(poly: Pt[]): (y: number) => [number, number] {
  const ys = poly.map(([, y]) => y);
  const [lo, hi] = [Math.min(...ys), Math.max(...ys)];
  return (yIn) => {
    const y = Math.min(hi - 1e-6, Math.max(lo + 1e-6, yIn));
    const xs: number[] = [];
    poly.forEach(([xa, ya], i) => {
      const [xb, yb] = poly[(i + 1) % poly.length]!;
      if ((y - ya) * (y - yb) <= 0 && ya !== yb) xs.push(xa + ((xb - xa) * (y - ya)) / (yb - ya));
    });
    return [Math.min(...xs), Math.max(...xs)];
  };
}

/** Fills a convex polygon on the face; with `hole` (inside it) only the ring between them. */
export function facePolygon(parts: Parts, material: MaterialName, poly: Pt[], zOf: FaceZ, layer: 1 | 2, hole?: Pt[], cols = 6, step = 0.02): void {
  const out = spanOf(poly);
  const ys = poly.map(([, y]) => y);
  const [lo, hi] = [Math.min(...ys), Math.max(...ys)];
  const extra = [...ys, ...(hole ?? []).map(([, y]) => y)];
  if (!hole) {
    onFace(parts, material, rows(lo, hi, step, extra), (y) => out(y)[0], (y) => out(y)[1], cols, zOf, layer);
    return;
  }
  const inn = spanOf(hole);
  const hy = hole.map(([, y]) => y);
  const [hlo, hhi] = [Math.min(...hy), Math.max(...hy)];
  onFace(parts, material, rows(lo, hlo, 0.02, extra), (y) => out(y)[0], (y) => out(y)[1], 6, zOf, layer);
  onFace(parts, material, rows(hhi, hi, 0.02, extra), (y) => out(y)[0], (y) => out(y)[1], 6, zOf, layer);
  const mid = rows(hlo, hhi, 0.02, extra);
  onFace(parts, material, mid, (y) => out(y)[0], (y) => inn(y)[0], 2, zOf, layer);
  onFace(parts, material, mid, (y) => inn(y)[1], (y) => out(y)[1], 2, zOf, layer);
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
  facePolygon(parts, 'bogie', outline(0.025), zOf, 1, outline(0));
  facePolygon(parts, 'black', outline(0), zOf, 1);
  for (const dy of [0.14, -0.06]) {
    const r = 0.08;
    const xc = side * (h.x - 0.005);
    const yc = h.y + dy;
    const half = (y: number) => r * Math.sqrt(Math.max(0, 1 - ((y - yc) / r) ** 2));
    onFace(parts, 'lamp', rows(yc - r, yc + r, 0.012), (y) => xc - half(y), (y) => xc + half(y), 8, zOf, 2);
  }
  // LED strip parallel to the bottom edge.
  const yAt = (x: number) => h.y - h.halfH + 0.05 + ((h.slant - 0.03) * (x + h.halfW)) / (2 * h.halfW);
  const strip: Pt[] = [
    [-h.halfW + 0.03, yAt(-h.halfW + 0.03)],
    [h.halfW - 0.03, yAt(h.halfW - 0.03)],
    [h.halfW - 0.03, yAt(h.halfW - 0.03) + 0.04],
    [-h.halfW + 0.03, yAt(-h.halfW + 0.03) + 0.04],
  ];
  facePolygon(parts, 'red', strip.map(([x, y]): Pt => [side * (h.x + x), y]), zOf, 2);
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
  // The coupler notch (NOTCH) leaves a hole in the bottom of the face.
  const lower = rows(NOTCH.top, f.sill, 0.3, ringYs);
  parts.add('nexWhite', facePatch(lower, (y) => -hw(y), hw, 48, zOf));
  const base = rows(yBottom, NOTCH.top, 0.3, ringYs);
  parts.add('nexWhite', facePatch(base, (y) => -hw(y), at(-NOTCH.half), 20, zOf));
  parts.add('nexWhite', facePatch(base, at(NOTCH.half), hw, 20, zOf));

  const ear = rows(f.earFoot, f.sillEdge, 0.015);
  const earRound = (y: number) => Math.sqrt(1 - Math.min(1, Math.max(0, (f.earFoot + f.earWidth - y) / f.earWidth)) ** 2);
  const upper = rows(f.sill, yTop, 0.04, [...ringYs, ...ear, f.screenFoot, edges.e1, edges.e2]);
  const inner = (y: number) => Math.min(hw(y), innerRaw(y));
  const pillar = (y: number) => Math.min(hw(y), pillarRaw(y));
  // Side window on the face: the ear, widening at its top to the face edge (white cheek outside it).
  const paneOut = (y: number) => {
    if (y <= f.earFoot) return pillar(y);
    const open = hw(y) - pillar(y);
    const wide = smoothstep(f.earTop, f.sillEdge, y);
    return pillar(y) + Math.min(open, f.earWidth * earRound(y) + (open - f.earWidth) * wide);
  };
  // Right side, then mirrored (bounds swapped so that the patches keep facing forward).
  const band = (material: MaterialName, a: (y: number) => number, b: (y: number) => number, cols: number) => {
    const mesh = material === 'glass' ? decal('glass') : material;
    parts.add(material, facePatch(upper, a, b, cols, zOf), mesh);
    parts.add(material, facePatch(upper, (y) => -b(y), (y) => -a(y), cols, zOf), mesh);
  };
  band('nexWhite', inner, pillar, 4);
  band('glass', pillar, paneOut, 6);
  band('nexWhite', paneOut, hw, 6);
  const mid = (y: number) => -inner(y);
  parts.add('nexWhite', facePatch(upper.filter((y) => y <= f.screenFoot), mid, inner, 20, zOf));
  parts.add('nexDark', facePatch(upper.filter((y) => y >= f.screenFoot), mid, inner, 40, zOf));
  // Windscreen: two panes in a black frame, three wipers parked at the foot.
  const glass = (y: number) => inner(y) - 0.05;
  const [foot, top] = [f.screenFoot + 0.04, f.screenTop];
  const screen = rows(foot, top, 0.03);
  onFace(parts, 'black', rows(f.screenFoot, foot, 0.04), (y) => -inner(y), inner, 30, zOf, 1);
  onFace(parts, 'black', rows(top, top + 0.03, 0.03), (y) => -inner(y), inner, 30, zOf, 1);
  onFace(parts, 'black', screen, (y) => -inner(y), (y) => -glass(y), 1, zOf, 1);
  onFace(parts, 'black', screen, glass, inner, 1, zOf, 1);
  onFace(parts, 'glass', screen, (y) => -glass(y), glass, 30, zOf, 1);
  onFace(parts, 'black', screen, at(-0.012), at(0.012), 1, zOf, 2);
  for (const [a, b] of [
    [-0.64, -0.26],
    [-0.19, 0.19],
    [0.26, 0.64],
  ] as const) {
    onFace(parts, 'black', rows(f.screenFoot + 0.06, f.screenFoot + 0.085, 0.03), at(a), at(b), 6, zOf, 2);
  }

  // Centre panel (gangway door): dark seam round it and down its middle.
  const p = f.panelHalf;
  const [pb, pt] = [f.panelBottom, f.screenFoot - 0.03];
  const sides = rows(pb, pt, 0.1);
  const n = NOTCH.half;
  for (const sign of [1, -1]) {
    const [a, b] = [sign * n, sign * (p + 0.015)];
    onFace(parts, 'black', rows(pb - 0.03, pb, 0.03), at(Math.min(a, b)), at(Math.max(a, b)), 4, zOf, 1);
    const [c, d] = [sign * n, sign * (p - 0.005)];
    onFace(parts, 'nexPanel', rows(pb, NOTCH.top, 0.1), at(Math.min(c, d)), at(Math.max(c, d)), 4, zOf, 1);
  }
  onFace(parts, 'black', rows(pt, f.screenFoot, 0.03), at(-p - 0.015), at(p + 0.015), 10, zOf, 1);
  onFace(parts, 'black', sides, at(-p - 0.015), at(-p + 0.005), 1, zOf, 1);
  onFace(parts, 'black', sides, at(p - 0.005), at(p + 0.015), 1, zOf, 1);
  // Darker panel; its top, where the door bends back under the windscreen, catches the sky (lighter, a fold line under it).
  onFace(parts, 'nexPanel', rows(NOTCH.top, PANEL_FOLD_M, 0.1), at(-p + 0.005), at(p - 0.005), 12, zOf, 1);
  onFace(parts, 'stainless', rows(PANEL_FOLD_M, pt, 0.1), at(-p + 0.005), at(p - 0.005), 12, zOf, 1);
  onFace(parts, 'black', rows(PANEL_FOLD_M - 0.006, PANEL_FOLD_M + 0.006, 0.02), at(-p + 0.005), at(p - 0.005), 12, zOf, 2);
  // The seam stops where the lettering (lettering.ts) runs across it.
  for (const [a, b] of [
    [NOTCH.top, FRONT_TEXT.bottom - 0.02],
    [FRONT_TEXT.top + 0.02, pt],
  ] as const) {
    onFace(parts, 'black', rows(a, b, 0.2), at(-0.006), at(0.006), 1, zOf, 2);
  }
  for (const side of [1, -1] as const) {
    addHeadlight(parts, side, zOf);
    // Top edge of the bumper bulge on the cheeks, rising a little outwards (mod screenshots, photos).
    const [x0, x1] = [p + 0.03, hw(BUMPER_EDGE_M[1]) - 0.01];
    const [y0, y1] = BUMPER_EDGE_M;
    const crease: Pt[] = [
      [x0, y0],
      [x1, y1],
      [x1, y1 + 0.014],
      [x0, y0 + 0.014],
    ];
    facePolygon(parts, 'nexGrey', crease.map(([x, y]): Pt => [side * x, y]), zOf, 1, undefined, 16);
  }
}
