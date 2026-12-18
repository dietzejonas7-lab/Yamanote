/**
 * White FRP front of the 209-500 cab car (src/sim/s209Front.ts): from the
 * joint with the stainless body the outline turns into the slightly
 * smaller front outline; the face leans back towards the top. On the face:
 * the orange band, the black glazed field with windscreen, run-number and
 * destination displays and two wipers, the black lamp panel with head and
 * tail lamps in recesses, two slots below it.
 */
import { BoxGeometry, type BufferGeometry } from 'three';
import * as F from '../../../src/sim/s209Front.ts';
import { S209_MAROON_M, S209_ORANGE_M, S209_WHITE_LINE_M } from '../../../src/sim/s209.ts';
import { cap, loft, roundedRect, type Ring } from '../loft.ts';
import type { MaterialName } from '../materials.ts';
import { inset, rect4 } from '../outline.ts';
import type { Parts } from '../parts.ts';
import { bodySection, type BodySection, type Pt } from '../profile.ts';
import { revealZ } from '../cabShapes.ts';
import { S209_SECTION, withCuts } from './section.ts';

const MORPH_STEPS = 6;
const EDGE_STEPS = 3;
/** Rounded edge round the face (plan and side view; not measured). */
const EDGE_RADIUS_M = 0.04;
const LAYER_M = 0.006;
/** Heights where the colour of the front changes (side stripes, front band). */
const CUTS = [S209_MAROON_M[0], F.FRONT_BAND_M[0], S209_WHITE_LINE_M[0], S209_ORANGE_M[0], S209_ORANGE_M[1]];

/** Model z of the face at height y; the foot of the face is at zTip. */
export function faceZ(zTip: number, y: number): number {
  const t = Math.min(1, Math.max(0, (y - S209_SECTION.bottom) / (F.FACE_TOP_M - S209_SECTION.bottom)));
  return zTip - F.FACE_LEAN_M * t;
}

/** Moves a cap built in the plane z = 0 onto the leaning face, `offset` in front of it. */
function onFace(g: BufferGeometry, zTip: number, offset: number): BufferGeometry {
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setZ(i, faceZ(zTip, p.getY(i)) + offset + p.getZ(i));
  p.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}

/** Front outline: a little smaller than the body, nearly flat on top, rounder top corners. */
function frontOutline(): Pt[] {
  const s = S209_SECTION;
  const crown = s.crown - F.FACE_TOP_INSET_M;
  const o = bodySection({ ...s, halfWidth: s.halfWidth - F.FACE_CORNER_M, crown, edge: crown - 0.03, fillet: F.FACE_TOP_CORNER_M });
  return withCuts(o.closed, CUTS);
}

/** Colour of the mask at height y; `front` near the face, where only the orange band runs. */
function maskBand(y: number, front: boolean): MaterialName {
  if (front) return y >= F.FRONT_BAND_M[0] && y < F.FRONT_BAND_M[1] ? 's209Orange' : 's209White';
  if (y >= S209_ORANGE_M[0] && y < S209_ORANGE_M[1]) return 's209Orange';
  if (y >= S209_WHITE_LINE_M[0] && y < S209_WHITE_LINE_M[1]) return 's209White';
  if (y >= S209_MAROON_M[0] && y < S209_MAROON_M[1]) return 's209Maroon';
  return 's209White';
}

