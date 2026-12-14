/**
 * Air-conditioning unit on the roof (AU737), after the TF3 mod (≈) with the
 * length of photo C2: ribbed sloping ends at both ends; towards +z (the cab
 * on the cab car) a smooth cover with rounded top edges; towards −z a part
 * with a flat top carrying a round fan grille and grille panels on its
 * sloping sides; slots and vents along the low side wall. Housing shapes in
 * acHousing.ts, sizes in src/sim/e235Equipment.ts.
 */
import { BufferGeometry, CylinderGeometry, Float32BufferAttribute, TorusGeometry } from 'three';
import * as E from '../../src/sim/e235Equipment.ts';
import { FAN_TOP_M, coverSection, endRibs, fanSection, housingEnd, housingShell, type HousingPart } from './acHousing.ts';
import { cap } from './loft.ts';
import type { Parts } from './parts.ts';
import type { BodySection } from './profile.ts';
import { boxFromTo } from './shapes.ts';

type Cell = [number, number, number, number];
const LAYER_M = 0.004;
const GRILLE_GAP_M = 0.018;
const FAN_BAR_PITCH_M = 0.05;
const FAN_BAR_M = 0.012;
const SLOT_COUNT = 12;
const SLOT_GAP_M = 0.04;

/**
 * Flat quads (tiles) in a plane: `at(u, v)` maps plane coordinates to model
 * space; they face along ∂at/∂u × ∂at/∂v, or the other way with `flip`.
 */
