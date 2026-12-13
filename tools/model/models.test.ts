import { readFileSync } from 'node:fs';
import { Box3, Mesh, MeshStandardMaterial, type Group } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { describe, expect, it } from 'vitest';
import { BODY_LENGTH_M, BODY_WIDTH_M, LINE_GREEN, ROOF_TOP_M } from '../../src/sim/e235Body.ts';
import { exportGlb } from '../lib/glb.ts';
import { MODELS } from './models.ts';

function parseGlb(glb: Uint8Array): Promise<Group> {
  const buffer = glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength) as ArrayBuffer;
  return new Promise((resolve, reject) => {
    new GLTFLoader().parse(buffer, '', (gltf) => resolve(gltf.scene), reject);
  });
}

describe('generated models', () => {
  it.each(MODELS)('$file is up to date (run npm run model)', async ({ file, build }) => {
    const glb = await exportGlb(build());
    expect(Buffer.compare(readFileSync(file), Buffer.from(glb))).toBe(0);
  });

  it('round-trips the E235 proxy with its real outer dimensions', async () => {
    const scene = await parseGlb(readFileSync('public/models/e235-proxy.glb'));
    const body = scene.getObjectByName('body');
    const doors = scene.getObjectByName('doors');
    expect(body).toBeInstanceOf(Mesh);
    expect(doors).toBeInstanceOf(Mesh);

    const box = new Box3().setFromObject(body!);
    expect(box.max.x - box.min.x).toBeCloseTo(BODY_WIDTH_M, 5);
    expect(box.max.z - box.min.z).toBeCloseTo(BODY_LENGTH_M, 5);
    expect(box.max.y).toBeCloseTo(ROOF_TOP_M, 5);

    const green = (doors as Mesh).material as MeshStandardMaterial;
    expect(green.color.getHex()).toBe(LINE_GREEN);
  });
});
