/**
 * Cab front of the E235 (photos U1, U2): green mask flush with the car sides,
 * turning from the body section into the rounder front outline; black band
 * with windscreen, upper glass, lamps and destination LED; halftone, chin,
 * skirt with the coupler, wipers, radio antennas.
 */
import * as F from '../../src/sim/e235Front.ts';
import { ROOF_FILLET_M } from '../../src/sim/e235Body.ts';
import { cap, loft, prism, roundedRect, type Ring } from './loft.ts';
import { halftone, HALFTONE_BLACK_BOTTOM_M } from './halftone.ts';
import { archedOutline, inset, rect4 } from './outline.ts';
import type { Parts } from './parts.ts';
import type { BodySection, Pt } from './profile.ts';
import { beam, boxFromTo, cylinderY } from './shapes.ts';

const LAYER_M = 0.005;
const EDGE_STEPS = 4;
const MORPH_STEPS = 6;
// PLACEHOLDER(e235-front-geometry): how far the skirt sits behind the face,
// the chin profile (depth → inset of the outline).
const SKIRT_BACK_M = 0.1;
const CHIN: [number, number, number, number][] = [
  // depth, top, bottom, side inset
  [0, F.FACE_BOTTOM_M, F.MASK_BOTTOM_M, 0],
  [0.045, F.FACE_BOTTOM_M - 0.025, F.MASK_BOTTOM_M + 0.01, 0.01],
  [0.07, F.FACE_BOTTOM_M - 0.06, F.MASK_BOTTOM_M + 0.03, 0.025],
  [F.CHIN_DEPTH_M, F.FACE_BOTTOM_M - 0.1, F.MASK_BOTTOM_M + 0.07, 0.04],
];

function lerp(a: Pt[], b: Pt[], t: number): Pt[] {
  return a.map(([x, y], i): Pt => [x + (b[i]![0] - x) * t, y + (b[i]![1] - y) * t]);
}

/**
 * Green end of the car: from the body section at zBody the outline turns
 * (quarter ellipse) into the front outline, then the edge rounds off.
 */
function mask(parts: Parts, body: BodySection, front: Pt[], zBody: number, zFace: number): void {
  const w = body.closed[1]![0];
  // Same point count as the front outline: lower corners with a tiny radius.
  const section = archedOutline(w, body.heightAt(0), body.closed[0]![1], ROOF_FILLET_M, 0.001);
  const r = F.MASK_EDGE_RADIUS_M;
  const zEdge = zFace - r;
  const rings: Ring[] = [];
  for (let i = 0; i <= MORPH_STEPS; i++) {
    const phi = ((Math.PI / 2) * i) / MORPH_STEPS;
    rings.push({ pts: lerp(section, front, 1 - Math.cos(phi)), z: zBody + (zEdge - zBody) * Math.sin(phi) });
  }
  for (let i = 1; i <= EDGE_STEPS; i++) {
    const phi = ((Math.PI / 2) * i) / EDGE_STEPS;
    rings.push({ pts: inset(front, r * (1 - Math.cos(phi))), z: zEdge + r * Math.sin(phi) });
  }
  parts.add('green', loft(rings), 'green');
  parts.add('green', cap(inset(front, r), zFace, 1), 'green');
}

function chin(parts: Parts, hw: number, zFace: number): void {
  const base = F.MASK_EDGE_RADIUS_M;
  const rings: Ring[] = CHIN.map(([depth, top, bottom, side]) => ({
    pts: rect4(
      -hw + base + side,
      hw - base - side,
      bottom,
      top,
      Math.max(0.02, F.MASK_BOTTOM_CORNER_M - side),
      Math.max(0.02, F.FACE_BOTTOM_CORNER_M - side),
    ),
    z: zFace + depth,
  }));
  parts.add('green', loft(rings), 'green');
  parts.add('green', cap(rings[rings.length - 1]!.pts, rings[rings.length - 1]!.z, 1), 'green');
}

