/**
 * Antennas on the cab car roof: tapered masts on square base plates that
 * follow the roof camber, and a small dome. Places and sizes in
 * src/sim/e235Equipment.ts (TF3 mod, ≈).
 */
import { BoxGeometry, CylinderGeometry, SphereGeometry } from 'three';
import * as E from '../../src/sim/e235Equipment.ts';
import type { Parts } from './parts.ts';
import type { BodySection } from './profile.ts';

const PLATE_THICKNESS_M = 0.012;
const SINK_M = 0.01;

/** Roof antennas of a cab car, distances measured back from the front face at zFace. */
export function addCabRoofAntennas(parts: Parts, s: BodySection, zFace: number, antennas: readonly E.RoofAntenna[]): void {
  for (const a of antennas) {
    const z = zFace - a.fromFront;
    const y = s.heightAt(a.x);
    if (a.kind === 'dome') {
      const [r, h] = E.ANTENNA_DOME_M;
      const dome = new SphereGeometry(r, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2);
      dome.scale(1, h / r, 1);
      dome.translate(a.x, y - 0.004, z);
      parts.add('coupler', dome, 'coupler');
    } else {
      const slope = (s.heightAt(a.x + 0.01) - s.heightAt(a.x - 0.01)) / 0.02;
      const plate = new BoxGeometry(E.ANTENNA_PLATE_M, PLATE_THICKNESS_M + SINK_M, E.ANTENNA_PLATE_M);
      plate.translate(0, (PLATE_THICKNESS_M - SINK_M) / 2, 0);
      plate.rotateZ(Math.atan(slope));
      plate.translate(a.x, y, z);
      const top = y + PLATE_THICKNESS_M;
      const [r0, r1] = E.ANTENNA_MAST_RADII_M;
      const mast = new CylinderGeometry(r1, r0, E.ANTENNA_MAST_HEIGHT_M, 14);
      mast.translate(a.x, top + E.ANTENNA_MAST_HEIGHT_M / 2, z);
      parts.add('coupler', [plate, mast], 'coupler');
    }
  }
}
