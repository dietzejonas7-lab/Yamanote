/** The driver's cab model, carried along with the lead car body. */
import { Matrix4, Mesh, MeshStandardMaterial, type Object3D, Vector3 } from 'three';
import { MOVING_WIPERS, wiperNodeName } from '../sim/e235Front.ts';
import { masterHandleAngle } from '../sim/e235MasterController.ts';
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
   * handle towards the lever, redraws the screens and turns the wiper.
   * `s`: interpolated position of the train front; `dt`: seconds since the
   * last frame; `wiperAngle` from src/sim/wiper.ts.
   */
  update(frame: CarFrame, d: DriveSession, s: number, dt: number, wiperAngle: number): void;
  setVisible(visible: boolean): void;
}

/**
 * Cab lighting stand-in until phase 6: the scaffold daylight leaves a closed
 * room nearly black, so the cab surfaces glow with this share of their own
 * colour. Rendering choice, not a real-world value.
 */
const CAB_FILL = 0.35;

/** Name of the handle node in e235-cab.glb (tools/model/cabController.ts). */
const MASTER_HANDLE_NODE = 'masterHandle';
/**
 * Time constant of the handle following the lever: a hand moves it notch by
 * notch quickly but not instantly. Animation choice, not a measured value.
 */
const HANDLE_LAG_S = 0.06;

/** Meshes of the cab inside the near model of a cab car (tools/model/cabInterior.ts). */
const CAB_MESH = /^(cab|mc)[A-Z]/;

/** Lets a mesh glow with CAB_FILL of its colour; `own`: on its own copy of the material. */
function fill(mesh: Mesh, own: boolean): void {
  if (!(mesh.material instanceof MeshStandardMaterial)) return;
  // Lit parts (scale lamps) keep their own glow.
  if (mesh.material.emissive.getHex() !== 0) return;
  const material = own ? mesh.material.clone() : mesh.material;
  material.emissive.copy(material.color).multiplyScalar(CAB_FILL);
  mesh.material = material;
}

function addFill(root: Object3D): void {
  root.traverse((o) => {
    if (o instanceof Mesh) fill(o, false);
  });
}

/**
 * The cab seen through the windows of a cab car (outside view) glows like
 * the cab model; its meshes share materials with the car body, so each one
 * gets its own copy.
 */
export function fillCabInCar(root: Object3D): void {
  root.traverse((o) => {
    if (o instanceof Mesh && CAB_MESH.test(o.name)) fill(o, true);
  });
}

/** The moving wiper nodes of a cab or cab-car model with their turning direction. */
export function findWipers(root: Object3D): { node: Object3D; turn: number }[] {
  return MOVING_WIPERS.flatMap(({ index, turn }) => {
    const node = root.getObjectByName(wiperNodeName(index));
    if (!node) console.error(`model ${root.name}: no wiper ${index}`);
    return node ? [{ node, turn }] : [];
  });
}

export function createCab(parent: Object3D, stations: readonly Pick<StationData, 'id' | 'nameJa' | 'nameEn'>[]): Cab {
  let model: Object3D | null = null;
  let shown = true;
  let handle: Object3D | null = null;
  let screens: CabScreens | null = null;
  let wipers: { node: Object3D; turn: number }[] = [];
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
      wipers = findWipers(group);
      group.visible = shown;
      model = group;
      parent.add(group);
    })
    .catch((e: unknown) => console.error('cab model:', e));
  return {
    ready,
    update(frame, d, s, dt, wiperAngle) {
      if (!model?.visible) return;
      if (handle) {
        const target = masterHandleAngle(d.lever);
        angle = target + (angle - target) * Math.exp(-Math.max(0, dt) / HANDLE_LAG_S);
        handle.rotation.x = angle;
      }
      screens?.update(d, s, dt);
      for (const w of wipers) w.node.rotation.z = w.turn * wiperAngle;
      m.makeBasis(l.fromArray(frame.left), u.fromArray(frame.up), f.fromArray(frame.forward));
      m.setPosition(...frame.origin);
      model.matrix.copy(m);
      model.matrixWorldNeedsUpdate = true;
    },
    setVisible(visible) {
      shown = visible;
      if (model) model.visible = visible;
    },
  };
}
