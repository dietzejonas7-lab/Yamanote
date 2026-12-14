/**
 * Roof equipment of the motor car: lowered single-arm pantograph on four
 * insulators, and the cable from it to the car end (air conditioner:
 * airConditioner.ts).
 */
import { CatmullRomCurve3, CylinderGeometry, TubeGeometry, Vector3 } from 'three';
import {
  PANTOGRAPH_BASE_M,
  PANTOGRAPH_CABLE_X_M,
  PANTOGRAPH_HEAD_WIDTH_M,
  PANTOGRAPH_LOWERED_M,
} from '../../src/sim/e235Equipment.ts';
import type { Parts } from './parts.ts';
import type { BodySection } from './profile.ts';
import { beam, boxFromTo, cylinderX, cylinderY } from './shapes.ts';

type V3 = [number, number, number];

/** Post insulator from y0 to y1: a core with three sheds. */
function insulator(parts: Parts, x: number, z: number, y0: number, y1: number): void {
  parts.add('equipment', cylinderY(0.035, y0, y1, x, z, 10), 'equipment');
  for (let i = 1; i <= 3; i++) {
    const y = y0 + ((y1 - y0) * i) / 4;
    const shed = new CylinderGeometry(0.07, 0.075, 0.016, 12);
    shed.translate(x, y, z);
    parts.add('equipment', shed, 'equipment');
  }
}

/**
 * Lowered single-arm pantograph centred at zc; `dir` = ±1 points from the
 * hinge of the lower arm towards the knee.
 */
export function addPantograph(parts: Parts, s: BodySection, zc: number, dir: 1 | -1): void {
  const roof = s.heightAt(0);
  const base = roof + PANTOGRAPH_BASE_M;
  const [bx, bz] = [0.42, 0.42];
  for (const x of [-bx, bx]) {
    for (const dz of [-bz, bz]) insulator(parts, x, zc + dz, s.heightAt(x) - 0.02, base);
  }
  // Base frame: two rails along the car, two cross members.
  const t = 0.06;
  for (const x of [-bx, bx]) parts.add('stainless', boxFromTo(x - t / 2, base, zc - 0.55, x + t / 2, base + t, zc + 0.55), 'pantograph');
  for (const dz of [-bz, bz]) parts.add('stainless', boxFromTo(-bx, base, zc + dz - t / 2, bx, base + t, zc + dz + t / 2), 'pantograph');
  // Hinge shaft, raising unit (spring box with cylinder) and damper.
  const hinge: V3 = [0, base + 0.1, zc - dir * 0.5];
  parts.add('stainless', cylinderX(0.035, 2 * bx, 0, hinge[1], hinge[2], 10), 'pantograph');
  parts.add('stainless', boxFromTo(-0.18, base + t, hinge[2] - 0.12, 0.18, base + 0.13, hinge[2] + 0.12), 'pantograph');
  parts.add('bogie', beam([0.25, base + 0.1, hinge[2]], [0.25, base + 0.09, zc + dir * 0.2], 0.05, 0.05), 'bogie');
  // Arms: lower arm hinge → knee, upper arm (two tubes) knee → head, balance rod.
  const top = PANTOGRAPH_LOWERED_M;
  const knee: V3 = [0, base + 0.1, zc + dir * 0.95];
  const head: V3 = [0, top - 0.06, zc];
  parts.add('stainless', beam(hinge, knee, 0.09, 0.07), 'pantograph');
  parts.add('stainless', cylinderX(0.045, 0.2, 0, knee[1], knee[2], 10), 'pantograph');
  for (const x of [-0.06, 0.06]) {
    parts.add('stainless', beam([x, knee[1] + 0.01, knee[2]], [x * 0.6, head[1], head[2]], 0.04, 0.04), 'pantograph');
  }
  parts.add('stainless', beam([0.1, hinge[1] + 0.04, hinge[2]], [0.03, head[1] - 0.04, zc + dir * 0.35], 0.02, 0.02), 'pantograph');
  // Collector head: two strips with horns bent down at both ends, on a cross bar.
  const half = PANTOGRAPH_HEAD_WIDTH_M / 2;
  const flat = half - 0.3;
  for (const dz of [-0.11, 0.11]) {
    parts.add('black', beam([-flat, top - 0.025, zc + dz], [flat, top - 0.025, zc + dz], 0.05, 0.05), 'pantograph-strips');
    for (const sx of [-1, 1]) {
      parts.add('stainless', beam([sx * flat, top - 0.045, zc + dz], [sx * half, top - 0.16, zc + dz], 0.035, 0.035), 'pantograph');
    }
  }
  parts.add('stainless', beam([0, top - 0.06, zc - 0.13], [0, top - 0.06, zc + 0.13], 0.08, 0.04), 'pantograph');
  for (const sx of [-1, 1]) {
    parts.add('stainless', beam([sx * 0.25, top - 0.07, zc - 0.13], [sx * 0.25, top - 0.07, zc + 0.13], 0.03, 0.03), 'pantograph');
  }
}

/**
 * Cable from the pantograph along the roof to the car end at zEnd and down
 * over the end (photo C2; route and size are placeholders).
 */
export function addRoofCable(parts: Parts, s: BodySection, zc: number, zEnd: number): void {
  const x = PANTOGRAPH_CABLE_X_M;
  const on = s.heightAt(x) + 0.06;
  const d = Math.sign(zEnd - zc);
  const pts: V3[] = [
    [0.42, s.heightAt(0.42) + PANTOGRAPH_BASE_M - 0.04, zc + d * 0.45],
    [x, on, zc + d * 0.9],
    [x, on, zEnd - d * 0.5],
    [x, on - 0.04, zEnd - d * 0.18],
    [x, on - 0.3, zEnd + d * 0.02],
    [x, on - 0.55, zEnd + d * 0.05],
  ];
  const curve = new CatmullRomCurve3(pts.map((p) => new Vector3(...p)));
  const tube = new TubeGeometry(curve, 28, 0.025, 6, false);
  parts.add('bogie', tube, 'bogie');
}
