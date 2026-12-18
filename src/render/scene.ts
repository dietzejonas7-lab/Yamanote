import { Color, DirectionalLight, Fog, HemisphereLight, type Mesh, type Object3D, PerspectiveCamera, Scene } from 'three';
import { cabVerticalFov } from './cameraFov.ts';

// Overcast-daylight look for the model viewer; the game uses src/render/daylight.ts.
const SKY_COLOR = 0xb9c4cc;
const GROUND_BOUNCE_COLOR = 0x5a5850;
const FOG_NEAR_M = 80;
const FOG_FAR_M = 1200;

export function createScene(): Scene {
  const scene = new Scene();
  scene.background = new Color(SKY_COLOR);
  scene.fog = new Fog(SKY_COLOR, FOG_NEAR_M, FOG_FAR_M);

  scene.add(new HemisphereLight(SKY_COLOR, GROUND_BOUNCE_COLOR, 1.6));
  const sun = new DirectionalLight(0xffffff, 1.2);
  // Three.js axes: x = east, y = up, z = south. Light from the south-west.
  sun.position.set(-300, 400, 200);
  scene.add(sun);
  return scene;
}

export function createCabCamera(): PerspectiveCamera {
  return new PerspectiveCamera(cabVerticalFov(1), 1, 0.1, 3000);
}

/** Call after the aspect changed (rotation, resize). */
export function updateCabFov(camera: PerspectiveCamera): void {
  camera.fov = cabVerticalFov(camera.aspect);
  camera.updateProjectionMatrix();
}

/** Lets every mesh below `root` cast and receive the sun's shadow. */
export function enableShadows(root: Object3D, cast = true): void {
  root.traverse((o) => {
    if (!(o as Mesh).isMesh) return;
    // See-through parts (windows, partitions) let the sun through.
    const material = (o as Mesh).material;
    const clear = !Array.isArray(material) && material.transparent;
    // Small parts marked userData.noShadow (signs, buttons) skip the shadow pass.
    o.castShadow = cast && !clear && !o.userData.noShadow;
    o.receiveShadow = true;
  });
}
