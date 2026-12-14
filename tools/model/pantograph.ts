/**
 * Single-arm pantograph PS33H of the モハE235, lowered, shaped after the TF3
 * mod (user decision for the roof garden, 14.12.2026): two slabs along the
 * car, four post insulators, an X-shaped base frame, bearing block with the
 * raising cylinder, lower arm with push rod, knee, upper arm with guide rod,
 * collector head with two strips and bent horns.
 */
import { CylinderGeometry, QuadraticBezierCurve3, TubeGeometry, Vector3 } from 'three';
import {
  PANTOGRAPH_ARMS_M,
  PANTOGRAPH_BASE_M,
  PANTOGRAPH_HEAD_WIDTH_M,
  PANTOGRAPH_INSULATOR_X_M,
  PANTOGRAPH_INSULATOR_Z_M,
  PANTOGRAPH_LOWERED_M,
  PANTOGRAPH_SLAB_M,
} from '../../src/sim/e235Equipment.ts';
import type { Parts } from './parts.ts';
import type { BodySection } from './profile.ts';
import { roofPlate } from './roofPlate.ts';
import { beam, boxFromTo, cylinderY, rod } from './shapes.ts';

type V3 = [number, number, number];

const SLAB_THICKNESS_M = 0.035;
/** Collector strips: height; half distance between the two strips. */
const STRIP_M = 0.04;
const STRIP_GAP_M = 0.11;
/** Bearing block and the frame rails it sits on. */
const RAIL_X_M = 0.12;
const RAIL_Z_M = 0.3;
const FRAME_M = 0.05;
/** Hinge of the lower arm ahead of the pantograph centre (towards the knee). */
const HINGE_AHEAD_M = 0.2;
/** Knee of the folded pantograph: how far it stays below the folded height (arm radius). */
const KNEE_BELOW_TOP_M = 0.03;

/** Post insulator from y0 to y1: core, two sheds, black cap. */
function insulator(parts: Parts, x: number, z: number, y0: number, y1: number): void {
  parts.add('equipment', cylinderY(0.03, y0, y1, x, z, 10), 'equipment');
  for (const k of [0.35, 0.7]) {
    const shed = new CylinderGeometry(0.06, 0.065, 0.03, 14);
    shed.translate(x, y0 + (y1 - y0) * k, z);
    parts.add('equipment', shed, 'equipment');
  }
  parts.add('black', cylinderY(0.028, y1 - 0.02, y1 + 0.005, x, z, 8), 'black');
}

/** Base: slabs, insulators, X-frame. Returns the frame top. */
function base(parts: Parts, s: BodySection, zc: number): number {
  const [ix, iz] = [PANTOGRAPH_INSULATOR_X_M, PANTOGRAPH_INSULATOR_Z_M];
  const [slabW, slabL] = PANTOGRAPH_SLAB_M;
  const y = s.heightAt(0) + PANTOGRAPH_BASE_M;
  for (const x of [-ix, ix]) {
    parts.add('wheel', roofPlate(s, x - slabW / 2, x + slabW / 2, zc - slabL, zc + slabL, SLAB_THICKNESS_M), 'underGear');
    for (const dz of [-iz, iz]) insulator(parts, x, zc + dz, s.heightAt(x) + SLAB_THICKNESS_M, y);
  }
  const mid = y + FRAME_M / 2;
  for (const sx of [-1, 1]) {
    parts.add('stainless', boxFromTo(sx * RAIL_X_M - 0.03, y, zc - RAIL_Z_M, sx * RAIL_X_M + 0.03, y + FRAME_M, zc + RAIL_Z_M), 'pantograph');
    for (const sz of [-1, 1]) {
      parts.add('stainless', beam([sx * RAIL_X_M, mid, zc + sz * RAIL_Z_M], [sx * ix, mid, zc + sz * iz], 0.07, FRAME_M), 'pantograph');
    }
  }
  for (const sz of [-1, 1]) {
    parts.add('stainless', boxFromTo(-RAIL_X_M, y, zc + sz * RAIL_Z_M - 0.03, RAIL_X_M, y + FRAME_M, zc + sz * RAIL_Z_M + 0.03), 'pantograph');
  }
  return y + FRAME_M;
}

