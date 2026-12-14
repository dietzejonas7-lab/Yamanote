/**
 * Antennas on the cab car roof: tapered masts on square base plates, a thin
 * whip and a small dome. Places and sizes in src/sim/e235Equipment.ts
 * (photo U2 and the TF3 mod, ≈).
 */
import { CylinderGeometry, SphereGeometry } from 'three';
import * as E from '../../src/sim/e235Equipment.ts';
import type { Parts } from './parts.ts';
import type { BodySection } from './profile.ts';
import { boxFromTo, cylinderY } from './shapes.ts';

const PLATE_THICKNESS_M = 0.012;
const SINK_M = 0.01;

/** All roof antennas of the cab car, distances measured back from the front face at zFace. */
export function addCabRoofAntennas(parts: Parts, s: BodySection, zFace: number): void {
  for (const a of E.CAB_ROOF_ANTENNAS) {
    const z = zFace - a.fromFront;
    const y = s.heightAt(a.x);
    if (a.kind === 'whip') {
      const [r, h] = E.ANTENNA_WHIP_M;
      parts.add('black', cylinderY(r, y - SINK_M, y + h, a.x, z, 8), 'black');
    } else if (a.kind === 'dome') {
      const [r, h] = E.ANTENNA_DOME_M;
      const dome = new SphereGeometry(r, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2);
      dome.scale(1, h / r, 1);
      dome.translate(a.x, y - 0.004, z);
      parts.add('coupler', dome, 'coupler');
    } else {
      const half = E.ANTENNA_PLATE_M / 2;
      const top = y + PLATE_THICKNESS_M;
      const plate = boxFromTo(a.x - half, y - SINK_M, z - half, a.x + half, top, z + half);
      const [r0, r1] = E.ANTENNA_MAST_RADII_M;
      const mast = new CylinderGeometry(r1, r0, E.ANTENNA_MAST_HEIGHT_M, 14);
      mast.translate(a.x, top + E.ANTENNA_MAST_HEIGHT_M / 2, z);
      parts.add('coupler', [plate, mast], 'coupler');
    }
  }
}
