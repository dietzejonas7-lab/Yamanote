/**
 * Model viewer (viewer.html): shows a generated train model with rails and
 * a platform for checking shape and proportions, on the phone or headless.
 *
 * URL: `?view=front|side|quarter` sets the first view; `?shot` sets
 * `window.__yamanoteReady` once rendered (tools/shot-model.ts).
 */
import '../ui/base.css';
import './viewer.css';
import { Box3, PerspectiveCamera, Sphere, Vector3 } from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createRenderer } from '../render/renderer.ts';
import { createScene } from '../render/scene.ts';
import { E235_PROXY_MODEL, loadModel } from '../train/trainModel.ts';
import { createSurroundings } from './surroundings.ts';
import { VIEWS, fitDistance, parseView, viewDirection, type ViewName } from './views.ts';

declare global {
  interface Window {
    __yamanoteReady?: boolean;
  }
}

/** Viewer camera choice (not a real-world value). */
const FOV_DEG = 40;

function formatM(n: number): string {
  return n.toFixed(2).replace('.', ',');
}

async function main(): Promise<void> {
  const q = new URLSearchParams(window.location.search);
  const container = document.getElementById('app')!;
  const ui = document.getElementById('viewer-ui')!;
  const { renderer, resize } = createRenderer(container);
  const scene = createScene();
  const camera = new PerspectiveCamera(FOV_DEG, 1, 0.1, 500);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;

  const model = await loadModel(E235_PROXY_MODEL);
  scene.add(model, createSurroundings());
  const sphere = new Box3().setFromObject(model).getBoundingSphere(new Sphere());
  const body = new Box3().setFromObject(model.getObjectByName('body') ?? model);
  const size = body.getSize(new Vector3());

  const show = (view: ViewName) => {
    const [dx, dy, dz] = viewDirection(view);
    const distance = fitDistance(sphere.radius, FOV_DEG, camera.aspect);
    controls.target.copy(sphere.center);
    camera.position.set(dx, dy, dz).multiplyScalar(distance).add(sphere.center);
    controls.update();
  };

  const toolbar = document.createElement('div');
  toolbar.className = 'viewer-toolbar';
  for (const [view, label] of VIEWS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.addEventListener('click', () => show(view));
    toolbar.append(b);
  }
  const info = document.createElement('p');
  info.className = 'viewer-info';
  info.textContent =
    `E235 Mittelwagen – Platzhalter (Phase 2, Schritt 2) · ` +
    `Kasten ${formatM(size.z)} × ${formatM(size.x)} m, Dach ${formatM(body.max.y)} m über SO`;
  const back = document.createElement('a');
  back.href = import.meta.env.BASE_URL;
  back.textContent = '← Zum Spiel';
  back.className = 'viewer-back';
  ui.append(back, info, toolbar);

  resize(camera);
  show(parseView(q.get('view')));
  window.addEventListener('resize', () => resize(camera));

  renderer.setAnimationLoop(() => {
    controls.update();
    renderer.render(scene, camera);
  });
  if (q.has('shot')) {
    requestAnimationFrame(() => requestAnimationFrame(() => (window.__yamanoteReady = true)));
  }
}

void main();
