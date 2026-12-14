/**
 * The whole eleven-car train on the track, for the outside view: one model
 * clone per car (geometry and materials shared), each car body on the chord
 * through its own two bogie centres.
 */
import { Group, Matrix4, type Object3D, Vector3 } from 'three';
import { CAR_LENGTH_M } from '../sim/e235.ts';
import { type CarType, FORMATION } from '../sim/e235Formation.ts';
import { MOVING_WIPER_TURN } from '../sim/e235Front.ts';
import { type CarFrame, carFrame } from '../world/carBody.ts';
import type { TrackPath } from '../world/trackPath.ts';
import {
  E235_CAB_CAR_E234_MODEL,
  E235_CAB_CAR_MODEL,
  E235_MOTOR_CAR_MODEL,
  E235_TRAILER_MODEL,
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

/** Name of the moving wiper node in the cab-car model (tools/model/wiper.ts). */
const WIPER_NODE = 'wiperMoving';

export interface TrainSet {
  /** Resolves once all cars are in the scene (or loading failed). */
  ready: Promise<void>;
  setVisible(visible: boolean): void;
  /** Places the cars for the front end at `sFront`; turns the lead car's wiper. */
  update(path: TrackPath, sFront: number, wiperAngle: number): void;
}

export function createTrainSet(parent: Object3D): TrainSet {
  const root = new Group();
  root.name = 'train';
  root.visible = false;
  parent.add(root);
  const cars: { obj: Object3D; turned: boolean }[] = [];
  let wiper: Object3D | null = null;
  const frame: CarFrame = { origin: [0, 0, 0], left: [1, 0, 0], up: [0, 1, 0], forward: [0, 0, 1] };
  const m = new Matrix4();
  const l = new Vector3();
  const u = new Vector3();
  const f = new Vector3();

  const ready = (async () => {
    const files = [...new Set(Object.values(CAR_MODELS))];
    const loaded = new Map(await Promise.all(files.map(async (file) => [file, await loadModel(file)] as const)));
    for (const car of FORMATION) {
      const obj = loaded.get(CAR_MODELS[car.type])!.clone(true);
      obj.name = `car${car.number}`;
      obj.matrixAutoUpdate = false;
      cars.push({ obj, turned: TURNED_CARS.has(car.number) });
      root.add(obj);
    }
    wiper = cars[0]?.obj.getObjectByName(WIPER_NODE) ?? null;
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
      if (wiper) wiper.rotation.z = MOVING_WIPER_TURN * wiperAngle;
    },
  };
}