/** Collector head centred at p: carrier, two strips, horns bent down at both ends. */
function head(parts: Parts, p: V3): void {
  const top = PANTOGRAPH_LOWERED_M;
  const half = PANTOGRAPH_HEAD_WIDTH_M / 2;
  const flat = half - 0.3;
  const [, py, pz] = p;
  parts.add('black', boxFromTo(-0.4, py - 0.025, pz - 0.07, 0.4, top - STRIP_M, pz + 0.07), 'pantograph-strips');
  for (const dz of [-STRIP_GAP_M, STRIP_GAP_M]) {
    parts.add('black', boxFromTo(-flat, top - STRIP_M, pz + dz - 0.025, flat, top, pz + dz + 0.025), 'pantograph-strips');
    for (const sx of [-1, 1]) {
      const curve = new QuadraticBezierCurve3(
        new Vector3(sx * flat, top - STRIP_M / 2, pz + dz),
        new Vector3(sx * half, top - STRIP_M / 2, pz + dz),
        new Vector3(sx * (half + 0.03), top - 0.17, pz + dz),
      );
      parts.add('stainless', new TubeGeometry(curve, 8, 0.017, 6, false), 'pantograph');
    }
  }
  for (const sx of [-1, 1]) {
    parts.add('stainless', boxFromTo(sx * 0.3 - 0.02, top - STRIP_M - 0.03, pz - STRIP_GAP_M, sx * 0.3 + 0.02, top - STRIP_M, pz + STRIP_GAP_M), 'pantograph');
  }
}

/**
 * Folded pantograph centred at zc; `dir` = ±1 points from the hinge of the
 * lower arm towards the knee (towards the nearer car end in the mod).
 */
export function addPantograph(parts: Parts, s: BodySection, zc: number, dir: 1 | -1): void {
  const frameTop = base(parts, s, zc);
  const [lower, upper] = PANTOGRAPH_ARMS_M;
  const hz = zc + dir * HINGE_AHEAD_M;
  const hinge: V3 = [0, frameTop + 0.03, hz];
  // Bearing block and raising cylinder beside it, towards the knee.
  parts.add('black', boxFromTo(-0.1, frameTop, hz - 0.1, 0.1, hinge[1] + 0.02, hz + 0.1), 'pantograph-strips');
  parts.add('stainless', rod([-0.2, frameTop + 0.05, hz + dir * 0.1], [-0.2, frameTop + 0.05, hz + dir * 0.55], 0.06, 0.042, 12), 'pantograph');
  // Folded arms: the knee just below the folded height, the head pivot back over the base.
  const kneeY = PANTOGRAPH_LOWERED_M - KNEE_BELOW_TOP_M;
  const alpha = Math.asin((kneeY - hinge[1]) / lower);
  const knee: V3 = [0, kneeY, hz + dir * lower * Math.cos(alpha)];
  const pivotY = PANTOGRAPH_LOWERED_M - STRIP_M - 0.025;
  const pivot: V3 = [0, pivotY, knee[2] - dir * Math.sqrt(upper * upper - (kneeY - pivotY) ** 2)];
  parts.add('stainless', rod(hinge, knee, 0.03, 0.026), 'pantograph');
  parts.add('stainless', rod([-0.1, hinge[1] - 0.02, hz - dir * 0.08], [-0.1, kneeY - 0.01, knee[2] - dir * 0.05], 0.011), 'pantograph');
  parts.add('stainless', boxFromTo(-0.11, kneeY - 0.03, knee[2] - 0.06, 0.12, kneeY + 0.03, knee[2] + 0.06), 'pantograph');
  parts.add('stainless', rod([0.08, kneeY, knee[2]], [0.06, pivotY, pivot[2]], 0.026, 0.02), 'pantograph');
  parts.add('stainless', rod([-0.06, kneeY - 0.005, knee[2] + dir * 0.04], [-0.05, pivotY, pivot[2]], 0.01), 'pantograph');
  head(parts, pivot);
}
