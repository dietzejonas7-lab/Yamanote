/**
 * Cab front of the E235 (photos U1, U2): green mask flush with the car sides,
 * turning from the body section into the rounder front outline; black band
 * with windscreen, upper glass, lamps and destination LED; halftone, the
 * groove under the panel, skirt with the coupler, wipers as own nodes (wiper.ts, added by e235Cars.ts).
 */
import * as F from '../../src/sim/e235Front.ts';
import { CAB_WINDSCREEN_HALF_WIDTH_M } from '../../src/sim/e235Cab.ts';
import { ROOF_FILLET_M } from '../../src/sim/e235Body.ts';
import { cap, loft, roundedRect, type Ring } from './loft.ts';
import { planeZ, revealZ } from './cabShapes.ts';
import { halftone, HALFTONE_BLACK_BOTTOM_M } from './halftone.ts';
import { grooveHole, grooveSurfaces } from './groove.ts';
import { addUnderFront } from './skirt.ts';
import { archedOutline, inset, withNotch } from './outline.ts';
import { Object3D } from 'three';
import type { Parts } from './parts.ts';
import type { BodySection, Pt } from './profile.ts';

const LAYER_M = 0.005;
/** Depth of the black opening round the windscreen, to the cab's own reveal (cabRoom.ts). */
const WINDSCREEN_REVEAL_M = 0.02;
const EDGE_STEPS = 4;
const MORPH_STEPS = 6;

function lerp(a: Pt[], b: Pt[], t: number): Pt[] {
  return a.map(([x, y], i): Pt => [x + (b[i]![0] - x) * t, y + (b[i]![1] - y) * t]);
}

/**
 * Green end of the car: from the body section at zBody the outline turns
 * (quarter ellipse) into the front outline, then the edge rounds off.
 */
