/**
 * Roof fittings of the E259 cab cars: two black bullet antennas just behind
 * the canopy, grey mushroom antennas in pairs further back and a small box
 * on legs (positions after the mod screenshots, moved with the real canopy
 * length). PLACEHOLDER(e259-roof): sizes and places estimated.
 */
import { BoxGeometry, LatheGeometry, Vector2 } from 'three';
import type { MaterialName } from '../materials.ts';
import type { Parts } from '../parts.ts';
import type { BodySection } from '../profile.ts';

/** Distances from the nose tip (m) and lateral offsets. */
const BULLETS = [
  { d: 4.1, x: 0.28 },
  { d: 4.5, x: -0.28 },
];
const MUSHROOM_PAIRS = [8.3, 11.2, 13.9];
const MUSHROOM_X = 0.35;
const BOX = { d: 17.9, x: 0.3, w: 0.42, h: 0.1, l: 0.3, legs: 0.06 };

const BULLET_PROFILE: [number, number][] = [
  [0, 0],
  [0.05, 0],
  [0.05, 0.08],
  [0.042, 0.13],
  [0.024, 0.16],
  [0, 0.17],
];
const MUSHROOM_PROFILE: [number, number][] = [
  [0, 0],
  [0.018, 0],
  [0.018, 0.07],
  [0.05, 0.075],
  [0.052, 0.088],
  [0.03, 0.105],
  [0, 0.11],
];

function lathe(parts: Parts, material: MaterialName, profile: [number, number][], x: number, y: number, z: number): void {
  const g = new LatheGeometry(profile.map(([r, h]) => new Vector2(r, h)), 12);
  g.translate(x, y - 0.01, z);
  parts.add(material, g);
}

/** Fittings on a cab car roof whose nose tip is at zTip (cab at +z). */
export function addCabRoof(parts: Parts, s: BodySection, zTip: number): void {
  for (const b of BULLETS) lathe(parts, 'black', BULLET_PROFILE, b.x, s.heightAt(b.x), zTip - b.d);
  for (const d of MUSHROOM_PAIRS) {
    for (const x of [MUSHROOM_X, -MUSHROOM_X]) lathe(parts, 'stainless', MUSHROOM_PROFILE, x, s.heightAt(x), zTip - d + (x > 0 ? 0 : 0.12));
  }
  const b = BOX;
  const y0 = s.heightAt(b.x + b.w / 2);
  const box = new BoxGeometry(b.w, b.h, b.l);
  box.translate(b.x, y0 + b.legs + b.h / 2, zTip - b.d);
  parts.add('black', box);
  for (const dx of [-1, 1]) {
    for (const dz of [-1, 1]) {
      const leg = new BoxGeometry(0.03, b.legs + 0.03, 0.03);
      const x = b.x + (dx * (b.w - 0.06)) / 2;
      leg.translate(x, s.heightAt(x) + (b.legs - 0.03) / 2 + 0.015, zTip - b.d + (dz * (b.l - 0.06)) / 2);
      parts.add('bogie', leg);
    }
  }
}
