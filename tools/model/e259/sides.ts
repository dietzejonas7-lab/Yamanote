/**
 * Paint and openings on the E259 sides (2023 colours), laid flush on the
 * white body: the black band from the window sill up to the carmine
 * shoulder with the glass at its foot and the LED destination display
 * above the first pane, light grey fields in the band zone at window-less
 * car ends, plug doors with rounded corners and tall windows. Photos of
 * モハE258-1, モハE259-1, クロE259-1 (Wikimedia Commons), colours and shapes
 * after the mod screenshots. PLACEHOLDER(e259-side): sizes estimated.
 */
import {
  E259_BAND_BOTTOM_M,
  E259_DOOR_TOP_M,
  E259_DOOR_WIDTH_M,
  E259_FLOOR_HEIGHT_M,
  E259_WINDOW_BOTTOM_M,
  E259_WINDOW_HEIGHT_M,
} from '../../../src/sim/e259.ts';
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { roundedRect } from '../loft.ts';
import type { MaterialName } from '../materials.ts';
import type { Parts } from '../parts.ts';
import type { BodySection, Pt } from '../profile.ts';
import { sideFlat } from '../side.ts';
import { rows } from './facePatch.ts';

const MULLION_M = 0.07;
const SEAM_M = 0.016;
/** Door windows (w × h, centre height): passenger doors tall and narrow, the crew door's shorter. */
const DOOR_WINDOW = { w: 0.46, h: 1.0, y: 2.45 };
const CREW_WINDOW = { w: 0.34, h: 0.58, y: 2.59 };
/** LED destination display in the band over the first pane at the door end, two lamps beside it. */
const DISPLAY = { w: 0.75, h: 0.17, fromEnd: 0.6 };

function flat(parts: Parts, material: MaterialName, s: BodySection, outline: Pt[], lift: number): void {
  for (const side of [1, -1] as const) parts.add(material, sideFlat(outline, side, s.halfWidth + lift));
}

/**
 * Rounded rectangle on the side wall following its narrowing at the foot:
 * z from zc ± w/2, y from y0 to y1, corner radius r, `lift` m proud, both sides.
 */
function wallRect(parts: Parts, material: MaterialName, s: BodySection, zc: number, y0: number, y1: number, w: number, r: number, lift: number) {
  const yc = (y0 + y1) / 2;
  const corner = Array.from({ length: 7 }, (_, i) => r * (1 - Math.cos((Math.PI / 2) * (i / 6))));
  const ys = rows(y0, y1, 0.1, [...corner.map((d) => y0 + d), ...corner.map((d) => y1 - d)]);
  const half = (y: number) => {
    const dy = Math.max(0, Math.abs(y - yc) - ((y1 - y0) / 2 - r));
    return w / 2 - r + Math.sqrt(Math.max(0, r * r - dy * dy));
  };
  for (const side of [1, -1] as const) {
    const pos: number[] = [];
    const index: number[] = [];
    ys.forEach((y, j) => {
      const x = side * (s.sideX(y) + lift);
      for (const dz of [-1, 1]) pos.push(x, y, zc + dz * half(y));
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
    parts.add(material, g);
  }
}

/** A black-framed window centred at (zc, yc). */
function addWindow(parts: Parts, s: BodySection, zc: number, yc: number, w: number, h: number): void {
  flat(parts, 'black', s, roundedRect(zc, yc, w + 0.06, h + 0.06, 0.07), 0.007);
  flat(parts, 'glass', s, roundedRect(zc, yc, w, h, 0.05), 0.01);
}

/**
 * Black band from z0 to z1 with glass panes of about `pane` m; `display`
 * puts the destination display at the z0 (−1) or z1 (+1) end.
 */
export function addWindowBand(parts: Parts, s: BodySection, z0: number, z1: number, pane = 3.4, display: -1 | 0 | 1 = 0): void {
  const top = s.sideTop;
  flat(parts, 'black', s, roundedRect((z0 + z1) / 2, (E259_BAND_BOTTOM_M + top) / 2, z1 - z0, top - E259_BAND_BOTTOM_M, 0.03), 0.003);
  const inner = z1 - z0 - 0.24;
  const n = Math.max(1, Math.round(inner / pane));
  const w = (inner - (n - 1) * MULLION_M) / n;
  const y = E259_WINDOW_BOTTOM_M + E259_WINDOW_HEIGHT_M / 2;
  for (let i = 0; i < n; i++) {
    const z = z0 + 0.12 + w / 2 + i * (w + MULLION_M);
    flat(parts, 'glass', s, roundedRect(z, y, w, E259_WINDOW_HEIGHT_M, 0.05), 0.006);
  }
  if (display === 0) return;
  const d = DISPLAY;
  const yd = (E259_WINDOW_BOTTOM_M + E259_WINDOW_HEIGHT_M + top) / 2;
  const zd = display > 0 ? z1 - d.fromEnd : z0 + d.fromEnd;
  flat(parts, 'stainless', s, roundedRect(zd, yd, d.w + 0.04, d.h + 0.04, 0.02), 0.005);
  flat(parts, 'led', s, roundedRect(zd, yd, d.w, d.h, 0.01), 0.008);
  const inward = -display;
  for (const [k, material] of [
    [0, 'red'],
    [1, 'lamp'],
  ] as const) {
    flat(parts, material, s, roundedRect(zd + inward * (d.w / 2 + 0.1 + 0.09 * k), yd, 0.05, 0.05, 0.02), 0.008);
  }
}

/** Light grey field in the band zone from z0 to z1 (car ends without windows). */
export function addEndField(parts: Parts, s: BodySection, z0: number, z1: number): void {
  const top = s.sideTop;
  flat(parts, 'nexGrey', s, roundedRect((z0 + z1) / 2, (E259_BAND_BOTTOM_M + top) / 2, z1 - z0, top - E259_BAND_BOTTOM_M, 0.03), 0.003);
}

/** Plug door (white, flush, rounded) of `width` centred at zc with a dark seam and a window; `crew` = cab door. */
export function addDoor(parts: Parts, s: BodySection, zc: number, width = E259_DOOR_WIDTH_M, top = E259_DOOR_TOP_M, crew = false): void {
  const bottom = E259_FLOOR_HEIGHT_M - 0.04;
  wallRect(parts, 'rubber', s, zc, bottom - SEAM_M, top + SEAM_M, width + 2 * SEAM_M, 0.1 + SEAM_M, 0.002);
  wallRect(parts, 'nexWhite', s, zc, bottom, top, width, 0.1, 0.004);
  const win = crew ? CREW_WINDOW : DOOR_WINDOW;
  addWindow(parts, s, zc, win.y, Math.min(win.w, width - 0.24), win.h);
}
