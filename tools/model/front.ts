/**
 * Cab front of the E235 (photos U1, U2): green mask flush with the car sides,
 * turning from the body section into the rounder front outline; black band
 * with windscreen, upper glass, lamps and destination LED; halftone, the
 * groove under the panel, skirt with the coupler, wipers, radio antennas.
 */
import { CylinderGeometry } from 'three';
import * as F from '../../src/sim/e235Front.ts';
import { ROOF_FILLET_M } from '../../src/sim/e235Body.ts';
import { cap, loft, roundedRect, type Ring } from './loft.ts';
import { halftone, HALFTONE_BLACK_BOTTOM_M } from './halftone.ts';
import { grooveHole, grooveSurfaces } from './groove.ts';
import { addUnderFront } from './skirt.ts';
import { archedOutline, inset, withNotch } from './outline.ts';
import type { Parts } from './parts.ts';
import type { BodySection, Pt } from './profile.ts';
import { beam, cylinderY } from './shapes.ts';

const LAYER_M = 0.005;
const EDGE_STEPS = 4;
const MORPH_STEPS = 6;

function lerp(a: Pt[], b: Pt[], t: number): Pt[] {
  return a.map(([x, y], i): Pt => [x + (b[i]![0] - x) * t, y + (b[i]![1] - y) * t]);
}

/**
 * Green end of the car: from the body section at zBody the outline turns
 * (quarter ellipse) into the front outline, then the edge rounds off.
 */
function mask(parts: Parts, body: BodySection, front: Pt[], zBody: number, zFace: number): void {
  const w = body.halfWidth;
  // Same point count as the front outline: lower corners with a tiny radius.
  const section = notched(archedOutline({ halfWidth: w, crown: body.heightAt(0), bottom: body.bottom, topCorner: ROOF_FILLET_M, bottomCorner: 0.001 }));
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
  const b = w - F.MASK_BORDER_SIDE_M;
  parts.add('green', cap(inset(front, r), zFace, 1, [grooveHole(b)]), 'green');
  parts.add('green', grooveSurfaces(b, zFace), 'green');
  const [sw, s0, s1] = F.SLOT;
  parts.add('black', cap(roundedRect(0, (s0 + s1) / 2, 2 * sw, s1 - s0, 0.005), zFace + LAYER_M, 1), 'black');
  // Back of the coupler cut-out, where the mask meets the body.
  const n = F.COUPLER_NOTCH_HALF_WIDTH_M;
  const y0 = body.bottom;
  parts.add('black', cap(roundedRect(0, (y0 + F.COUPLER_NOTCH_TOP_M) / 2, 2 * n, F.COUPLER_NOTCH_TOP_M - y0, 0), zBody, 1), 'black');
}

/** Outline with the cut-out around the coupler. */
function notched(pts: Pt[]): Pt[] {
  return withNotch(pts, F.COUPLER_NOTCH_HALF_WIDTH_M, F.COUPLER_NOTCH_TOP_M);
}

function band(parts: Parts, hw: number, crown: number, zFace: number): void {
  const b = hw - F.MASK_BORDER_SIDE_M;
  const top = crown - F.MASK_BORDER_TOP_M;
  const flat = { tapered: false, flatTop: true };
  parts.add('black', cap(archedOutline({ halfWidth: b, crown: top, bottom: HALFTONE_BLACK_BOTTOM_M, topCorner: F.BAND_CORNER_M, ...flat }), zFace + LAYER_M, 1), 'black');
  const g = b - 0.02;
  const z2 = zFace + 2 * LAYER_M;
  const upper = archedOutline({ halfWidth: g, crown: top - 0.02, bottom: F.DIVIDER_M + 0.008, topCorner: F.BAND_CORNER_M - 0.02, ...flat });
  parts.add('glass', cap(upper, z2, 1), 'glass');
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
  for (const { pivot: [px, py], tip: [tx, ty], blade: [[ax, ay], [bx, by]] } of F.WIPERS) {
    parts.add('wheel', beam([px, py, zFace + 0.02], [tx, ty, zFace + 0.02], 0.022, 0.015), 'wiper');
    parts.add('wheel', beam([ax, ay, zFace + 0.034], [bx, by, zFace + 0.034], 0.012, 0.02), 'wiper');
    const hub = new CylinderGeometry(F.WIPER_PIVOT_RADIUS_M, F.WIPER_PIVOT_RADIUS_M, 0.03, 12);
    hub.rotateX(Math.PI / 2);
    hub.translate(px, py, zFace + 0.02);
    parts.add('wheel', hub, 'wiper');
  }
  const dots = halftone(b, zFace + LAYER_M, zFace + 2 * LAYER_M);
  parts.add('black', dots.black, 'black');
  parts.add('green', dots.green, 'green');
}

// PLACEHOLDER(e235-roof-equipment): two radio antennas behind the mask
// (photo U2: lateral place; height and distance from the front estimated).
function antennas(parts: Parts, body: BodySection, zBody: number): void {
  parts.add('black', cylinderY(0.05, body.heightAt(0.41) - 0.02, body.heightAt(0.41) + 0.26, 0.41, zBody - 0.9, 12), 'black');
  parts.add('black', cylinderY(0.015, body.heightAt(0.55) - 0.02, body.heightAt(0.55) + 0.3, -0.55, zBody - 1.3, 8), 'black');
}

/** The front: end of the stainless body at zBody, front face at zFace. */
export function addFront(parts: Parts, body: BodySection, zBody: number, zFace: number): void {
  const hw = body.halfWidth;
  const crown = body.heightAt(0);
  const front = notched(
    archedOutline({ halfWidth: hw, crown, bottom: F.MASK_BOTTOM_M, topCorner: F.MASK_TOP_CORNER_M, bottomCorner: F.MASK_BOTTOM_CORNER_M, flatTop: true }),
  );
  mask(parts, body, front, zBody, zFace);
  band(parts, hw, crown, zFace);
  addUnderFront(parts, zFace);
  antennas(parts, body, zBody);
}
