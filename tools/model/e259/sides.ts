/**
 * Paint and openings on the E259 sides (2023 colours), laid on the white
 * body: the black band from the window sill up to the carmine shoulder with
 * the glass at its foot and the LED destination display above the first
 * pane, light grey fields in the band zone at window-less car ends, plug
 * doors with rounded corners (a dark seam) and tall windows. Photos of
 * モハE258-1, モハE259-1, クロE259-1 (Wikimedia Commons), colours and shapes
 * after the mod screenshots. PLACEHOLDER(e259-side): sizes estimated.
 *
 * Nothing here overlaps anything else laid on the body: glass and display
 * sit in holes of the band, the seam is a ring round the door. All of it
 * goes into the decal meshes (tools/model/parts.ts), which the game draws
 * with a depth offset, so nothing flickers at a distance.
 */
import { BufferGeometry, Float32BufferAttribute } from 'three';
import {
  E259_BAND_BOTTOM_M,
  E259_DOOR_TOP_M,
  E259_DOOR_WIDTH_M,
  E259_FLOOR_HEIGHT_M,
  E259_WINDOW_BOTTOM_M,
  E259_WINDOW_HEIGHT_M,
} from '../../../src/sim/e259.ts';
import { roundedRect } from '../loft.ts';
import type { MaterialName } from '../materials.ts';
import type { Parts } from '../parts.ts';
import type { BodySection, Pt } from '../profile.ts';
import { reveal, sideFlat } from '../side.ts';
import { rows } from './facePatch.ts';

const MULLION_M = 0.07;
const SEAM_M = 0.016;
/** Everything laid on the body stands this far proud of it. */
export const LIFT_M = 0.003;
/** Inner face of the side wall (passenger room, interior.ts). PLACEHOLDER(e259-interior): wall thickness ≈. */
export const INNER_WALL_X_M = 1.41;
/** Door windows (w × h, centre height): passenger doors tall and narrow, the crew door's shorter. */
const DOOR_WINDOW = { w: 0.46, h: 1.0, y: 2.45 };
const CREW_WINDOW = { w: 0.34, h: 0.58, y: 2.59 };
/** LED destination display in the band over the first pane at the door end, two lamps beside it. */
const DISPLAY = { w: 0.75, h: 0.17, fromEnd: 0.6 };

/** Mesh name for paint of `layer` (1 on the body, 2 on paint of layer 1). */
export function decal(material: MaterialName, layer: 1 | 2 = 1): string {
  return material === 'glass' ? 'decal1_glass' : `decal${layer}_${material}`;
}

/** Flat outline (z, y) with holes on both sides, on the upright part of the wall. */
export function onSide(parts: Parts, material: MaterialName, s: BodySection, outline: Pt[], holes: Pt[][] = [], layer: 1 | 2 = 1): void {
  for (const side of [1, -1] as const) parts.add(material, sideFlat(outline, side, s.halfWidth + LIFT_M * layer, holes), decal(material, layer));
}

/** Strip on the wall (following its narrowing) through heights ys, z from z0(y) to z1(y), both sides. */
function wallStrip(parts: Parts, material: MaterialName, s: BodySection, ys: number[], z0: (y: number) => number, z1: (y: number) => number): void {
  for (const side of [1, -1] as const) {
    const pos: number[] = [];
    const index: number[] = [];
    ys.forEach((y, j) => {
      const x = side * (s.sideX(y) + LIFT_M);
      pos.push(x, y, z0(y), x, y, z1(y));
      if (j + 1 < ys.length) {
        const a = j * 2;
        // Facing +x on the right side, −x on the left.
        if (side > 0) index.push(a, a + 3, a + 1, a, a + 2, a + 3);
        else index.push(a, a + 1, a + 3, a, a + 3, a + 2);
      }
    });
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    parts.add(material, g, decal(material));
  }
}

/** Half-width at height y of a rounded rectangle from y0 to y1, width w, corner radius r. */
function roundedHalf(y0: number, y1: number, w: number, r: number): (y: number) => number {
  const yc = (y0 + y1) / 2;
  return (y) => {
    const dy = Math.max(0, Math.abs(y - yc) - ((y1 - y0) / 2 - r));
    return w / 2 - r + Math.sqrt(Math.max(0, r * r - dy * dy));
  };
}