function tiles(cells: Cell[], at: (u: number, v: number) => [number, number, number], flip = false): BufferGeometry {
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
function vents(u0: number, u1: number, v0: number, groups: number): Cell[] {
  const s = E.AC_VENT_SIZE_M;
  const cols = 6;
  const block = cols * s * 2;
  const gap = groups > 1 ? (u1 - u0 - groups * block) / (groups - 1) : 0;
  const cells: Cell[] = [];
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

/** Grille panel cells on a slope: rows up the slope (v 0…1), columns back from z1, behind the sloping end. */
function grilleCells(z1: number, zStart: (v: number) => number): Cell[] {
  const cells: Cell[] = [];
  const dv = 1 / E.AC_GRILLE_ROWS;
  const gapV = GRILLE_GAP_M / 0.6;
  for (let r = 0; r < E.AC_GRILLE_ROWS; r++) {
    const v0 = r * dv + gapV / 2;
    const v1 = (r + 1) * dv - gapV / 2;
    const from = zStart(v1) + GRILLE_GAP_M;
    for (let u1 = z1 - GRILLE_GAP_M; u1 - E.AC_GRILLE_PITCH_M + GRILLE_GAP_M >= from; u1 -= E.AC_GRILLE_PITCH_M) {
      cells.push([u1 - E.AC_GRILLE_PITCH_M + GRILLE_GAP_M, v0, u1, v1]);
    }
  }
  return cells;
}

/** Round fan grille on the flat top: black opening, rim and bars along the car. */
function fan(parts: Parts, zc: number): void {
  const r = E.AC_FAN_RADIUS_M;
  const opening = new CylinderGeometry(r, r, LAYER_M, 32);
  opening.translate(0, FAN_TOP_M + LAYER_M / 2, zc);
  parts.add('black', opening, 'black');
  const rim = new TorusGeometry(r, FAN_BAR_M / 2, 4, 32);
  rim.rotateX(Math.PI / 2);
  rim.translate(0, FAN_TOP_M + FAN_BAR_M / 2, zc);
  const bars: BufferGeometry[] = [rim];
  const n = Math.floor(r / FAN_BAR_PITCH_M);
  const y0 = FAN_TOP_M + LAYER_M / 2;
  const y1 = FAN_TOP_M + FAN_BAR_M;
  for (let k = -n; k <= n; k++) {
    const x = k * FAN_BAR_PITCH_M;
    const half = Math.sqrt(r * r - x * x);
    bars.push(boxFromTo(x - FAN_BAR_M / 2, y0, zc - half, x + FAN_BAR_M / 2, y1, zc + half));
  }
  for (const dz of [-r / 3, r / 3]) {
    const half = Math.sqrt(r * r - dz * dz);
    bars.push(boxFromTo(-half, y0, zc + dz - FAN_BAR_M / 2, half, y1 - 0.002, zc + dz + FAN_BAR_M / 2));
  }
  parts.add('equipment', bars, 'equipment');
}

/** Grille panels on both slopes of the fan part. */
function slopeGrilles(parts: Parts, p: HousingPart): void {
  const w = E.AC_WIDTH_M / 2 - E.AC_LEDGE_M;
  const [px, py, qx, qy] = [w, E.AC_SIDE_TOP_M, E.AC_TOP_HALF_WIDTH_M, FAN_TOP_M];
  const len = Math.hypot(px - qx, qy - py);
  const [nx, ny] = [(qy - py) / len, (px - qx) / len];
  const cells = grilleCells(p.z1, (v) => p.z0 + E.AC_END_SLOPE_M * v);
  for (const sx of [-1, 1]) {
    const at = (u: number, v: number): [number, number, number] => [
      sx * (px + v * (qx - px) + nx * LAYER_M),
      py + v * (qy - py) + ny * LAYER_M,
      u,
    ];
    parts.add('black', tiles(cells, at, sx > 0), 'black');
  }
}

/** Slots and checkered vents on both side walls. */
function wallOpenings(parts: Parts, s: BodySection, fanPart: HousingPart, cover: HousingPart): void {
  const w = E.AC_WIDTH_M / 2;
  const v0 = s.heightAt(w) + 0.02;
  const slotLen = (fanPart.z1 - fanPart.z0 - 0.2 - (SLOT_COUNT - 1) * SLOT_GAP_M) / SLOT_COUNT;
  const slots: Cell[] = [];
  for (let i = 0; i < SLOT_COUNT; i++) {
    const u = fanPart.z0 + 0.1 + i * (slotLen + SLOT_GAP_M);
    slots.push([u, E.AC_SIDE_TOP_M - 0.05, u + slotLen, E.AC_SIDE_TOP_M - 0.015]);
  }
  const fanVents = [...slots, ...vents(fanPart.z0 + 0.12, fanPart.z1 - 0.12, v0, 3)];
  const block = 12 * E.AC_VENT_SIZE_M;
  const coverVents = vents(cover.z1 - 0.15 - block, cover.z1 - 0.15, v0, 1);
  for (const sx of [-1, 1]) {
    const onWall = (x: number) => (u: number, v: number): [number, number, number] => [sx * (x + LAYER_M), v, u];
    parts.add('black', tiles(fanVents, onWall(w), sx > 0), 'black');
    parts.add('black', tiles(coverVents, onWall(w + E.AC_COVER_PROUD_M), sx > 0), 'black');
  }
}

/** Air-conditioning unit centred at zc on the roof, cover towards +z. */
export function addAirConditioner(parts: Parts, s: BodySection, zc: number): void {
  const foot = s.heightAt(E.AC_WIDTH_M / 2) - 0.03;
  const z0 = zc - E.AC_LENGTH_M / 2;
  const z1 = zc + E.AC_LENGTH_M / 2;
  const middle = E.AC_LENGTH_M - 2 * E.AC_END_SLOPE_M;
  const zSeam = z0 + E.AC_END_SLOPE_M + middle * (1 - E.AC_COVER_SHARE);
  const fanPart: HousingPart = { sec: fanSection(foot), z0, z1: zSeam, dir: 1 };
  const cover: HousingPart = { sec: coverSection(foot), z0: zSeam, z1, dir: -1 };
  parts.add('equipment', [housingShell(fanPart), housingShell(cover), cap(cover.sec, zSeam, -1)], 'equipment');
  for (const p of [fanPart, cover]) {
    parts.add('wheel', housingEnd(p), 'underGear');
    parts.add('black', endRibs(p), 'black');
  }
  slopeGrilles(parts, fanPart);
  fan(parts, (z0 + E.AC_END_SLOPE_M + zSeam) / 2);
  wallOpenings(parts, s, fanPart, cover);
}
