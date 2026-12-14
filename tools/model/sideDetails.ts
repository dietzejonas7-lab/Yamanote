/**
 * Small parts on the car sides after the TF3 mod (src/sim/e235Side.ts):
 * raised frames round windows and doors, the bar in wide windows, grab
 * rails beside the crew door, the side destination display.
 */
import { BoxGeometry, type BufferGeometry, Object3D } from 'three';
import {
  CAB_WINDOW_DIVIDER_AT,
  CREW_RAIL,
  DOOR_FRAME_M,
  SIDE_DISPLAY_M,
  WIDE_WINDOW_DIVIDER_AT,
  WIDE_WINDOW_MIN_M,
  WINDOW_DIVIDER_WIDTH_M,
  WINDOW_FRAME_M,
  SIDE_DISPLAY_NODES,
} from '../../src/sim/e235Side.ts';
import { flipFaces, roundedRect } from './loft.ts';
import type { Parts } from './parts.ts';
import type { BodySection, Pt } from './profile.ts';
import { grow, reveal, sideFlat, type Side } from './side.ts';
import { boxFromTo, rod } from './shapes.ts';

/** Name prefix of the side display nodes: `side_display_l` (+x) and `side_display_r` (−x). */
export function sideDisplayNodeName(side: Side): string {
  return side > 0 ? SIDE_DISPLAY_NODES.left : SIDE_DISPLAY_NODES.right;
}

/** Raised ring round `hole` on the wall |x| = x. */
export function frameRing(hole: Pt[], side: Side, x: number, width: number, proud: number): BufferGeometry[] {
  const outer = grow(hole, width);
  const face = x + proud;
  return [sideFlat(outer, side, face, [hole]), flipFaces(reveal(outer, side, face, proud)), reveal(hole, side, face, proud)];
}

function extent(pts: Pt[]): { z0: number; z1: number; y0: number; y1: number } {
  const zs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return { z0: Math.min(...zs), z1: Math.max(...zs), y0: Math.min(...ys), y1: Math.max(...ys) };
}

/** Upright bar across a window at model z, from the glass to the wall face. */
function divider(win: Pt[], z: number, side: Side, x: number): BufferGeometry {
  const e = extent(win);
  const w = WINDOW_DIVIDER_WIDTH_M / 2;
  const [xa, xb] = [side * (x - 0.03), side * (x - 0.004)];
  return boxFromTo(Math.min(xa, xb), e.y0, z - w, Math.max(xa, xb), e.y1, z + w);
}

/**
 * Frames round the passenger windows and the bar in the wide ones; `cab` is
 * the cab side window (split near its front), if the car has one.
 */
export function addWindowDetails(parts: Parts, s: BodySection, windows: Pt[][], cab?: Pt[]): void {
  const x = s.halfWidth;
  for (const side of [1, -1] as Side[]) {
    for (const win of windows) {
      parts.add('stainless', frameRing(win, side, x, WINDOW_FRAME_M.width, WINDOW_FRAME_M.proud), 'frames');
      const e = extent(win);
      const w = e.z1 - e.z0;
      if (win === cab) {
        parts.add('black', divider(win, e.z1 - CAB_WINDOW_DIVIDER_AT * w, side, x), 'black');
      } else if (w >= WIDE_WINDOW_MIN_M) {
        const z = side < 0 ? e.z0 + WIDE_WINDOW_DIVIDER_AT * w : e.z1 - WIDE_WINDOW_DIVIDER_AT * w;
        parts.add('black', divider(win, z, side, x), 'black');
      }
    }
  }
}

/** Frame strips beside and over a door opening from z0 to z1, above the narrowing at `t`. */
export function addDoorFrame(parts: Parts, s: BodySection, z0: number, z1: number, t: number, top: number): void {
  const { width: w, proud: p } = DOOR_FRAME_M;
  const x = s.halfWidth;
  for (const side of [1, -1] as Side[]) {
    const [xa, xb] = [side * x, side * (x + p)];
    const [x0, x1] = [Math.min(xa, xb), Math.max(xa, xb)];
    parts.add('stainless', boxFromTo(x0, t, z0 - w, x1, top + w, z0), 'frames');
    parts.add('stainless', boxFromTo(x0, t, z1, x1, top + w, z1 + w), 'frames');
    parts.add('stainless', boxFromTo(x0, top, z0, x1, top + w, z1), 'frames');
  }
}

/** Grab rails on both sides of the crew door (door from z0 to z1), with stand-offs. */
export function addCrewRails(parts: Parts, s: BodySection, z0: number, z1: number): void {
  const r = CREW_RAIL;
  const xr = s.halfWidth + r.standOff;
  for (const side of [1, -1] as Side[]) {
    for (const z of [z0 - r.fromEdge, z1 + r.fromEdge]) {
      parts.add('stainless', rod([side * xr, r.bottom, z], [side * xr, r.top, z], r.radius), 'rails');
      for (const y of [r.bottom + 0.03, r.top - 0.03]) {
        parts.add('stainless', rod([side * (s.sideX(y) - 0.01), y, z], [side * xr, y, z], r.radius * 0.8, r.radius * 0.8, 6), 'rails');
      }
    }
  }
}

/**
 * Black housing of the side destination display at model z on both sides,
 * and the nodes the game draws the display on (facing out, +x of the node
 * along the side as seen from outside).
 */
export function addSideDisplays(parts: Parts, s: BodySection, z: number): Object3D[] {
  const d = SIDE_DISPLAY_M;
  const yc = d.bottom + d.height / 2;
  const nodes: Object3D[] = [];
  for (const side of [1, -1] as Side[]) {
    const bezel = roundedRect(z, yc, d.width + 2 * d.bezel, d.height + 2 * d.bezel, 0.01);
    parts.add('led', sideFlat(bezel, side, s.halfWidth + 0.006), 'led');
    const edge = new BoxGeometry(0.006, d.height + 2 * d.bezel, d.width + 2 * d.bezel);
    edge.translate(side * (s.halfWidth + 0.003), yc, z);
    parts.add('led', edge, 'led');
    const node = new Object3D();
    node.name = sideDisplayNodeName(side);
    node.position.set(side * (s.halfWidth + 0.008), yc, z);
    node.rotation.set(0, (side * Math.PI) / 2, 0);
    node.userData = { width: d.width, height: d.height };
    nodes.push(node);
  }
  return nodes;
}
