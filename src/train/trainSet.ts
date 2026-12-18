/**
 * The whole eleven-car train on the track, for the outside view: one model
 * clone per car (geometry and materials shared), each car body on the chord
 * through its own two bogie centres.
 */
import { Group, LOD, Matrix4, type Object3D, Vector3 } from 'three';
import { CAR_LENGTH_M } from '../sim/e235.ts';
import { type CarType, FORMATION } from '../sim/e235Formation.ts';
import { type CarFrame, carFrame } from '../world/carBody.ts';
import type { TrackPath } from '../world/trackPath.ts';
import { fillCabInCar, findWipers } from './cab.ts';
import { DOOR_LEAF_TRAVEL_M, parseDoorLeaf } from './doorNodes.ts';
import { enableShadows } from '../render/scene.ts';
import { type EndDisplay, createEndDisplay, lightEnd } from './ledDisplay.ts';
import { type SideDisplays, createSideDisplays } from './sideLed.ts';
import { setWindowLook } from './windowLook.ts';
import type { LedContent } from '../sim/e235Led.ts';
import {
  E235_CAB_CAR_E234_MODEL,
  E235_CAB_CAR_MODEL,
  E235_MOTOR_CAR_MODEL,
  E235_TRAILER_MODEL,
  farModel,
  loadModel,
} from './trainModel.ts';

/**
 * Model and direction per car. `turned`: the model's +z end points to the
 * rear of the train.
 *
 * PLACEHOLDER(e235-car-types): モハE234 and サハE234 have no models of their
 * own yet and show the サハE235 (no pantograph); car 6 shows one pantograph
 * instead of two. Pantograph end of cars 6 and 3 not checked (car 3 turned so
 * its pantograph is at the end towards car 1, as car 9's is towards car 11).
 */
const CAR_MODELS: Record<CarType, string> = {
  kuha235: E235_CAB_CAR_MODEL,
  saha235: E235_TRAILER_MODEL,
  moha235: E235_MOTOR_CAR_MODEL,
  moha234: E235_TRAILER_MODEL,
  saha234: E235_TRAILER_MODEL,
  kuha234: E235_CAB_CAR_E234_MODEL,
};
const TURNED_CARS = new Set([1, 3]);

/**
 * From this camera distance on a car shows its far-view model (simple
 * bogies); a little hysteresis keeps it from flickering at the boundary.
 * Rendering choice, not a real-world value.
 */
const LOD_FAR_M = 50;
const LOD_HYSTERESIS = 0.1;


export interface TrainSet {
  /** Resolves once all cars are in the scene (or loading failed). */
  ready: Promise<void>;
  setVisible(visible: boolean): void;
  /** Places the cars for the front end at `sFront`; turns the lead car's wipers. */
  update(path: TrackPath, sFront: number, wiperAngle: number): void;
  /** What the LED displays at the lead and the rear end show. */
  /** End displays, and the page of the side displays (sim/e235Led.ts sideLed). */
  showLed(front: LedContent, rear: LedContent, side: number): void;
  /** The canvases of both LED displays (for screenshot tools). */
  ledCanvases(): HTMLCanvasElement[];
  /** Opens the passenger doors on one side of the train (+1 left, −1 right in our direction) by `open` (0…1). */
  setDoors(side: 1 | -1, open: number): void;
  /** See-through windows with the rooms behind them, or closed dark glass (windowLook.ts). */
  setClearWindows(clear: boolean): void;
}

interface DoorLeaves {
  node: Object3D;
  side: 1 | -1;
  dir: 1 | -1;
}

export function createTrainSet(parent: Object3D): TrainSet {
  const root = new Group();
  root.name = 'train';
  root.visible = false;
  parent.add(root);
  const cars: { obj: Object3D; turned: boolean; leaves: DoorLeaves[] }[] = [];
  let wipers: { node: Object3D; turn: number }[] = [];
  let ends: [EndDisplay, EndDisplay] | null = null;
  let sides: SideDisplays | null = null;
  let clearWindows = true;
  const frame: CarFrame = { origin: [0, 0, 0], left: [1, 0, 0], up: [0, 1, 0], forward: [0, 0, 1] };
  const m = new Matrix4();
  const l = new Vector3();
  const u = new Vector3();
  const f = new Vector3();

  const ready = (async () => {
    const near = [...new Set(Object.values(CAR_MODELS))];
    const files = [...near, ...near.map(farModel)];
    const loaded = new Map(await Promise.all(files.map(async (file) => [file, await loadModel(file)] as const)));
    for (const file of near) fillCabInCar(loaded.get(file)!);
    for (const car of FORMATION) {
      const file = CAR_MODELS[car.type];
      const obj = new LOD();
      obj.addLevel(loaded.get(file)!.clone(true), 0);
      obj.addLevel(loaded.get(farModel(file))!.clone(true), LOD_FAR_M, LOD_HYSTERESIS);
      obj.name = `car${car.number}`;
      enableShadows(obj);
      obj.matrixAutoUpdate = false;
      const leaves: DoorLeaves[] = [];
      obj.traverse((node) => {
        const leaf = parseDoorLeaf(node.name);
        if (leaf) leaves.push({ node, ...leaf });
      });
      cars.push({ obj, turned: TURNED_CARS.has(car.number), leaves });
      root.add(obj);
    }
    // The lead car's near model; far away the wipers are too small to matter.
    const lead = cars[0]?.obj.children[0];
    if (lead) wipers = findWipers(lead);
    const [head, tail] = [cars[0]?.obj, cars.at(-1)?.obj];
    if (head && tail) {
      lightEnd(head.children, 'head');
      lightEnd(tail.children, 'tail');
      ends = [createEndDisplay(head.children), createEndDisplay(tail.children)];
      sides = createSideDisplays([...head.children, ...tail.children]);
    }
    setWindowLook(root, clearWindows);
  })().catch((e: unknown) => console.error('train models:', e));

  return {
    ready,
    setVisible(visible) {
      root.visible = visible;
    },
    update(path, sFront, wiperAngle) {
      if (!root.visible) return;
      cars.forEach(({ obj, turned }, i) => {
        carFrame(path, sFront - i * CAR_LENGTH_M, frame);
        l.fromArray(frame.left);
        u.fromArray(frame.up);
        f.fromArray(frame.forward);
        if (turned) {
          l.negate();
          f.negate();
        }
        m.makeBasis(l, u, f).setPosition(...frame.origin);
        obj.matrix.copy(m);
        obj.matrixWorldNeedsUpdate = true;
      });
      for (const w of wipers) w.node.rotation.z = w.turn * wiperAngle;
    },
    showLed(front, rear, side) {
      if (!root.visible || !ends) return;
      ends[0].show(front);
      ends[1].show(rear);
      sides?.show(side);
    },
    setDoors(side, open) {
      for (const car of cars) {
        // Model +x is the train's left unless the car is turned.
        const modelSide = car.turned ? -side : side;
        for (const l of car.leaves) l.node.position.z = l.side === modelSide ? l.dir * DOOR_LEAF_TRAVEL_M * open : 0;
      }
    },
    setClearWindows(clear) {
      clearWindows = clear;
      setWindowLook(root, clear);
    },
    ledCanvases: () => [...(ends?.map((e) => e.canvas) ?? []), ...(sides ? [sides.canvas] : [])],
  };
}
