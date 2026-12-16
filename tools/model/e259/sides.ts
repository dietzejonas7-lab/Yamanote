/**
 * Openings on the E259 sides, laid flush on the white body: the black
 * window band with its glass panes, plug doors with a window, the crew door
 * and the small end window (photos of モハE258-1, モハE259-1, クロE259-1 on
 * Wikimedia Commons). PLACEHOLDER(e259-side): sizes estimated from photos.
 */
import {
  E259_BAND_BOTTOM_M,
  E259_BAND_TOP_M,
  E259_DOOR_TOP_M,
  E259_DOOR_WIDTH_M,
  E259_FLOOR_HEIGHT_M,
  E259_WINDOW_BOTTOM_M,
  E259_WINDOW_HEIGHT_M,
} from '../../../src/sim/e259.ts';
import { loft, roundedRect } from '../loft.ts';
import type { MaterialName } from '../materials.ts';
import type { Parts } from '../parts.ts';
import type { BodySection, Pt } from '../profile.ts';
import { sideFlat } from '../side.ts';

const MULLION_M = 0.07;
const SEAM_M = 0.016;

/** A strip on the (possibly narrowing) side wall from y0 to y1 and z0 to z1, `lift` m proud of it. */
function wallPanel(s: BodySection, side: 1 | -1, y0: number, y1: number, z0: number, z1: number, lift: number) {
  const right = s.side(y0, y1, 10).map(([x, y]): Pt => [x + lift, y]);
  const pts = side > 0 ? right : [...right].reverse().map(([x, y]): Pt => [-x, y]);
  return loft([{ pts, z: z0 }, { pts, z: z1 }], false);
}

function flat(parts: Parts, material: MaterialName, s: BodySection, outline: Pt[], lift: number): void {
  for (const side of [1, -1] as const) parts.add(material, sideFlat(outline, side, s.halfWidth + lift));
}

/** Black window band from z0 to z1 with glass panes of about `pane` m. */
export function addWindowBand(parts: Parts, s: BodySection, z0: number, z1: number, pane = 3.4): void {
  const yc = (E259_BAND_BOTTOM_M + E259_BAND_TOP_M) / 2;
  flat(parts, 'black', s, roundedRect((z0 + z1) / 2, yc, z1 - z0, E259_BAND_TOP_M - E259_BAND_BOTTOM_M, 0.1), 0.003);
  const inner = z1 - z0 - 0.24;
  const n = Math.max(1, Math.round(inner / pane));
  const w = (inner - (n - 1) * MULLION_M) / n;
  const y = E259_WINDOW_BOTTOM_M + E259_WINDOW_HEIGHT_M / 2;
  for (let i = 0; i < n; i++) {
    const z = z0 + 0.12 + w / 2 + i * (w + MULLION_M);
    flat(parts, 'glass', s, roundedRect(z, y, w, E259_WINDOW_HEIGHT_M, 0.05), 0.006);
  }
}

/** A small black-framed window centred at (zc, yc). */
export function addSmallWindow(parts: Parts, s: BodySection, zc: number, yc: number, w: number, h: number): void {
  flat(parts, 'black', s, roundedRect(zc, yc, w + 0.08, h + 0.08, 0.07), 0.007);
  flat(parts, 'glass', s, roundedRect(zc, yc, w, h, 0.05), 0.01);
}

/** Plug door (white, flush) of `width` centred at zc, with a dark seam and a window. */
export function addDoor(parts: Parts, s: BodySection, zc: number, width = E259_DOOR_WIDTH_M, top = E259_DOOR_TOP_M): void {
  const [z0, z1] = [zc - width / 2, zc + width / 2];
  const bottom = E259_FLOOR_HEIGHT_M - 0.04;
  for (const side of [1, -1] as const) {
    parts.add('rubber', wallPanel(s, side, bottom - SEAM_M, top + SEAM_M, z0 - SEAM_M, z1 + SEAM_M, 0.002));
    parts.add('nexWhite', wallPanel(s, side, bottom, top, z0, z1, 0.004));
  }
  const ww = Math.min(0.42, width - 0.3);
  addSmallWindow(parts, s, zc, 2.56, ww, 0.82);
}
