/**
 * Model viewer (viewer.html): shows the generated train models with rails
 * and a platform for checking shape and proportions, on the phone or headless.
 *
 * URL: `?car=kuha|saha|moha|kuha234|set|cab` and `?view=front|side|quarter` set the first
 * subject and view; `?shot` sets `window.__yamanoteReady` once rendered
 * (tools/shot-model.ts).
 */
import '../ui/base.css';
import './viewer.css';
import { Box3, Group, PerspectiveCamera } from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createRenderer } from '../render/renderer.ts';
import { createScene } from '../render/scene.ts';
import { loadModel } from '../train/trainModel.ts';
import { startAutoUpdate } from '../ui/autoUpdate.ts';
import { SUBJECTS, parseSubject, subjectCaption, subjectCars, type SubjectName } from './subjects.ts';
import { createSurroundings } from './surroundings.ts';
import { VIEWS, frameView, parseCamera, parseView, viewDirection, type ViewName } from './views.ts';

declare global {
  interface Window {
    __yamanoteReady?: boolean;
  }
}

/** Viewer camera choice (not a real-world value). */
const FOV_DEG = 40;
/**
 * The scaffold lights of src/render/scene.ts leave vertical surfaces at about
 * a third of their colour (three.js divides by π since r155). The viewer
 * brightens the picture so the model shows its colours; the game's lighting
 * is redone in phase 6. Viewer choice, not a real-world value.
 */
const EXPOSURE = 2.4;
function toolbar(items: [string, string][], onClick: (key: string) => void): HTMLDivElement {
  const bar = document.createElement('div');
  bar.className = 'viewer-toolbar';
  for (const [key, label] of items) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.dataset.key = key;
    b.addEventListener('click', () => onClick(key));
    bar.append(b);
  }
  return bar;
}

async function main(): Promise<void> {
  const q = new URLSearchParams(window.location.search);
  startAutoUpdate(!q.has('shot'));
  const container = document.getElementById('app')!;
  const ui = document.getElementById('viewer-ui')!;
  const { renderer, resize } = createRenderer(container);
  renderer.toneMappingExposure = EXPOSURE;
  const scene = createScene();
  const camera = new PerspectiveCamera(FOV_DEG, 1, 0.1, 500);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  scene.add(createSurroundings());

  const cache = new Map<string, Group>();
  const load = async (name: string) => {
    let model = cache.get(name);
    if (!model) {
      model = await loadModel(name);
      cache.set(name, model);
    }
    return model.clone();
  };

  const info = document.createElement('p');
  info.className = 'viewer-info';
  let current = new Group();
  let view = parseView(q.get('view'));
  const bounds = new Box3();
  // The picture is shifted up so the subject is centred above the controls;
  // the framing uses the field of view of the part that stays visible.
  const visible = { fov: FOV_DEG, aspect: 1 };
  const layout = () => {
    resize(camera);
    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    const u = Math.min(ui.getBoundingClientRect().height, h / 2);
    camera.aspect = w / (h + u);
    camera.setViewOffset(w, h + u, 0, u, w, h);
    camera.updateProjectionMatrix();
    const half = (FOV_DEG * Math.PI) / 360;
    visible.fov = (360 / Math.PI) * Math.atan((Math.tan(half) * (h - u)) / (h + u));
    visible.aspect = w / (h - u);
  };

  // Free camera for comparisons with reference photos (?cam=…), until a view button is used.
  let free = parseCamera(q.get('cam'));
  const show = (v: ViewName) => {
    view = v;
    if (free) {
      if (free.fov) {
        camera.fov = (360 / Math.PI) * Math.atan((Math.tan((free.fov * Math.PI) / 360) * visible.aspect) / camera.aspect);
        camera.updateProjectionMatrix();
      }
      controls.target.set(...free.target);
      camera.position.set(...free.position);
      controls.update();
      return;
    }
    const { target, distance } = frameView(bounds.min.toArray(), bounds.max.toArray(), v, visible.fov, visible.aspect);
    const [dx, dy, dz] = viewDirection(v);
    controls.target.set(...target);
    camera.position.set(dx, dy, dz).multiplyScalar(distance).add(controls.target);
    controls.update();
  };

  const setSubject = async (subject: SubjectName) => {
    const group = new Group();
    for (const [name, z] of subjectCars(subject)) {
      const car = await load(name);
      car.position.z = z;
      group.add(car);
    }
    scene.remove(current);
    current = group;
    scene.add(group);
    group.updateMatrixWorld(true);
    bounds.setFromObject(group);
    info.textContent = subjectCaption(subject);
    show(view);
  };

  const back = document.createElement('a');
  back.href = import.meta.env.BASE_URL;
  back.textContent = '← Zum Spiel';
  back.className = 'viewer-back';
  ui.append(
    back,
    info,
    toolbar(SUBJECTS, (key) => void setSubject(key as SubjectName)),
    toolbar(VIEWS, (key) => {
      free = null;
      show(key as ViewName);
    }),
  );

  layout();
  await setSubject(parseSubject(q.get('car')));
  window.addEventListener('resize', () => {
    layout();
    show(view);
  });

  renderer.setAnimationLoop(() => {
    controls.update();
    renderer.render(scene, camera);
  });
  if (q.has('shot')) {
    requestAnimationFrame(() => requestAnimationFrame(() => (window.__yamanoteReady = true)));
  }
}

void main();