function band(parts: Parts, hw: number, crown: number, zFace: number): void {
  const b = hw - F.MASK_BORDER_SIDE_M;
  const top = crown - F.MASK_BORDER_TOP_M;
  parts.add('black', cap(archedOutline(b, top, HALFTONE_BLACK_BOTTOM_M, F.BAND_CORNER_M), zFace + LAYER_M, 1), 'black');
  const g = b - 0.02;
  const z2 = zFace + 2 * LAYER_M;
  parts.add('glass', cap(archedOutline(g, top - 0.02, F.DIVIDER_M + 0.008, F.BAND_CORNER_M - 0.02), z2, 1), 'glass');
  parts.add('glass', cap(roundedRect(0, (F.WINDSCREEN_BOTTOM_M + F.DIVIDER_M) / 2, 2 * g, F.DIVIDER_M - F.WINDSCREEN_BOTTOM_M - 0.014, 0.03), z2, 1), 'glass');
  const z3 = zFace + 3 * LAYER_M;
  for (const y of [F.DIVIDER_M, F.WINDSCREEN_BOTTOM_M]) {
    parts.add('stainless', cap(roundedRect(0, y, 2 * (b - 0.01), 0.014, 0), z3, 1), 'frame');
  }
  const led = roundedRect(0, (F.FRONT_LED_BOTTOM_M + F.FRONT_LED_TOP_M) / 2, F.FRONT_LED_WIDTH_M, F.FRONT_LED_TOP_M - F.FRONT_LED_BOTTOM_M, 0.01);
  parts.add('led', cap(led, z3, 1), 'led');
  parts.add('ledBand', cap(roundedRect(0, F.FRONT_LED_BAR_M, F.FRONT_LED_BAR_WIDTH_M, 0.012, 0), zFace + 4 * LAYER_M, 1), 'ledBand');
  for (const sx of [-1, 1]) {
    const lamp = roundedRect(sx * F.LAMP_OFFSET_M, F.LAMP_CENTRE_M, F.LAMP_WIDTH_M, F.LAMP_HEIGHT_M, 0.015);
    parts.add('lamp', cap(lamp, zFace + 4 * LAYER_M, 1), 'lamp');
  }
  for (const [[px, py], [tx, ty]] of F.WIPER_ARMS) {
    parts.add('wheel', beam([px, py, zFace + 0.02], [tx, ty, zFace + 0.02], 0.022, 0.015), 'wiper');
    parts.add('wheel', beam([tx - 0.35, ty + 0.005, zFace + 0.03], [tx + 0.35, ty + 0.005, zFace + 0.03], 0.012, 0.02), 'wiper');
  }
  const dots = halftone(b, zFace + LAYER_M, zFace + 2 * LAYER_M);
  parts.add('black', dots.black, 'black');
  parts.add('green', dots.green, 'green');
}

function skirt(parts: Parts, hw: number, zFace: number): void {
  const top = F.MASK_BOTTOM_M - 0.01;
  const sb = F.SKIRT_BOTTOM_WIDTH_M / 2;
  const c = F.SKIRT_CHAMFER_M;
  const [cx, cy] = F.SKIRT_CUT_SIDE;
  const [bx, by] = F.SKIRT_CUT_BOTTOM;
  const st = hw - 0.06;
  const outline: Pt[] = [
    [-sb + c, F.SKIRT_BOTTOM_M],
    [sb - c, F.SKIRT_BOTTOM_M],
    [sb, F.SKIRT_BOTTOM_M + c],
    [st, top],
    [cx, top],
    [cx, cy],
    [bx, by],
    [-bx, by],
    [-cx, cy],
    [-cx, top],
    [-st, top],
    [-sb, F.SKIRT_BOTTOM_M + c],
  ];
  const z1 = zFace - SKIRT_BACK_M;
  parts.add('underfloor', prism(outline, z1 - 0.06, z1), 'underfloor');
  // Dark recess behind the cut-out and under the mask.
  parts.add('black', cap(roundedRect(0, (by + top) / 2, 2 * cx + 0.1, top - by, 0), zFace - 0.55, 1), 'black');
  const y = F.COUPLER_HEIGHT_M;
  parts.add('bogie', boxFromTo(-0.08, y - 0.08, zFace - 0.9, 0.08, y + 0.08, zFace - 0.15), 'bogie');
  const w = F.COUPLER_HEAD_WIDTH_M / 2;
  const h = F.COUPLER_HEAD_HEIGHT_M / 2;
  parts.add('wheel', boxFromTo(-w, y - h, zFace - 0.16, w, y + h, zFace - 0.01), 'coupler');
}

// PLACEHOLDER(e235-roof-equipment): two radio antennas behind the mask
// (photo U2: lateral place; height and distance from the front estimated).
function antennas(parts: Parts, body: BodySection, zBody: number): void {
  parts.add('black', cylinderY(0.05, body.heightAt(0.41) - 0.02, body.heightAt(0.41) + 0.26, 0.41, zBody - 0.9, 12), 'black');
  parts.add('black', cylinderY(0.015, body.heightAt(0.55) - 0.02, body.heightAt(0.55) + 0.3, -0.55, zBody - 1.3, 8), 'black');
}

/** The front: end of the stainless body at zBody, front face at zFace. */
export function addFront(parts: Parts, body: BodySection, zBody: number, zFace: number): void {
  const hw = body.closed[1]![0];
  const crown = body.heightAt(0);
  mask(parts, body, archedOutline(hw, crown, F.MASK_BOTTOM_M, F.MASK_TOP_CORNER_M, F.MASK_BOTTOM_CORNER_M), zBody, zFace);
  chin(parts, hw, zFace);
  band(parts, hw, crown, zFace);
  skirt(parts, hw, zFace);
  antennas(parts, body, zBody);
}
