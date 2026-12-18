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
  FLOOR_HEIGHT_M,
  LINE_GREEN,
  ROOF_TOP_M,
} from '../../src/sim/e235Body.ts';
import { AC_TOP_M, END_COVER_M, PANTOGRAPH_LOWERED_M, WHEEL_DIAMETER_M } from '../../src/sim/e235Equipment.ts';
import { CAB_FLOOR_M, DESK_SURFACE_M, HOUSING_TOP_M, SEAT_HEIGHT_M } from '../../src/sim/e235Cab.ts';
import { FRONT_LED_WIDTH_M, LED_DISPLAY_NODE, LED_DISPLAY_WIDTH_M, WIPERS, wiperNodeName } from '../../src/sim/e235Front.ts';
import { SIDE_DISPLAY_M, SIDE_DISPLAY_NODES, sideDisplayFromFront } from '../../src/sim/e235Side.ts';
import { MC_PIVOT_Y_M, MC_SLOT_X_M } from '../../src/sim/e235MasterController.ts';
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
    // The cab shows through the clear windscreen: room and handle inside the body.
    expect(boxOf(scene, 'window').max.z).toBeCloseTo(REAR_END_Z + BODY_LENGTH_CAB_CAR_M, 1);
    expect(boxOf(scene, 'cabFloor').min.y).toBeCloseTo(CAB_FLOOR_M, 4);
    expect(boxOf(scene, 'cabFloor').max.z).toBeLessThan(REAR_END_Z + BODY_LENGTH_CAB_CAR_M);
    expect(scene.getObjectByName('masterHandle')).toBeDefined();
  });

  it.each(['e235-kuha.glb', 'e235-kuha234.glb', 'e235-saha.glb', 'e235-moha.glb'])('marks the rooms inside %s, and only them, as interior', async (file) => {
    const scene = await parseGlb(`public/models/${file}`);
    const inside = new Box3();
    const names: string[] = [];
    scene.traverse((o) => {
      if (o.userData.interior !== true) return;
      names.push(o.name);
      inside.expandByObject(o);
    });
    expect(names).toEqual(expect.arrayContaining(['saloonFloor', 'cushion', 'saloonGlass']));
    for (const outside of ['body', 'roof', 'window', 'glass', 'green', 'black']) expect(names).not.toContain(outside);
    expect(inside.max.x).toBeLessThan(BODY_WIDTH_M / 2);
    expect(inside.min.z).toBeGreaterThan(REAR_END_Z);
    if (file.startsWith('e235-kuha')) expect(names).toEqual(expect.arrayContaining(['cabFloor', 'cabDesk', 'masterHandle']));
  });

  it('round-trips the cab: inside the body of the cab car, floor at the car floor, screens on the desk', async () => {
    const scene = await parseGlb('public/models/e235-cab.glb');
    const zFace = REAR_END_Z + BODY_LENGTH_CAB_CAR_M;
    // The cab itself, without the wipers outside the windscreen.
    const all = new Box3();
    const wipers = WIPERS.map((_, i) => scene.getObjectByName(wiperNodeName(i)));
    scene.traverse((o) => {
      let inWiper = false;
      o.traverseAncestors((a) => (inWiper ||= wipers.includes(a)));
      if (o instanceof Mesh && !inWiper) all.expandByObject(o);
    });
    expect(all.max.x).toBeLessThanOrEqual(BODY_WIDTH_M / 2 + 1e-4);
    expect(all.min.x).toBeGreaterThanOrEqual(-BODY_WIDTH_M / 2 - 1e-4);
    expect(all.max.z).toBeLessThan(zFace);
    expect(all.max.y).toBeLessThan(ROOF_TOP_M);
    expect(boxOf(scene, 'cabFloor').min.y).toBeCloseTo(CAB_FLOOR_M, 4);
    const screens = boxOf(scene, 'cabScreens');
    // On the driver's (left, +x) half, below the housing top and above the work surface.
    expect(screens.max.x).toBeGreaterThan(0.5);
    expect(screens.max.y).toBeLessThan(HOUSING_TOP_M);
    expect(screens.min.y).toBeGreaterThan(DESK_SURFACE_M);
    expect(boxOf(scene, 'cabSeat').max.y).toBeGreaterThan(SEAT_HEIGHT_M);
  });

  it('keeps the master controller handle as its own node at the pivot, grip above the desk', async () => {
    const scene = await parseGlb('public/models/e235-cab.glb');
    const handle = scene.getObjectByName('masterHandle');
    expect(handle).toBeDefined();
    expect(handle!.position.x).toBeCloseTo(MC_SLOT_X_M, 4);
    expect(handle!.position.y).toBeCloseTo(MC_PIVOT_Y_M, 4);
    const grip = boxOf(scene, 'mcStem', 'mcGrip');
    expect(grip.max.y).toBeGreaterThan(DESK_SURFACE_M + 0.08);
  });

  it('carries every wiper as its own node outside the windscreen, pivot as its origin', async () => {
    const zFace = REAR_END_Z + BODY_LENGTH_CAB_CAR_M;
    for (const file of ['public/models/e235-cab.glb', 'public/models/e235-kuha.glb']) {
      const scene = await parseGlb(file);
      WIPERS.forEach((w, i) => {
        const node = scene.getObjectByName(wiperNodeName(i));
        expect(node, `${file} wiper ${i}`).toBeDefined();
        expect(node!.position.x).toBeCloseTo(w.pivot[0], 4);
        expect(node!.position.y).toBeCloseTo(w.pivot[1], 4);
        const box = new Box3().setFromObject(node!);
        expect(box.min.z).toBeGreaterThan(zFace);
      });
    }
  });

  it('has far-view versions with fewer triangles and the same outline', async () => {
    const tris = (g: Group) => {
      let n = 0;
      g.traverse((o) => {
        if (o instanceof Mesh) n += (o.geometry.index?.count ?? o.geometry.getAttribute('position').count) / 3;
      });
      return n;
    };
    for (const name of ['kuha', 'saha', 'moha', 'kuha234']) {
      const near = await parseGlb(`public/models/e235-${name}.glb`);
      const far = await parseGlb(`public/models/e235-${name}-far.glb`);
      expect(tris(far), name).toBeLessThan(0.8 * tris(near));
      const [a, b] = [new Box3().setFromObject(near), new Box3().setFromObject(far)];
      expect(b.max.y).toBeCloseTo(a.max.y, 3);
      expect(b.max.z).toBeCloseTo(a.max.z, 3);
      expect(b.min.z).toBeCloseTo(a.min.z, 3);
    }
  });

  it('carries anchors with the size of both desk screens', async () => {
    const scene = await parseGlb('public/models/e235-cab.glb');
    for (const id of ['speed', 'info']) {
      const node = scene.getObjectByName(`screen_${id}`);
      expect(node, id).toBeDefined();
      expect(node!.userData.width).toBeGreaterThan(0.2);
      expect(node!.userData.height).toBeGreaterThan(0.1);
      expect(node!.position.y).toBeGreaterThan(DESK_SURFACE_M);
      expect(node!.position.y).toBeLessThan(HOUSING_TOP_M);
    }
  });

  it('has the LED display anchor and both tail lamps at each cab end, near and far', async () => {
    const zFace = REAR_END_Z + BODY_LENGTH_CAB_CAR_M;
    for (const name of ['kuha', 'kuha234', 'kuha-far', 'kuha234-far']) {
      const scene = await parseGlb(`public/models/e235-${name}.glb`);
      const node = scene.getObjectByName(LED_DISPLAY_NODE);
      expect(node, name).toBeDefined();
      expect(node!.position.z).toBeGreaterThan(zFace);
      expect(node!.userData.width).toBeCloseTo(LED_DISPLAY_WIDTH_M, 6);
      const tails = boxOf(scene, 'tailLamps');
      expect(tails.max.x - tails.min.x).toBeCloseTo(FRONT_LED_WIDTH_M, 3);
      expect(tails.max.z).toBeCloseTo(node!.position.z, 4);
    }
  });

  it('has a side display on both sides of each cab car, above the window between doors 2 and 3', async () => {
    const zFace = REAR_END_Z + BODY_LENGTH_CAB_CAR_M;
    for (const name of ['kuha', 'kuha234', 'kuha-far', 'kuha234-far']) {
      const scene = await parseGlb(`public/models/e235-${name}.glb`);
      for (const [nodeName, sign] of [[SIDE_DISPLAY_NODES.left, 1], [SIDE_DISPLAY_NODES.right, -1]] as const) {
        const node = scene.getObjectByName(nodeName);
        expect(node, `${name} ${nodeName}`).toBeDefined();
        expect(Math.sign(node!.position.x)).toBe(sign);
        expect(Math.abs(node!.position.x)).toBeGreaterThan(1.45);
        expect(node!.position.z).toBeCloseTo(zFace - sideDisplayFromFront(), 4);
        expect(node!.position.y).toBeCloseTo(SIDE_DISPLAY_M.bottom + SIDE_DISPLAY_M.height / 2, 4);
        expect(node!.userData.width).toBeCloseTo(SIDE_DISPLAY_M.width, 6);
      }
    }
  });

  it('carries window and door frames, crew-door rails, end plates and (near only) jumper hoses', async () => {
    const near = await parseGlb('public/models/e235-kuha.glb');
    for (const mesh of ['frames', 'rails', 'endCovers', 'hoses']) expect(near.getObjectByName(mesh), mesh).toBeDefined();
    const saha = await parseGlb('public/models/e235-saha.glb');
    const covers = boxOf(saha, 'endCovers');
    expect(covers.max.z).toBeCloseTo(-REAR_END_Z + END_COVER_M.out, 4);
    expect(covers.min.z).toBeCloseTo(REAR_END_Z - END_COVER_M.out, 4);
    const hoses = boxOf(saha, 'hoses');
    expect(hoses.max.z).toBeLessThanOrEqual(CAR_LENGTH_M / 2 + 0.03);
    expect(hoses.min.y).toBeGreaterThan(0.25);
  });

  it('has a passenger room with see-through windows in the near cab cars only', async () => {
    for (const name of ['kuha', 'kuha234']) {
      const scene = await parseGlb(`public/models/e235-${name}.glb`);
      for (const mesh of ['saloonFloor', 'saloonWall', 'seatBack', 'partition', 'strap', 'window']) expect(scene.getObjectByName(mesh), `${name} ${mesh}`).toBeDefined();
      const window = scene.getObjectByName('window') as Mesh;
      expect((window.material as MeshStandardMaterial).transparent).toBe(true);
      const floor = boxOf(scene, 'saloonFloor');
      expect(floor.min.y).toBeCloseTo(FLOOR_HEIGHT_M, 4);
      expect(floor.max.z).toBeLessThan(REAR_END_Z + BODY_LENGTH_CAB_CAR_M - 2.5);
      expect(floor.max.x).toBeLessThan(1.39);
    }
    const far = await parseGlb('public/models/e235-kuha-far.glb');
    expect(far.getObjectByName('saloonFloor')).toBeUndefined();
  });
});
