/**
 * Car body shell of the E235: roof and corner lofted from the cross-section,
 * end walls, gangway. The side walls are in sideWall.ts.
 */
import { FLOOR_HEIGHT_M } from '../../src/sim/e235Body.ts';
import { GANGWAY_TOP_M, GANGWAY_WIDTH_M } from '../../src/sim/e235Equipment.ts';
import type { Opening } from '../../src/sim/e235Side.ts';
import { BoxGeometry } from 'three';
import { cap, loft, roundedRect } from './loft.ts';
import type { Parts } from './parts.ts';
import type { BodySection, Pt } from './profile.ts';
import type { Side } from './side.ts';

const BELLOWS_DEPTH_M = 0.25;

/** Roof (grey) and the rounded corners (stainless) from z0 to z1. */
export function addRoof(parts: Parts, s: BodySection, z0: number, z1: number): void {
  parts.add('roof', loft([{ pts: s.roof, z: z0 }, { pts: s.roof, z: z1 }], false), 'roof');
  for (const f of s.fillets) {
    parts.add('stainless', loft([{ pts: f, z: z0 }, { pts: f, z: z1 }], false), 'body');
  }
}

/** Opening outline (z, y) of a window or door at body position z = zOf(u). */
export function openingOutline(o: Opening, zOf: (u: number) => number, corner: number): Pt[] {
  const za = zOf(o.u0);
  const zb = zOf(o.u1);
  return roundedRect((za + zb) / 2, (o.bottom + o.top) / 2, Math.abs(zb - za), o.top - o.bottom, corner);
}

/** End wall at z (facing ±z) with the gangway bellows towards the coupling plane. */
export function addEnd(parts: Parts, s: BodySection, z: number, facing: Side): void {
  parts.add('stainless', cap(s.closed, z, facing), 'body');
  const h = GANGWAY_TOP_M - (FLOOR_HEIGHT_M - 0.08);
  const bellows = new BoxGeometry(GANGWAY_WIDTH_M, h, BELLOWS_DEPTH_M);
  bellows.translate(0, GANGWAY_TOP_M - h / 2, z + (facing * BELLOWS_DEPTH_M) / 2);
  parts.add('rubber', bellows, 'rubber');
}