/** Splits a lofted surface into one geometry per colour, by the centre of each triangle. */
function paint(parts: Parts, g: BufferGeometry, colour: (x: number, y: number, z: number) => MaterialName): void {
  const p = g.getAttribute('position');
  const index = g.index!;
  const byColour = new Map<MaterialName, number[]>();
  for (let t = 0; t < index.count; t += 3) {
    const [a, b, c] = [index.getX(t), index.getX(t + 1), index.getX(t + 2)];
    const m = colour((p.getX(a) + p.getX(b) + p.getX(c)) / 3, (p.getY(a) + p.getY(b) + p.getY(c)) / 3, (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3);
    let tris = byColour.get(m);
    if (!tris) byColour.set(m, (tris = []));
    tris.push(a, b, c);
  }
  for (const [m, tris] of byColour) {
    const part = g.clone();
    part.setIndex(tris);
    parts.add(m, part, m === 's209White' ? 'front' : m);
  }
}

/** The mask from the joint at zJoint to the rounded edge of the face. */
function mask(parts: Parts, body: BodySection, front: Pt[], zJoint: number, zTip: number): void {
  const section = withCuts(body.closed, CUTS);
  if (section.length !== front.length) throw new Error('209 front: outlines differ in point count');
  const r = EDGE_RADIUS_M;
  const rings: Ring[] = [];
  for (let i = 0; i <= MORPH_STEPS; i++) {
    const phi = ((Math.PI / 2) * i) / MORPH_STEPS;
    const k = 1 - Math.cos(phi);
    const pts = section.map(([x, y], j): Pt => [x + (front[j]![0] - x) * k, y + (front[j]![1] - y) * k]);
    rings.push({ pts, z: pts.map(([, y]) => zJoint + (faceZ(zTip, y) - r - zJoint) * Math.sin(phi)) });
  }
  for (let i = 1; i <= EDGE_STEPS; i++) {
    const phi = ((Math.PI / 2) * i) / EDGE_STEPS;
    const pts = inset(front, r * (1 - Math.cos(phi)));
    rings.push({ pts, z: pts.map(([, y]) => faceZ(zTip, y) - r + r * Math.sin(phi)) });
  }
  paint(parts, loft(rings), (_x, y, z) => maskBand(y, (z - zJoint) / (faceZ(zTip, y) - zJoint) > 0.7));
}

/** Part of a convex outline between heights y0 and y1. */
function slab(pts: Pt[], y0: number, y1: number): Pt[] {
  const clip = (poly: Pt[], keep: (y: number) => boolean, yc: number): Pt[] => {
    const out: Pt[] = [];
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length]!;
      if (keep(a[1])) out.push(a);
      if (keep(a[1]) !== keep(b[1])) {
        const t = (yc - a[1]) / (b[1] - a[1]);
        out.push([a[0] + (b[0] - a[0]) * t, yc]);
      }
    });
    return out;
  };
  return clip(clip(pts, (y) => y >= y0, y0), (y) => y <= y1, y1);
}

/** Lamp recess: dark walls back from the panel, the lamp at the bottom. */
function lamp(parts: Parts, zTip: number, x: number, w: number, h: number, material: MaterialName): Pt[] {
  const hole = roundedRect(x, F.LAMP_Y_M, w, h, 0.02);
  const zFront = faceZ(zTip, F.LAMP_Y_M - h / 2) + 2 * LAYER_M;
  const zBack = faceZ(zTip, F.LAMP_Y_M) - F.LAMP_RECESS_M;
  parts.add('black', revealZ(hole, zBack, zFront), 'lampRecess');
  parts.add(material, cap(roundedRect(x, F.LAMP_Y_M, w - 0.01, h - 0.01, 0.015), zBack + 0.002, 1), material === 'lamp' ? 'lamp' : 'tailLamps');
  return hole;
}

