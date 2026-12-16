/**
 * Passenger windows and doors on the E259 sides: glass panes in the black
 * band, single-leaf doors (935 mm, ja) in white with a small window.
 * PLACEHOLDER(e259-side): pane division, door height and door window.
 */
import {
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

const PANE_GAP_M = 0.1;
const PANE_CORNER_M = 0.06;
const DOOR_SEAM_M = 0.018;

/** A strip on the (possibly narrowing) side wall from y0 to y1 and z0 to z1, `lift` m proud of it. */
function wallPanel(s: BodySection, side: 1 | -1, y0: number, y1: number, z0: number, z1: number, lift: number) {
  const right = s.side(y0, y1, 10).map(([x, y]): Pt => [x + lift, y]);
  const pts = side > 0 ? right : [...right].reverse().map(([x, y]): Pt => [-x, y]);
  return loft([{ pts, z: z0 }, { pts, z: z1 }], false);
}

/** Window panes of `count` × `width` m centred at zc, in the vertical part of the side. */
export function addPanes(parts: Parts, s: BodySection, zc: number, count: number, width: number, material: MaterialName = 'glass'): void {
  const total = count * width + (count - 1) * PANE_GAP_M;
  const y = E259_WINDOW_BOTTOM_M + E259_WINDOW_HEIGHT_M / 2;
  for (let i = 0; i < count; i++) {
    const z = zc - total / 2 + width / 2 + i * (width + PANE_GAP_M);
    const outline = roundedRect(z, y, width, E259_WINDOW_HEIGHT_M, PANE_CORNER_M);
    for (const side of [1, -1] as const) parts.add(material, sideFlat(outline, side, s.halfWidth + 0.004));
  }
}

/** Passenger door centred at zc on both sides: dark seam, white leaf, window. */
export function addDoor(parts: Parts, s: BodySection, zc: number): void {
  const [z0, z1] = [zc - E259_DOOR_WIDTH_M / 2, zc + E259_DOOR_WIDTH_M / 2];
  const bottom = E259_FLOOR_HEIGHT_M;
  const top = E259_DOOR_TOP_M;
  const d = DOOR_SEAM_M;
  for (const side of [1, -1] as const) {
    parts.add('rubber', wallPanel(s, side, bottom - 0.01, top + d, z0 - d, z1 + d, 0.003));
    parts.add('nexWhite', wallPanel(s, side, bottom, top, z0, z1, 0.005));
    const win = roundedRect(zc, 2.5, 0.42, 0.75, 0.05);
    parts.add('glass', sideFlat(win, side, s.halfWidth + 0.007));
  }
}

/** Crew door outline (seam only) between z0 and z1. */
export function addCrewDoor(parts: Parts, s: BodySection, z0: number, z1: number): void {
  const d = DOOR_SEAM_M / 2;
  for (const side of [1, -1] as const) {
    for (const [a, b] of [[z0 - d, z0 + d], [z1 - d, z1 + d]] as const) {
      parts.add('rubber', wallPanel(s, side, 1.15, E259_DOOR_TOP_M, a, b, 0.003));
    }
  }
}
