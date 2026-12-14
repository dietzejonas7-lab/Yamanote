/**
 * Air-conditioning unit on the roof (AU737): a low dome-shaped housing
 * with a long rounded, ribbed hood at the end towards +z and a lower,
 * sloping condenser end with grille panels towards −z; vent openings
 * along the lower sides and in the end face. Layout after photos C4 and U2
 * (hood forward, vents at the rear ends) and the TF3 mod (≈); sizes in
 * src/sim/e235Equipment.ts.
 */
import { BufferGeometry, CylinderGeometry, Float32BufferAttribute } from 'three';
import * as E from '../../src/sim/e235Equipment.ts';
import { cap, loft, type Ring } from './loft.ts';
import type { Parts } from './parts.ts';
import type { BodySection, Pt } from './profile.ts';

const CORNER_STEPS = 4;
const HOOD_STEPS = 10;
const RIB_EVERY = 2;
const LAYER_M = 0.004;

/** Cross-section at height factor f (1 = full height), counter-clockwise. */
function section(foot: number, f: number): Pt[] {
  const w = E.AC_WIDTH_M / 2;
  const e = E.AC_TOP_CORNER_M;
  const y = (h: number) => foot + (h - foot) * f;
  const right: Pt[] = [];
  for (let i = 0; i <= CORNER_STEPS; i++) {
    const a = (i / CORNER_STEPS) * (Math.PI / 2);
    right.push([w - e + e * Math.cos(a), y(E.AC_SIDE_TOP_M + (E.AC_TOP_M - E.AC_SIDE_TOP_M) * Math.sin(a))]);
  }
  const left = right.map(([x, h]): Pt => [-x, h]).reverse();
  return [[-w, foot], [w, foot], ...right, ...left];
}

/**
 * Flat quads (tiles) in a plane: `at(u, v)` maps plane coordinates to model
 * space; they face along ∂at/∂u × ∂at/∂v, or the other way with `flip`.
 */
function tiles(cells: [number, number, number, number][], at: (u: number, v: number) => [number, number, number], flip = false): BufferGeometry {
  const pos: number[] = [];
  const index: number[] = [];
  for (const [u0, v0, u1, v1] of cells) {
    const i = pos.length / 3;
    pos.push(...at(u0, v0), ...at(u1, v0), ...at(u1, v1), ...at(u0, v1));
    index.push(...(flip ? [i, i + 2, i + 1, i, i + 3, i + 2] : [i, i + 1, i + 2, i, i + 2, i + 3]));
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Checkered vent openings: `groups` blocks of 2 rows from u0 to u1, starting at height v0. */
function vents(u0: number, u1: number, v0: number, groups: number): [number, number, number, number][] {
  const s = E.AC_VENT_SIZE_M;
  const cols = 6;
  const block = cols * s * 2;
  const gap = groups > 1 ? (u1 - u0 - groups * block) / (groups - 1) : 0;
  const cells: [number, number, number, number][] = [];
  for (let g = 0; g < groups; g++) {
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < 2; r++) {
        const u = u0 + g * (block + gap) + (2 * c + ((r + c) % 2 === 0 ? 0 : 1)) * s;
        cells.push([u, v0 + r * s * 1.5, u + s, v0 + r * s * 1.5 + s]);
      }
    }
  }
  return cells;
}

/** Air-conditioning unit centred at zc on the roof, hood towards +z. */
export function addAirConditioner(parts: Parts, s: BodySection, zc: number): void {
  const w = E.AC_WIDTH_M / 2;
  const foot = s.heightAt(w) - 0.03;
  const z0 = zc - E.AC_LENGTH_M / 2;
  const zBody = z0 + E.AC_REAR_SLOPE_M;
  const zHood = zc + E.AC_LENGTH_M / 2 - E.AC_HOOD_M;
  const ring = (z: number, f: number): Ring => ({ pts: section(foot, f), z });
  const add = (g: BufferGeometry) => parts.add('equipment', g, 'equipment');
  // Sloping condenser end and the body.
  add(loft([ring(z0, E.AC_REAR_HEIGHT_FACTOR), ring(zBody, 1), ring(zHood, 1)], true, 20));
  add(cap(section(foot, E.AC_REAR_HEIGHT_FACTOR), z0, -1));
  // Hood: a quarter ellipse in side view, stepping down at each rib.
  const fEnd = E.AC_HOOD_END_FACTOR;
  const tMax = Math.acos(fEnd);
  const rise = E.AC_RIB_HEIGHT_M / (E.AC_TOP_M - foot);
  let band: Ring[] = [ring(zHood, 1)];
  for (let i = 1; i <= HOOD_STEPS; i++) {
    const t = (i / HOOD_STEPS) * tMax;
    const z = zHood + E.AC_HOOD_M * Math.sin(t);
    const f = Math.cos(t);
    const rib = i % RIB_EVERY === 0 && i < HOOD_STEPS;
    band.push(ring(z, rib ? f + rise : f));
    if (rib) {
      add(loft(band, true, 20));
      add(loft([ring(z, f + rise), ring(z + 0.001, f)], true, 20));
      band = [ring(z + 0.001, f)];
    }
  }
  add(loft(band, true, 20));
  add(cap(section(foot, fEnd), zHood + E.AC_HOOD_M * Math.sin(tMax), 1));

  // Grille panels on the sloping condenser end, across the flat top.
  const topAt = (z: number) => {
    const f = E.AC_REAR_HEIGHT_FACTOR + ((1 - E.AC_REAR_HEIGHT_FACTOR) * (z - z0)) / E.AC_REAR_SLOPE_M;
    return foot + (E.AC_TOP_M - foot) * f + LAYER_M;
  };
  const panels: [number, number, number, number][] = [];
  const pw = (2 * (w - E.AC_TOP_CORNER_M)) / E.AC_GRILLE_PANELS;
  for (let i = 0; i < E.AC_GRILLE_PANELS; i++) {
    const x = -(w - E.AC_TOP_CORNER_M) + i * pw;
    panels.push([x + 0.02, z0 + 0.12, x + pw - 0.02, zBody - 0.05]);
  }
  parts.add('black', tiles(panels, (u, v) => [u, topAt(v), v], true), 'black');

  // Round fan grille on top (TF3 mod, ≈).
  const fan = new CylinderGeometry(E.AC_FAN_RADIUS_M, E.AC_FAN_RADIUS_M, 0.012, 20);
  fan.translate(0, E.AC_TOP_M + 0.004, zHood - E.AC_FAN_RADIUS_M - 0.15);
  parts.add('black', fan, 'black');

  // Vents along the lower sides and in the rear end face.
  const v0 = foot + 0.07;
  for (const sx of [-1, 1]) {
    const cells = vents(z0 + 0.15, zc + 0.6, v0, 4);
    const g = tiles(cells, (u, v) => [sx * (w + LAYER_M), v, u], sx > 0);
    parts.add('black', g, 'black');
  }
  const rear = vents(-w + 0.15, w - 0.15, foot + 0.05, 3);
  parts.add('black', tiles(rear, (u, v) => [-u, v, z0 - LAYER_M]), 'black');
}