/** Thin rectangular frame (decal) round x0..x1, y0..y1 on the face. */
function frame(x0: number, x1: number, y0: number, y1: number, w: number): BufferGeometry {
  const outer = roundedRect((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, 0.015);
  const inner = roundedRect((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0 - 2 * w, y1 - y0 - 2 * w, 0.01);
  return cap(outer, 0, 1, [inner]);
}

/** Wiper parked along the bottom of the windscreen: blade and arm down to its pivot. */
function wiper(parts: Parts, zTip: number, [a, b]: readonly [[number, number], [number, number]]): void {
  const blade = (p: [number, number], q: [number, number], t: number, d: number): BufferGeometry => {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const g = new BoxGeometry(len, t, 0.015);
    g.rotateZ(Math.atan2(q[1] - p[1], q[0] - p[0]));
    const [x, y] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    g.translate(x, y, faceZ(zTip, y) + d);
    return g;
  };
  const mid: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.015];
  const pivot: [number, number] = [b[0] + 0.05, F.WINDSCREEN.bottom - 0.1];
  parts.add('rubber', [blade(a, b, 0.018, 0.03), blade(pivot, mid, 0.022, 0.04)], 'wipers');
}

function face(parts: Parts, front: Pt[], zTip: number): void {
  const outline = inset(front, EDGE_RADIUS_M);
  const holes: Pt[][] = [];
  const at = (g: BufferGeometry, layer: number) => onFace(g, zTip, layer * LAYER_M);
  // Lamps first: the white face and the panel get holes for their recesses.
  for (const sx of [-1, 1]) {
    holes.push(lamp(parts, zTip, sx * F.HEADLIGHT.x, F.HEADLIGHT.width, F.HEADLIGHT.height, 'lamp'));
    holes.push(lamp(parts, zTip, sx * F.TAIL_LAMP.x, F.TAIL_LAMP.width, F.TAIL_LAMP.height, 'tailLamp'));
  }
  const [b0, b1] = F.FRONT_BAND_M;
  parts.add('s209White', at(cap(slab(outline, -1, b0), 0, 1, holes), 0), 'front');
  parts.add('s209Orange', at(cap(slab(outline, b0, b1), 0, 1), 0), 's209Orange');
  parts.add('s209White', at(cap(slab(outline, b1, 9), 0, 1), 0), 'front');
  const g = F.GLAZING;
  parts.add('black', at(cap(rect4(-g.halfWidth, g.halfWidth, g.bottom, g.top, g.rBottom, g.rTop), 0, 1), 1), 'decal1_black');
  const p = F.LAMP_PANEL;
  parts.add('black', at(cap(rect4(-p.halfWidth, p.halfWidth, p.bottom, p.top, 0.03, 0.03), 0, 1, holes), 1), 'decal1_black');
  for (const sx of [-1, 1]) {
    const f = F.LAMP_FRAME;
    const [x0, x1] = sx > 0 ? [f.x0, f.x1] : [-f.x1, -f.x0];
    parts.add('wheel', at(frame(x0, x1, f.bottom, f.top, 0.012), 2), 'decal2_frame');
  }
  for (const s of [F.FACE_SLOT, F.FACE_SLOT_SHORT]) {
    parts.add('black', at(cap(roundedRect(0, s.y, 2 * s.halfWidth, s.height, 0.008), 0, 1), 1), 'decal1_black');
  }
  const w = F.WINDSCREEN;
  const u = F.UPPER_GLASS;
  parts.add('glass', at(cap(roundedRect(0, (w.bottom + w.top) / 2, 2 * w.halfWidth, w.top - w.bottom, 0.04), 0, 1), 2), 'decal2_glass');
  parts.add('glass', at(cap(rect4(-u.halfWidth, u.halfWidth, u.bottom, u.top, 0.02, u.rTop), 0, 1), 2), 'decal2_glass');
  for (const [x0, x1, y0, y1] of [F.RUN_NUMBER_DISPLAY, F.DESTINATION_DISPLAY]) {
    parts.add('led', at(cap(roundedRect((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, 0.01), 0, 1), 3), 'decal3_led');
  }
  for (const blade of F.WIPER_BLADES) wiper(parts, zTip, blade);
}

/** The whole front: mask from zJoint (end of the stainless body), face foot at zTip. */
export function addS209Front(parts: Parts, body: BodySection, zJoint: number, zTip: number): void {
  const front = frontOutline();
  mask(parts, body, front, zJoint, zTip);
  face(parts, front, zTip);
}
