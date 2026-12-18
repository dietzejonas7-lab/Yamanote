import { Box3, Mesh, type MeshStandardMaterial, type Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import { S209_BODY_WIDTH_M, S209_CAR_LENGTH_M, S209_GUTTER_PROUD_M, S209_ROOF_TOP_M } from '../../../src/sim/s209.ts';
import { buildS209Kuha, buildS209Moha208, buildS209Moha209, buildS209Saha } from './cars.ts';
import { s209Section } from './section.ts';

function materials(car: Object3D): string[] {
  const names: string[] = [];
  car.traverse((o) => {
    if (o instanceof Mesh) names.push((o.material as MeshStandardMaterial).name);
  });
  return names;
}

describe('209-500 car models', () => {
  it('builds the body section to the real width and roof height', () => {
    const s = s209Section();
    expect(2 * s.halfWidth).toBeCloseTo(S209_BODY_WIDTH_M, 9);
    expect(s.heightAt(0)).toBeCloseTo(S209_ROOF_TOP_M, 9);
    expect(s.sideTop).toBeGreaterThan(3.38);
  });

  it.each([
    ['moha209', buildS209Moha209],
    ['moha208', buildS209Moha208],
    ['saha', buildS209Saha],
  ])('fits the %s between its coupling planes and inside the gutters', (_name, build) => {
    const box = new Box3().setFromObject(build());
    expect(box.min.z).toBeCloseTo(-S209_CAR_LENGTH_M / 2, 3);
    expect(box.max.z).toBeCloseTo(S209_CAR_LENGTH_M / 2, 3);
    expect(box.max.x).toBeLessThanOrEqual(S209_BODY_WIDTH_M / 2 + S209_GUTTER_PROUD_M + 0.005);
  });

  it('keeps glass and lamps apart on the cab car, so the game can light the lamps', () => {
    const cab = materials(buildS209Kuha());
    expect(cab).toEqual(expect.arrayContaining(['glass', 'lamp', 'tailLamp', 'far']));
    expect(materials(buildS209Saha())).not.toContain('tailLamp');
  });
});
