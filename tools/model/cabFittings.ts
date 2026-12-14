/**
 * Small fittings on the walls and ceiling of the cab, after photos R1/R2 of
 * the real cab: platform monitor on the left windscreen pillar, emergency
 * brake box above the left side window, rod of the sun blind, air outlet.
 */
import type { BufferGeometry } from 'three';
import { CAB_CEILING_M as C, CAB_HALF_WIDTH_M as W, OVERHEAD_DEPTH_M } from '../../src/sim/e235Cab.ts';
import { DIVIDER_M } from '../../src/sim/e235Front.ts';
import type { CabFrame } from './cabRoom.ts';
import { planeY, planeZ, rect } from './cabShapes.ts';
import type { Parts } from './parts.ts';
import { boxFromTo, rod } from './shapes.ts';

// PLACEHOLDER(e235-cab): places and sizes read off the photos (≈ ±5 cm).
const MONITOR = { x: 1.15, y: 2.88, w: 0.17, h: 0.2, fromFront: 0.12 };
const BLIND_ROD = { x: -0.45, bottom: 2.75, fromFront: 0.06 };

export function addCabFittings(parts: Parts, f: CabFrame): void {
  const black: BufferGeometry[] = [];
  const light: BufferGeometry[] = [];
  // Monitor on a bracket at the left windscreen pillar, facing the driver.
  const m = MONITOR;
  const zm = f.zFront - m.fromFront;
  black.push(boxFromTo(m.x - m.w / 2, m.y - m.h / 2, zm, m.x + m.w / 2, m.y + m.h / 2, zm + 0.05));
  black.push(rod([m.x + 0.05, m.y, zm + 0.05], [W - 0.06, m.y + 0.05, f.zFront], 0.012));
  parts.add('screen', planeZ(zm - 0.002, -1, rect(m.x - m.w / 2 + 0.012, m.y - m.h / 2 + 0.015, m.x + m.w / 2 - 0.012, m.y + m.h / 2 - 0.012)), 'cabScreens');
  // Emergency-brake box above the left side window (labelled 非常ブレーキ on R2), and a small black box beside it.
  light.push(boxFromTo(W - 0.1, 2.99, f.zFront - 0.75, W, 3.14, f.zFront - 0.42));
  black.push(boxFromTo(W - 0.12, 3.06, f.zFront - 0.98, W, 3.13, f.zFront - 0.86));
  // Rod hanging from the overhead box in front of the right part of the windscreen (sun blind, R1/R2).
  const zr = f.zFront - BLIND_ROD.fromFront;
  black.push(rod([BLIND_ROD.x, DIVIDER_M - 0.01, zr], [BLIND_ROD.x, BLIND_ROD.bottom, zr], 0.012));
  // Air outlet hanging from the ceiling, light with dark slots (R1, top).
  const z0 = f.zFront - OVERHEAD_DEPTH_M - 0.9;
  const z1 = f.zFront - OVERHEAD_DEPTH_M - 0.25;
  light.push(boxFromTo(-0.35, C - 0.09, z0, 0.45, C, z1));
  for (let k = 0; k < 4; k++) {
    const z = z0 + 0.1 + k * 0.13;
    black.push(planeY(C - 0.093, -1, rect(-0.28, z, 0.38, z + 0.03)));
  }
  parts.add('black', black, 'cabBlack');
  parts.add('equipment', light, 'cabEquipment');
}
