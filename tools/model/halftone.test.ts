import { describe, expect, it } from 'vitest';
import type { BufferGeometry } from 'three';
import { halftone } from './halftone.ts';

/** Dot corners as sorted "x,y" keys, and the same mirrored to −x. */
function corners(g: BufferGeometry): { keys: string[]; mirrored: string[] } {
  const p = g.getAttribute('position');
  const keys: string[] = [];
  const mirrored: string[] = [];
  const k = (x: number, y: number) => `${x.toFixed(4)},${y.toFixed(4)}`;
  for (let i = 0; i < p.count; i++) {
    keys.push(k(p.getX(i), p.getY(i)));
    mirrored.push(k(-p.getX(i) || 0, p.getY(i)));
  }
  return { keys: keys.sort(), mirrored: mirrored.sort() };
}

describe('halftone of the cab front', () => {
  it('is symmetric, so the dots reach both sides alike', () => {
    for (const halfWidth of [1.397, 1.4, 1.35]) {
      const { black, green } = halftone(halfWidth, 0, 0.001);
      for (const g of [black, green]) {
        const { keys, mirrored } = corners(g);
        expect(keys.length).toBeGreaterThan(0);
        expect(mirrored).toEqual(keys);
      }
    }
  });
});
