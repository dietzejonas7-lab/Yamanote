import { readFileSync } from 'node:fs';
import { Box3, Mesh, MeshStandardMaterial, type Group } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { CAR_LENGTH_M } from '../../src/sim/e235.ts';
import {
  BODY_END_GAP_M,
  BODY_LENGTH_CAB_CAR_M,
  BODY_LENGTH_M,
  BODY_WIDTH_M,
  LINE_GREEN,
  ROOF_TOP_M,
} from '../../src/sim/e235Body.ts';
import { AC_TOP_M, PANTOGRAPH_LOWERED_M, WHEEL_DIAMETER_M } from '../../src/sim/e235Equipment.ts';
import { RAIL_CENTRE_OFFSET_M } from '../../src/world/trackConstants.ts';
import { exportGlb } from '../lib/glb.ts';
import { MODELS } from './models.ts';

function parseGlb(file: string): Promise<Group> {
  const glb = readFileSync(file);
  const buffer = glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength) as ArrayBuffer;
  return new Promise((resolve, reject) => {
    new GLTFLoader().parse(buffer, '', (gltf) => resolve(gltf.scene), reject);
  });
}

function boxOf(scene: Group, ...names: string[]): Box3 {
  const box = new Box3();
  for (const name of names) {
    const mesh = scene.getObjectByName(name);
    expect(mesh, name).toBeInstanceOf(Mesh);
    box.expandByObject(mesh!);
  }
  return box;
}

const REAR_END_Z = -CAR_LENGTH_M / 2 + BODY_END_GAP_M;

describe('generated models', () => {
  it.each(MODELS)('$file is up to date (run npm run model)', async ({ file, build }) => {
    const glb = await exportGlb(build());
    expect(Buffer.compare(readFileSync(file), Buffer.from(glb))).toBe(0);
  });

  it('round-trips the motor car with its real outer dimensions', async () => {
    const scene = await parseGlb('public/models/e235-moha.glb');
    const body = boxOf(scene, 'body', 'roof');
    expect(body.max.x - body.min.x).toBeCloseTo(BODY_WIDTH_M, 4);
    expect(body.max.z - body.min.z).toBeCloseTo(BODY_LENGTH_M, 4);
    expect(body.max.y).toBeCloseTo(ROOF_TOP_M, 4);
    expect(boxOf(scene, 'pantograph', 'pantograph-strips').max.y).toBeCloseTo(PANTOGRAPH_LOWERED_M, 4);
    // Wheels stand on the rails, flanges inside the gauge reach below the rail top.
    const wheels = boxOf(scene, 'wheel');
    const flange = -wheels.min.y;
    expect(flange).toBeGreaterThan(0.01);
    expect(flange).toBeLessThan(0.04);
    expect(wheels.max.y).toBeCloseTo(WHEEL_DIAMETER_M + flange, 3);
    expect(wheels.max.x).toBeLessThan(RAIL_CENTRE_OFFSET_M + 0.1);
    expect(boxOf(scene, 'equipment').max.y).toBeCloseTo(AC_TOP_M, 2);
    const green = (scene.getObjectByName('green') as Mesh).material as MeshStandardMaterial;
    expect(green.color.getHex()).toBe(LINE_GREEN);
  });

  it('round-trips the trailer: full body length, no pantograph', async () => {
    const scene = await parseGlb('public/models/e235-saha.glb');
    const body = boxOf(scene, 'body', 'roof');
    expect(body.max.z - body.min.z).toBeCloseTo(BODY_LENGTH_M, 4);
    expect(body.max.y).toBeCloseTo(ROOF_TOP_M, 4);
    expect(boxOf(scene, 'equipment').max.y).toBeCloseTo(AC_TOP_M, 2);
    expect(scene.getObjectByName('pantograph')).toBeUndefined();
  });

  it.each(['e235-kuha.glb', 'e235-kuha234.glb'])('round-trips the cab car %s: rear end, front face, no pantograph', async (file) => {
    const scene = await parseGlb(`public/models/${file}`);
    const body = boxOf(scene, 'body', 'roof');
    expect(body.max.x - body.min.x).toBeCloseTo(BODY_WIDTH_M, 4);
    expect(body.min.z).toBeCloseTo(REAR_END_Z, 4);
    expect(body.max.y).toBeCloseTo(ROOF_TOP_M, 4);
    // The lamps sit on the front face, a few millimetres proud of it.
    expect(boxOf(scene, 'lamp').max.z).toBeCloseTo(REAR_END_Z + BODY_LENGTH_CAB_CAR_M, 1);
    expect(scene.getObjectByName('pantograph')).toBeUndefined();
  });
});
