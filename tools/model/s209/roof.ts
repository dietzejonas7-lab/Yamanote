/**
 * Small roof parts of the 209-500 after the mod: a box ventilator on short
 * legs near one end of the middle cars, two antennas behind the cab front.
 * PLACEHOLDER(s209-roof): sizes and places ≈ (mod views from above).
 */
import { BoxGeometry, CylinderGeometry } from 'three';
import { CAB_ANTENNAS } from '../../../src/sim/s209Front.ts';
import type { Parts } from '../parts.ts';
import type { BodySection } from '../profile.ts';
import { boxFromTo } from '../shapes.ts';

const VENT = { length: 0.62, width: 0.55, height: 0.14, legs: 0.08, lid: 0.025 };

/** Box ventilator centred at z on the roof centre line. */
export function addVentilator(parts: Parts, s: BodySection, z: number): void {
  const { length: l, width: w, height: h, legs, lid } = VENT;
  const roof = s.heightAt(w / 2);
  const y0 = s.heightAt(0) + legs;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const x = sx * (w / 2 - 0.06);
      const zl = z + sz * (l / 2 - 0.06);
      parts.add('wheel', boxFromTo(x - 0.02, roof - 0.01, zl - 0.02, x + 0.02, y0, zl + 0.02), 'underGear');
    }
  }
  parts.add('equipment', boxFromTo(-w / 2, y0, z - l / 2, w / 2, y0 + h, z + l / 2), 'equipment');
  parts.add('equipment', boxFromTo(-w / 2 - lid, y0 + h, z - l / 2 - lid, w / 2 + lid, y0 + h + 0.02, z + l / 2 + lid), 'equipment');
  // Louvres along both sides.
  for (const sx of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const y = y0 + 0.025 + k * 0.028;
      const x = sx * (w / 2 + 0.004);
      parts.add('black', boxFromTo(Math.min(x, sx * (w / 2 - 0.004)), y, z - l / 2 + 0.06, Math.max(x, sx * (w / 2 - 0.004)), y + 0.012, z + l / 2 - 0.06), 'black');
    }
  }
}

/** Post and blade antenna behind the cab front; zFront: top edge of the face. */
export function addCabAntennas(parts: Parts, s: BodySection, zFront: number): void {
  const { post, blade } = CAB_ANTENNAS;
  const p = new CylinderGeometry(post.radius * 0.8, post.radius, post.height, 12);
  p.translate(post.x, s.heightAt(post.x) + post.height / 2 - 0.005, zFront - post.fromFront);
  const b = new BoxGeometry(blade.width, blade.height, blade.length);
  // Leaning blade: narrower at the top.
  const pos = b.getAttribute('position');
  for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 0) pos.setZ(i, pos.getZ(i) * 0.5 - blade.length * 0.2);
  b.computeVertexNormals();
  b.translate(blade.x, s.heightAt(blade.x) + blade.height / 2 - 0.005, zFront - blade.fromFront);
  const base = boxFromTo(blade.x - 0.06, s.heightAt(blade.x) - 0.01, zFront - blade.fromFront - 0.12, blade.x + 0.06, s.heightAt(blade.x) + 0.012, zFront - blade.fromFront + 0.12);
  parts.add('rubber', [p, b, base], 'antennas');
}
