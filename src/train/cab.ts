/** The driver's cab model, carried along with the lead car body. */
import { Matrix4, Mesh, MeshStandardMaterial, type Object3D, Vector3 } from 'three';
import { masterHandleAngle } from '../sim/e235MasterController.ts';
import { createWiper, stepWiper, wiperAngle } from '../sim/wiper.ts';
import type { DriveSession } from '../sim/drive.ts';
import type { StationData } from '../world/routeData.ts';
import type { CarFrame } from '../world/carBody.ts';
import { type CabScreens, createCabScreens } from './cabScreens.ts';
import { E235_CAB_MODEL, loadModel } from './trainModel.ts';

export interface Cab {
  /** Resolves once the model is in the scene (or failed to load). */
  ready: Promise<void>;
  /**
   * Puts the cab into the pose of the lead car, moves the master controller
   * handle towards the lever and redraws the screens. `s`: interpolated
   * position of the train front; `dt`: seconds since the last frame.
   */
  update(frame: CarFrame, d: DriveSession, s: number, dt: number): void;
  /** Switches the driver's windscreen wiper on or off (it parks after its stroke). */
  setWiper(on: boolean): void;
}

/**
 * Cab lighting stand-in until phase 6: the scaffold daylight leaves a closed
 * room nearly black, so the cab surfaces glow with this share of their own
 * colour. Rendering choice, not a real-world value.
 */
const CAB_FILL = 0.35;

/** Name of the handle node in e235-cab.glb (tools/model/cabController.ts). */
const MASTER_HANDLE_NODE = 'masterHandle';
/** Name of the moving wiper node (tools/model/wiper.ts), origin at its pivot. */
const WIPER_NODE = 'wiperDriver';
/**
 * Time constant of the handle following the lever: a hand moves it notch by
 * notch quickly but not instantly. Animation choice, not a measured value.
 */
const HANDLE_LAG_S = 0.06;

function addFill(root: Object3D): void {
  root.traverse((o) => {
    if (!(o instanceof Mesh) || !(o.material instanceof MeshStandardMaterial)) return;
    // Lit parts (scale lamps) keep their own glow.
    if (o.material.emissive.getHex() !== 0) return;
    o.material.emissive.copy(o.material.color).multiplyScalar(CAB_FILL);
  });
}

export function createCab(parent: Object3D, stations: readonly Pick<StationData, 'id' | 'nameJa' | 'nameEn'>[]): Cab {
  let model: Object3D | null = null;
  let handle: Object3D | null = null;
  let screens: CabScreens | null = null;
  let wiperNode: Object3D | null = null;
  const wiper = createWiper();
  let angle = 0;
  const m = new Matrix4();
  const l = new Vector3();
  const u = new Vector3();
  const f = new Vector3();
  const ready = loadModel(E235_CAB_MODEL)
    .then((group) => {
      group.matrixAutoUpdate = false;
      addFill(group);
      handle = group.getObjectByName(MASTER_HANDLE_NODE) ?? null;
      if (!handle) console.error('cab model: no master controller handle');
      screens = createCabScreens(group, stations);
      wiperNode = group.getObjectByName(WIPER_NODE) ?? null;
      if (!wiperNode) console.error('cab model: no wiper');
      model = group;
      parent.add(group);
    })
    .catch((e: unknown) => console.error('cab model:', e));
  return {
    ready,
    update(frame, d, s, dt) {
      if (!model) return;
      if (handle) {
        const target = masterHandleAngle(d.lever);
        angle = target + (angle - target) * Math.exp(-Math.max(0, dt) / HANDLE_LAG_S);
        handle.rotation.x = angle;
      }
      screens?.update(d, s, dt);
      stepWiper(wiper, dt);
      // Up from its parked position lying towards −x: clockwise seen from the front.
      if (wiperNode) wiperNode.rotation.z = -wiperAngle(wiper);
      m.makeBasis(l.fromArray(frame.left), u.fromArray(frame.up), f.fromArray(frame.forward));
      m.setPosition(...frame.origin);
      model.matrix.copy(m);
      model.matrixWorldNeedsUpdate = true;
    },
    setWiper(on) {
      wiper.on = on;
    },
  };
}
