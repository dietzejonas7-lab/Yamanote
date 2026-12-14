/** The driver's cab model, carried along with the lead car body. */
import { Matrix4, Mesh, MeshStandardMaterial, type Object3D, Vector3 } from 'three';
import type { CarFrame } from '../world/carBody.ts';
import { E235_CAB_MODEL, loadModel } from './trainModel.ts';

export interface Cab {
  /** Resolves once the model is in the scene (or failed to load). */
  ready: Promise<void>;
  /** Puts the cab into the pose of the lead car. */
  update(frame: CarFrame): void;
}

/**
 * Cab lighting stand-in until phase 6: the scaffold daylight leaves a closed
 * room nearly black, so the cab surfaces glow with this share of their own
 * colour. Rendering choice, not a real-world value.
 */
const CAB_FILL = 0.35;

function addFill(root: Object3D): void {
  root.traverse((o) => {
    if (!(o instanceof Mesh) || !(o.material instanceof MeshStandardMaterial)) return;
    o.material.emissive.copy(o.material.color).multiplyScalar(CAB_FILL);
  });
}

export function createCab(parent: Object3D): Cab {
  let model: Object3D | null = null;
  const m = new Matrix4();
  const l = new Vector3();
  const u = new Vector3();
  const f = new Vector3();
  const ready = loadModel(E235_CAB_MODEL)
    .then((group) => {
      group.matrixAutoUpdate = false;
      addFill(group);
      model = group;
      parent.add(group);
    })
    .catch((e: unknown) => console.error('cab model:', e));
  return {
    ready,
    update(frame) {
      if (!model) return;
      m.makeBasis(l.fromArray(frame.left), u.fromArray(frame.up), f.fromArray(frame.forward));
      m.setPosition(...frame.origin);
      model.matrix.copy(m);
      model.matrixWorldNeedsUpdate = true;
    },
  };
}
