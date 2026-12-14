/**
 * Car body shell of the E235: roof and corner lofted from the cross-section,
 * end walls, gangway. The side walls are in sideWall.ts.
 */
import {
  BODY_END_GAP_M,
  FLOOR_HEIGHT_M,
  ROOF_RIB_HALF_SPAN_M,
  ROOF_RIB_HEIGHT_M,
  ROOF_RIB_PITCH_M,
} from '../../src/sim/e235Body.ts';
import { END_COVER_M, GANGWAY_TOP_M, GANGWAY_WIDTH_M, JUMPER_HOSES_M } from '../../src/sim/e235Equipment.ts';
import type { Opening } from '../../src/sim/e235Side.ts';
import { BoxGeometry, type BufferGeometry, CubicBezierCurve3, TubeGeometry, Vector3 } from 'three';
import { boxFromTo } from './shapes.ts';
import { cap, loft, roundedRect } from './loft.ts';
import type { Parts } from './parts.ts';
import type { BodySection, Pt } from './profile.ts';
import type { Side } from './side.ts';

const BELLOWS_DEPTH_M = 0.25;
/** Half widths of a roof rib at its foot and crest, how far the foot sinks in. */
const RIB_FOOT_M = 0.012;
const RIB_CREST_M = 0.005;
const RIB_SINK_M = 0.002;
const RIB_END_GAP_M = 0.01;

/** Longitudinal ribs on the roof sheet (own mesh, so the roof keeps its real top height). */
function roofRibs(s: BodySection, z0: number, z1: number): BufferGeometry[] {
  const count = Math.round((2 * ROOF_RIB_HALF_SPAN_M) / ROOF_RIB_PITCH_M) + 1;
  const pitch = (2 * ROOF_RIB_HALF_SPAN_M) / (count - 1);
  const ribs: BufferGeometry[] = [];
  for (let k = 0; k < count; k++) {
    const x = ROOF_RIB_HALF_SPAN_M - k * pitch;
    const crest = s.heightAt(x) + ROOF_RIB_HEIGHT_M;
    const pts: Pt[] = [
      [x + RIB_FOOT_M, s.heightAt(x + RIB_FOOT_M) - RIB_SINK_M],
      [x + RIB_CREST_M, crest],
      [x - RIB_CREST_M, crest],
      [x - RIB_FOOT_M, s.heightAt(x - RIB_FOOT_M) - RIB_SINK_M],
    ];
    ribs.push(loft([{ pts, z: z0 + RIB_END_GAP_M }, { pts, z: z1 - RIB_END_GAP_M }], false));
  }
  return ribs;
}

/** Roof (grey) with its ribs and the rounded corners (stainless) from z0 to z1. */
export function addRoof(parts: Parts, s: BodySection, z0: number, z1: number): void {
  parts.add('roof', loft([{ pts: s.roof, z: z0 }, { pts: s.roof, z: z1 }], false), 'roof');
  parts.add('roof', roofRibs(s, z0, z1), 'roofRibs');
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

/** Anti-fall plates beside the gangway, standing out from the end wall at z into the gap. */
function endCovers(s: BodySection, z: number, facing: Side): BufferGeometry[] {
  const c = END_COVER_M;
  const zOut = z + facing * c.out;
  return [1, -1].map((side) => {
    const x = side * (s.sideX(c.bottom) - c.inset);
    return boxFromTo(x - c.thickness / 2, c.bottom, Math.min(z, zOut), x + c.thickness / 2, c.top, Math.max(z, zOut));
  });
}

/** Jumper hoses: from sockets under the body end down to their lowest point in the coupling plane. */
function jumperHoses(z: number, facing: Side): BufferGeometry[] {
  const h = JUMPER_HOSES_M;
  const zPlane = z + facing * BODY_END_GAP_M;
  const zSocket = z - facing * h.socketIn;
  const hoses: BufferGeometry[] = [];
  for (const side of [1, -1]) {
    h.x.forEach((x, i) => {
      const low = h.low[i]!;
      const curve = new CubicBezierCurve3(
        new Vector3(side * x, h.socketY, zSocket),
        new Vector3(side * x, low - 0.05, zSocket + facing * 0.05),
        new Vector3(side * x, low, zPlane - facing * 0.25),
        new Vector3(side * x, low, zPlane),
      );
      const g = new TubeGeometry(curve, 14, h.radius, 7, false);
      g.deleteAttribute('uv');
      hoses.push(g);
    });
  }
  return hoses;
}

/**
 * End wall at z (facing ±z) with the gangway bellows towards the coupling
 * plane, the anti-fall plates and (unless `simple`) the jumper hoses.
 */
export function addEnd(parts: Parts, s: BodySection, z: number, facing: Side, simple = false): void {
  parts.add('stainless', endCovers(s, z, facing), 'endCovers');
  if (!simple) parts.add('rubber', jumperHoses(z, facing), 'hoses');
  parts.add('stainless', cap(s.closed, z, facing), 'body');
  const h = GANGWAY_TOP_M - (FLOOR_HEIGHT_M - 0.08);
  const bellows = new BoxGeometry(GANGWAY_WIDTH_M, h, BELLOWS_DEPTH_M);
  bellows.translate(0, GANGWAY_TOP_M - h / 2, z + (facing * BELLOWS_DEPTH_M) / 2);
  parts.add('rubber', bellows, 'rubber');
}
