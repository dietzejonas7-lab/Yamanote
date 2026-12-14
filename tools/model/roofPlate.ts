/** Flat plates lying on the curved roof (edge strips, pantograph slabs, cable runs). */
import type { BufferGeometry } from 'three';
import { prism } from './loft.ts';
import type { BodySection, Pt } from './profile.ts';
import { beam } from './shapes.ts';

/** How far a plate's underside sinks into the roof, so no gap shows on the curve. */
const SINK_M = 0.003;

/** Plate of thickness t on the roof from x0 to x1 (x0 < x1) and z0 to z1, following its curve. */
export function roofPlate(s: BodySection, x0: number, x1: number, z0: number, z1: number, t: number, steps = 4): BufferGeometry[] {
  const pts: Pt[] = [[x1, s.heightAt(x1) - SINK_M]];
  for (let i = 0; i <= steps; i++) {
    const x = x1 - ((x1 - x0) * i) / steps;
    pts.push([x, s.heightAt(x) + t]);
  }
  pts.push([x0, s.heightAt(x0) - SINK_M]);
  return prism(pts, z0, z1);
}

/** Flat strip of width w and thickness t along a path [x, z] on the roof. */
export function roofStrip(s: BodySection, path: readonly [number, number][], w: number, t: number): BufferGeometry[] {
  const out: BufferGeometry[] = [];
  for (let i = 0; i + 1 < path.length; i++) {
    const [xa, za] = path[i]!;
    const [xb, zb] = path[i + 1]!;
    if (xa === xb) {
      out.push(...roofPlate(s, xa - w / 2, xa + w / 2, Math.min(za, zb) - w / 2, Math.max(za, zb) + w / 2, t, 2));
    } else {
      // Short pieces, so the strip follows the roof crown it crosses.
      const y = (x: number) => s.heightAt(x) + t / 2 - SINK_M / 2;
      const n = Math.max(1, Math.ceil(Math.hypot(xb - xa, zb - za) / 0.1));
      for (let k = 0; k < n; k++) {
        const [x0, z0] = [xa + ((xb - xa) * k) / n, za + ((zb - za) * k) / n];
        const [x1, z1] = [xa + ((xb - xa) * (k + 1)) / n, za + ((zb - za) * (k + 1)) / n];
        out.push(beam([x0, y(x0), z0], [x1, y(x1), z1], w, t + SINK_M));
      }
    }
  }
  return out;
}