function mask(parts: Parts, body: BodySection, front: Pt[], zBody: number, zFace: number, holes: Pt[][]): void {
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
  parts.add('green', cap(inset(front, r), zFace, 1, [grooveHole(b), ...holes]), 'green');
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

/** Outline of the windscreen glass in the black band (x, y). */
function windscreen(hw: number): Pt[] {
  const g = hw - F.MASK_BORDER_SIDE_M - 0.02;
  return roundedRect(0, (F.WINDSCREEN_BOTTOM_M + F.DIVIDER_M) / 2, 2 * g, F.DIVIDER_M - F.WINDSCREEN_BOTTOM_M - 0.014, 0.03);
}

/**
 * Opening behind a see-through windscreen: black reveal from the glass back
 * to the cab, and a black plate there round the narrower opening of the
 * cab's front wall (cabRoom.ts), which continues the reveal into the cab.
 */
function windscreenOpening(parts: Parts, glass: Pt[], zFace: number, zGlass: number): void {
  const z = zFace - WINDSCREEN_REVEAL_M;
  parts.add('black', revealZ(glass, z, zGlass), 'black');
  const h = F.DIVIDER_M - F.WINDSCREEN_BOTTOM_M - 0.02;
  const cab = roundedRect(0, (F.WINDSCREEN_BOTTOM_M + F.DIVIDER_M) / 2, 2 * CAB_WINDSCREEN_HALF_WIDTH_M, h, 0.1);
  parts.add('black', planeZ(z, 1, glass, [cab]), 'black');
}

function band(parts: Parts, hw: number, crown: number, zFace: number, seeThrough: boolean): void {
  const b = hw - F.MASK_BORDER_SIDE_M;
  const top = crown - F.MASK_BORDER_TOP_M;
  const flat = { tapered: false, flatTop: true };
  const glass = windscreen(hw);
  const holes = seeThrough ? [glass] : [];
  parts.add('black', cap(archedOutline({ halfWidth: b, crown: top, bottom: HALFTONE_BLACK_BOTTOM_M, topCorner: F.BAND_CORNER_M, ...flat }), zFace + LAYER_M, 1, holes), 'black');
  const g = b - 0.02;
  const z2 = zFace + 2 * LAYER_M;
  const upper = archedOutline({ halfWidth: g, crown: top - 0.02, bottom: F.DIVIDER_M + 0.008, topCorner: F.BAND_CORNER_M - 0.02, ...flat });
  parts.add('glass', cap(upper, z2, 1), 'glass');
  if (seeThrough) {
    parts.add('window', cap(glass, z2, 1), 'window');
    windscreenOpening(parts, glass, zFace, z2);
  } else parts.add('glass', cap(glass, z2, 1), 'glass');
  const z3 = zFace + 3 * LAYER_M;
  for (const y of [F.DIVIDER_M, F.WINDSCREEN_BOTTOM_M]) {
    parts.add('stainless', cap(roundedRect(0, y, 2 * (b - 0.01), 0.014, 0), z3, 1), 'frame');
  }
  const led = roundedRect(0, (F.FRONT_LED_BOTTOM_M + F.FRONT_LED_TOP_M) / 2, F.FRONT_LED_WIDTH_M, F.FRONT_LED_TOP_M - F.FRONT_LED_BOTTOM_M, 0.01);
  parts.add('led', cap(led, z3, 1), 'led');
  // The display itself (with its green bar) is drawn by the game on the node from ledDisplayAnchor.
  const yLed = (F.FRONT_LED_BOTTOM_M + F.FRONT_LED_TOP_M) / 2;
  const xTail = (F.FRONT_LED_WIDTH_M - F.TAIL_LAMP_WIDTH_M) / 2;
  for (const sx of [-1, 1]) {
    const tail = roundedRect(sx * xTail, yLed, F.TAIL_LAMP_WIDTH_M, F.LED_DISPLAY_HEIGHT_M, 0.004);
    parts.add('tailLamp', cap(tail, zFace + 4 * LAYER_M, 1), 'tailLamps');
  }
  for (const sx of [-1, 1]) {
    const lamp = roundedRect(sx * F.LAMP_OFFSET_M, F.LAMP_CENTRE_M, F.LAMP_WIDTH_M, F.LAMP_HEIGHT_M, 0.015);
    parts.add('lamp', cap(lamp, zFace + 4 * LAYER_M, 1), 'lamp');
  }
  const dots = halftone(b, zFace + LAYER_M, zFace + 2 * LAYER_M);
  parts.add('black', dots.black, 'black');
  parts.add('green', dots.green, 'green');
}

/**
 * The front: end of the stainless body at zBody, front face at zFace.
 * `seeThrough`: the windscreen is an opening with clear glass, the cab
 * behind it (near model, e235Cars.ts).
 */
export function addFront(parts: Parts, body: BodySection, zBody: number, zFace: number, seeThrough = false): void {
  const hw = body.halfWidth;
  const crown = body.heightAt(0);
  const front = notched(
    archedOutline({ halfWidth: hw, crown, bottom: F.MASK_BOTTOM_M, topCorner: F.MASK_TOP_CORNER_M, bottomCorner: F.MASK_BOTTOM_CORNER_M, flatTop: true }),
  );
  mask(parts, body, front, zBody, zFace, seeThrough ? [windscreen(hw)] : []);
  band(parts, hw, crown, zFace, seeThrough);
  addUnderFront(parts, zFace);
}

/** Empty node at the centre of the LED display, just in front of the panel (src/train/ledDisplay.ts). */
export function ledDisplayAnchor(zFace: number): Object3D {
  const node = new Object3D();
  node.name = F.LED_DISPLAY_NODE;
  node.position.set(0, (F.FRONT_LED_BOTTOM_M + F.FRONT_LED_TOP_M) / 2, zFace + 4 * LAYER_M);
  node.userData = { width: F.LED_DISPLAY_WIDTH_M, height: F.LED_DISPLAY_HEIGHT_M };
  return node;
}