/** Dark seam round a rounded door outline on the wall: below, beside and above the door. */
function seam(parts: Parts, s: BodySection, zc: number, y0: number, y1: number, w: number, r: number): void {
  const g = SEAM_M;
  const inner = roundedHalf(y0, y1, w, r);
  const outer = roundedHalf(y0 - g, y1 + g, w + 2 * g, r + g);
  // Rows at even angles round the corners.
  const corner = Array.from({ length: 7 }, (_, i) => r * (1 - Math.cos((Math.PI / 2) * (i / 6))));
  const mid = rows(y0, y1, 0.1, [...corner.map((d) => y0 + d), ...corner.map((d) => y1 - d)]);
  wallStrip(parts, 'rubber', s, rows(y0 - g, y0, g), (y) => zc - outer(y), (y) => zc + outer(y));
  wallStrip(parts, 'rubber', s, rows(y1, y1 + g, g), (y) => zc - outer(y), (y) => zc + outer(y));
  wallStrip(parts, 'rubber', s, mid, (y) => zc - outer(y), (y) => zc - inner(y));
  wallStrip(parts, 'rubber', s, mid, (y) => zc + inner(y), (y) => zc + outer(y));
}

/** A window with a black frame round its glass, centred at (zc, yc). */
function addWindow(parts: Parts, s: BodySection, zc: number, yc: number, w: number, h: number): void {
  const glass = roundedRect(zc, yc, w, h, 0.05);
  onSide(parts, 'black', s, roundedRect(zc, yc, w + 0.06, h + 0.06, 0.07), [glass]);
  onSide(parts, 'glass', s, glass);
}

/**
 * Black band from z0 to z1 with glass panes of about `pane` m; `display`
 * puts the destination display at the z0 (−1) or z1 (+1) end. Under the
 * band the upright wall from `wallBottom` to the shoulder is built here with
 * real openings (the body loft leaves it out, section.ts); the tinted glass
 * lets the passenger room (interior.ts) show through. Returns the panes.
 */
export function addWindowBand(parts: Parts, s: BodySection, z0: number, z1: number, wallBottom: number, pane = 3.4, display: -1 | 0 | 1 = 0): Pt[][] {
  const top = s.sideTop;
  const inner = z1 - z0 - 0.24;
  const n = Math.max(1, Math.round(inner / pane));
  const w = (inner - (n - 1) * MULLION_M) / n;
  const y = E259_WINDOW_BOTTOM_M + E259_WINDOW_HEIGHT_M / 2;
  const panes: Pt[][] = [];
  for (let i = 0; i < n; i++) {
    const pane = roundedRect(z0 + 0.12 + w / 2 + i * (w + MULLION_M), y, w, E259_WINDOW_HEIGHT_M, 0.05);
    onSide(parts, 'nexWindow', s, pane);
    panes.push(pane);
  }
  const wall: Pt[] = [
    [z0, wallBottom],
    [z1, wallBottom],
    [z1, top],
    [z0, top],
  ];
  for (const side of [1, -1] as const) {
    parts.add('nexWhite', sideFlat(wall, side, s.halfWidth, panes));
    for (const p of panes) parts.add('black', reveal(p, side, s.halfWidth, s.halfWidth - INNER_WALL_X_M));
  }
  const holes = [...panes];
  if (display !== 0) {
    const d = DISPLAY;
    const yd = (E259_WINDOW_BOTTOM_M + E259_WINDOW_HEIGHT_M + top) / 2;
    const zd = display > 0 ? z1 - d.fromEnd : z0 + d.fromEnd;
    const frame = roundedRect(zd, yd, d.w + 0.04, d.h + 0.04, 0.02);
    const led = roundedRect(zd, yd, d.w, d.h, 0.01);
    onSide(parts, 'stainless', s, frame, [led]);
    onSide(parts, 'led', s, led);
    holes.push(frame);
    for (const [k, material] of [
      [0, 'red'],
      [1, 'lamp'],
    ] as const) {
      const lamp = roundedRect(zd - display * (d.w / 2 + 0.1 + 0.09 * k), yd, 0.05, 0.05, 0.02);
      onSide(parts, material, s, lamp);
      holes.push(lamp);
    }
  }
  onSide(parts, 'black', s, roundedRect((z0 + z1) / 2, (E259_BAND_BOTTOM_M + top) / 2, z1 - z0, top - E259_BAND_BOTTOM_M, 0.03), holes);
  return panes;
}

/** Light grey field in the band zone from z0 to z1 (car ends without windows). */
export function addEndField(parts: Parts, s: BodySection, z0: number, z1: number): void {
  const top = s.sideTop;
  onSide(parts, 'nexGrey', s, roundedRect((z0 + z1) / 2, (E259_BAND_BOTTOM_M + top) / 2, z1 - z0, top - E259_BAND_BOTTOM_M, 0.03));
}

/** Plug door of `width` centred at zc: dark seam round it, a window; `crew` = cab door. */
export function addDoor(parts: Parts, s: BodySection, zc: number, width = E259_DOOR_WIDTH_M, top = E259_DOOR_TOP_M, crew = false): void {
  seam(parts, s, zc, E259_FLOOR_HEIGHT_M - 0.04, top, width, 0.1);
  const win = crew ? CREW_WINDOW : DOOR_WINDOW;
  addWindow(parts, s, zc, win.y, Math.min(win.w, width - 0.24), win.h);
}
