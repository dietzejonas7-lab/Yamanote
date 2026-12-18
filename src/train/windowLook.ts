/**
 * See-through or closed train windows (setting "Zugfenster"). See-through:
 * the clear glass (material `window`) shows the rooms inside the near models
 * (meshes marked `userData.interior`, tools/model/parts.ts). Closed: the
 * glass looks like the dark glass of the far models and the rooms are
 * hidden, which also saves their draw calls.
 */
import { MeshStandardMaterial, type Object3D } from 'three';

/** Dark glass, as the material `glass` of the models (tools/model/materials.ts). */
const CLOSED = { color: 0x222c34, roughness: 0.1, opacity: 1 } as const;

interface Look {
  color: number;
  roughness: number;
  opacity: number;
  transparent: boolean;
  depthWrite: boolean;
}

const clearLooks = new WeakMap<MeshStandardMaterial, Look>();

function setGlass(m: MeshStandardMaterial, clear: boolean): void {
  let own = clearLooks.get(m);
  if (!own) {
    own = { color: m.color.getHex(), roughness: m.roughness, opacity: m.opacity, transparent: m.transparent, depthWrite: m.depthWrite };
    clearLooks.set(m, own);
  }
  const look: Look = clear ? own : { ...CLOSED, transparent: false, depthWrite: true };
  if (m.transparent !== look.transparent) m.needsUpdate = true;
  m.color.setHex(look.color);
  m.roughness = look.roughness;
  m.opacity = look.opacity;
  m.transparent = look.transparent;
  m.depthWrite = look.depthWrite;
}

/** Applies the setting to every car model below `root`. */
export function setWindowLook(root: Object3D, clear: boolean): void {
  root.traverse((o) => {
    if (o.userData.interior === true) o.visible = clear;
    const material = (o as { material?: unknown }).material;
    if (material instanceof MeshStandardMaterial && material.name === 'window') setGlass(material, clear);
  });
}
