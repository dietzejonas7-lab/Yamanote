/**
 * Window patterns of the city's facades, drawn by the facade material from a
 * few numbers per wall: floor height, window bay, window size and sill, the
 * ground floor, and flags for balconies and shop fronts. Engine-free.
 *
 * PLACEHOLDER(city-buildings): typical Japanese window sizes by eye.
 */
import type { BuildingSpec } from './buildingSpec.ts';
import { between, mulberry32 } from './rng.ts';

export interface Facade {
  floorH: number;
  /** Width of one window bay and of the window in it. */
  bay: number;
  winW: number;
  /** Window height and its sill above the floor. */
  winH: number;
  sill: number;
  /** Floors start at groundH above the building's base; windows stop at top. */
  groundH: number;
  top: number;
  glass: number;
  /** Railing panel low in each floor with a dark recess above it (balconies, open corridors). */
  balcony: boolean;
  /** Shop windows and a sign band on the ground floor. */
  shop: boolean;
}

export type Face = 'front' | 'back' | 'side';

/** Shader code of the flags (facade material, attribute aFacade2.w). */
export function styleCode(f: Facade): number {
  return (f.glass & 7) + (f.balcony ? 8 : 0) + (f.shop ? 16 : 0);
}

const FACE_SEED = { front: 1, back: 2, side: 3 };

/**
 * The facade of one face of a building, or undefined for a blank wall.
 * `onBox`: on the balcony or corridor box in front of the wall.
 */
export function facadeOf(b: BuildingSpec, face: Face, onBox = false): Facade | undefined {
  const r = mulberry32(b.seed + FACE_SEED[face] * 7919);
  const base = { floorH: b.floorH, groundH: b.groundH, top: b.windowTop, glass: b.glass, balcony: false, shop: false };
  const win = (bay: number, winW: number, winH: number, sill: number): Facade => ({ ...base, bay, winW, winH, sill });
  // Balconies and open corridors: sliding doors or flat doors behind a railing.
  if (onBox) {
    const bay = between(r, 3.2, 4.2);
    return face === 'back' ? { ...win(bay, 0.9, 2.0, 0.1), balcony: true } : { ...win(bay, bay - 0.35, 2.05, 0.12), balcony: true };
  }
  switch (b.kind) {
    case 'house':
      if (face === 'front') return win(between(r, 2.4, 3), between(r, 1.2, 1.7), 1.15, 0.85);
      if (face === 'back') return win(between(r, 2.2, 2.8), between(r, 0.7, 1.1), 1.0, 1.0);
      return r() < 0.3 ? undefined : win(between(r, 2.8, 3.8), 0.6, 0.9, 1.1);
    case 'apartment':
    case 'mansion': {
      const bay = between(r, 3.2, 4.2);
      if (face === 'front') return { ...win(bay, bay - 0.5, 2.0, 0.15), balcony: b.balcony && b.detail === 0 };
      if (face === 'back') return b.corridor ? { ...win(bay, 0.9, 2.0, 0.1), balcony: b.detail === 0 } : win(bay, 1.2, 1.2, 0.9);
      return r() < 0.55 ? undefined : win(between(r, 3.5, 5), 0.8, 1.1, 0.95);
    }
    case 'mixed':
      if (face === 'front') return { ...win(between(r, 2.8, 3.6), between(r, 1.6, 2.3), 1.6, 0.8), shop: b.shop };
      if (face === 'back') return win(between(r, 2.8, 3.6), 1.0, 1.2, 1.0);
      return r() < 0.7 ? undefined : win(3.2, 0.9, 1.2, 1.0);
    case 'office':
      if (face === 'side' && r() < 0.4) return undefined;
      if (b.curtain) return { ...win(1.5, 1.42, b.floorH - 0.45, 0.25), shop: face === 'front' && b.shop };
      return { ...win(1.8, 1.72, between(r, 1.3, 1.8), 0.85), shop: face === 'front' && b.shop };
    case 'store':
      if (face !== 'front') return undefined;
      return { ...win(between(r, 7, 10), between(r, 2, 4), 1.0, 2.2), shop: true };
    case 'tower':
      if (b.curtain) return { ...win(1.5, 1.44, b.floorH - 0.4, 0.2), groundH: b.groundH };
      return { ...win(between(r, 3.4, 4), 3.1, 2.1, 0.12), balcony: true };
  }
}
