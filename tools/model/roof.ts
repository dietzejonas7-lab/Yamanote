/**
 * Roof of the モハE235 around the pantograph (pantograph itself:
 * pantograph.ts), after the TF3 mod: surge arrester on its own plate, and two
 * flat cable runs from the insulators to the near car end, joining before it.
 * Also the raised flat strips along both roof edges of every car.
 */
import {
  ARRESTER_AT_M,
  ARRESTER_M,
  PANTOGRAPH_INSULATOR_X_M,
  PANTOGRAPH_INSULATOR_Z_M,
  ROOF_CABLE_WIDTH_M,
  ROOF_CABLE_X_M,
} from '../../src/sim/e235Equipment.ts';
import { ROOF_EDGE_STRIP_M } from '../../src/sim/e235Body.ts';
import type { Parts } from './parts.ts';
import type { BodySection } from './profile.ts';
import { roofPlate, roofStrip } from './roofPlate.ts';
import { cylinderY } from './shapes.ts';

const CABLE_THICKNESS_M = 0.012;
/** Where the two runs join (x, distance before the car end) and run on to the end. */
const JOIN: [number, number] = [-0.2, 0.4];

/**
 * Arrester and cable runs of a pantograph centred at zc; zEnd is the car end
 * the knee points to.
 */
export function addPantographRoof(parts: Parts, s: BodySection, zc: number, zEnd: number): void {
  const d = Math.sign(zEnd - zc);
  const [r, h] = ARRESTER_M;
  const [ax, az] = ARRESTER_AT_M;
  const plate = r + 0.06;
  const za = zc + d * az;
  parts.add('wheel', roofPlate(s, ax - plate, ax + plate, za - plate, za + plate, 0.02), 'underGear');
  const y0 = s.heightAt(ax) + 0.02;
  parts.add('bogie', cylinderY(r, y0, y0 + h, ax, za, 16), 'bogie');

  const [ix, iz] = [PANTOGRAPH_INSULATOR_X_M, PANTOGRAPH_INSULATOR_Z_M];
  const [xa, xb] = ROOF_CABLE_X_M;
  const join: [number, number] = [JOIN[0], zEnd - d * JOIN[1]];
  const runA: [number, number][] = [[-ix, zc - d * iz], [xa, zc - d * (iz - 0.2)], [xa, zEnd - d * 0.9], join];
  const runB: [number, number][] = [[ix, zc + d * iz], [xb, zc + d * (iz + 0.2)], [xb, zEnd - d * 1.3], join];
  const end: [number, number][] = [join, [join[0], zEnd - d * 0.03]];
  for (const run of [runA, runB, end]) {
    parts.add('bogie', roofStrip(s, run, ROOF_CABLE_WIDTH_M, CABLE_THICKNESS_M), 'bogie');
  }
}

/** Raised flat strips along both roof edges from z0 to z1 (mod: all cars). */
export function addRoofEdgeStrips(parts: Parts, s: BodySection, z0: number, z1: number): void {
  const { x: [x0, x1], inset, thickness } = ROOF_EDGE_STRIP_M;
  for (const [a, b] of [[x0, x1], [-x1, -x0]] as const) {
    parts.add('roof', roofPlate(s, a, b, z0 + inset, z1 - inset, thickness, 6), 'roofStrips');
  }
}
