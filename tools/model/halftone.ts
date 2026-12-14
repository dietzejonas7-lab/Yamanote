/**
 * Halftone of the cab front: square dots on a staggered grid. Where the
 * black share is above one half, green dots lie on a black ground (the
 * ground is part of the black band); below, black dots on the green face.
 */
import { BufferGeometry, Float32BufferAttribute } from 'three';
import {
  HALFTONE_BOTTOM_ROW_M,
  HALFTONE_PITCH_M,
  HALFTONE_ROWS,
  HALFTONE_TOP_ROW_M,
} from '../../src/sim/e235Front.ts';

const ROW_M = (HALFTONE_TOP_ROW_M - HALFTONE_BOTTOM_ROW_M) / (HALFTONE_ROWS - 1);

/** Lower edge of the black ground: half a row below the last row that is mostly black. */
export const HALFTONE_BLACK_BOTTOM_M = HALFTONE_TOP_ROW_M - (HALFTONE_ROWS / 2 - 0.5) * ROW_M;

function squares(list: [number, number, number][], z: number): BufferGeometry {
  const pos: number[] = [];
  const index: number[] = [];
  for (const [x, y, size] of list) {
    const h = size / 2;
    const i = pos.length / 3;
    pos.push(x - h, y - h, z, x + h, y - h, z, x + h, y + h, z, x - h, y + h, z);
    index.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Dots between ±halfWidth: green dots at zGreen, black dots at zBlack. */
export function halftone(halfWidth: number, zBlack: number, zGreen: number): { black: BufferGeometry; green: BufferGeometry } {
  const p = HALFTONE_PITCH_M;
  const cols = Math.floor((2 * halfWidth) / p);
  const x0 = -(cols * p) / 2;
  const black: [number, number, number][] = [];
  const green: [number, number, number][] = [];
  for (let r = 0; r < HALFTONE_ROWS; r++) {
    const y = HALFTONE_TOP_ROW_M - r * ROW_M;
    const share = 1 - (r + 0.5) / HALFTONE_ROWS;
    const mostlyBlack = share > 0.5;
    const size = Math.sqrt((mostlyBlack ? 1 - share : share) * p * ROW_M);
    // Black dots sit on the grid, green dots in the gaps between them. The
    // shift stays below one pitch, so every row reaches both sides alike.
    const offset = (((r % 2) + (mostlyBlack ? 1 : 0)) % 2) * (p / 2);
    for (let c = 0; c <= cols; c++) {
      const x = x0 + offset + c * p;
      if (Math.abs(x) + size / 2 > halfWidth) continue;
      (mostlyBlack ? green : black).push([x, y, size]);
    }
  }
  return { black: squares(black, zBlack), green: squares(green, zGreen) };
}
