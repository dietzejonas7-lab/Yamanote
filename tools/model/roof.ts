/** Roof equipment: air-conditioning unit and lowered single-arm pantograph. */
import {
  AC_LENGTH_M,
  AC_TOP_M,
  AC_WIDTH_M,
  PANTOGRAPH_HEAD_WIDTH_M,
  PANTOGRAPH_LOWERED_M,
} from '../../src/sim/e235Equipment.ts';
import { PlaneGeometry } from 'three';
import { prism } from './loft.ts';
import type { Parts } from './parts.ts';
import type { BodySection, Pt } from './profile.ts';
import { beam, cylinderY } from './shapes.ts';

/** Air-conditioning unit centred at zc, standing on the roof arc. */
export function addAirConditioner(parts: Parts, s: BodySection, zc: number): void {
  const w = AC_WIDTH_M / 2;
  const foot = s.heightAt(w) - 0.03;
  const chamfer = 0.1;
  const outline: Pt[] = [
    [-w, foot],
    [w, foot],
    [w, AC_TOP_M - chamfer],
    [w - chamfer, AC_TOP_M],
    [-w + chamfer, AC_TOP_M],
    [-w, AC_TOP_M - chamfer],
  ];
  parts.add('equipment', prism(outline, zc - AC_LENGTH_M / 2, zc + AC_LENGTH_M / 2), 'equipment');
  // Two fan grilles on top (placeholder layout).
  for (const dz of [-1, 1]) {
    const grille = new PlaneGeometry(2 * (w - chamfer - 0.1), AC_LENGTH_M / 2 - 0.5);
    grille.rotateX(-Math.PI / 2);
    grille.translate(0, AC_TOP_M + 0.002, zc + (dz * AC_LENGTH_M) / 4);
    parts.add('underfloor', grille, 'underfloor');
  }
}

/**
 * Lowered single-arm pantograph centred at zc; `dir` = ±1 points from the
 * hinge of the lower arm towards the knee.
 */
export function addPantograph(parts: Parts, s: BodySection, zc: number, dir: 1 | -1): void {
  const roof = s.heightAt(0);
  const base = roof + 0.16;
  for (const x of [-0.42, 0.42]) {
    for (const dz of [-0.42, 0.42]) {
      parts.add('equipment', cylinderY(0.055, s.heightAt(x) - 0.02, base, x, zc + dz, 10), 'equipment');
    }
  }
  parts.add('stainless', prism(
    [
      [-0.55, base],
      [0.55, base],
      [0.55, base + 0.05],
      [-0.55, base + 0.05],
    ],
    zc - 0.55,
    zc + 0.55,
  ), 'pantograph');
  const top = PANTOGRAPH_LOWERED_M;
  const hinge: [number, number, number] = [0, base + 0.09, zc - dir * 0.5];
  const knee: [number, number, number] = [0, base + 0.1, zc + dir * 0.95];
  const head: [number, number, number] = [0, top - 0.06, zc];
  parts.add('stainless', beam(hinge, knee, 0.09, 0.07), 'pantograph');
  parts.add('stainless', beam([0.04, knee[1] + 0.01, knee[2]], [0.04, head[1], head[2]], 0.05, 0.05), 'pantograph');
  parts.add('stainless', beam([-0.04, knee[1] + 0.01, knee[2]], [-0.04, head[1], head[2]], 0.05, 0.05), 'pantograph');
  // Collector head: two strips with horns bent down at both ends.
  const half = PANTOGRAPH_HEAD_WIDTH_M / 2;
  const flat = half - 0.3;
  for (const dz of [-0.11, 0.11]) {
    parts.add('black', beam([-flat, top - 0.025, zc + dz], [flat, top - 0.025, zc + dz], 0.05, 0.05), 'pantograph-strips');
    for (const sx of [-1, 1]) {
      parts.add('stainless', beam([sx * flat, top - 0.045, zc + dz], [sx * half, top - 0.16, zc + dz], 0.035, 0.035), 'pantograph');
    }
  }
  parts.add('stainless', beam([0, top - 0.06, zc - 0.13], [0, top - 0.06, zc + 0.13], 0.08, 0.04), 'pantograph');
}
