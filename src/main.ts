import './ui/base.css';
import { parseParams } from './params.ts';
import { createRenderer } from './render/renderer.ts';
import { createCabCamera, createScene, updateCabFov } from './render/scene.ts';
import { createDemoRun, stepDemoRun } from './sim/demoRun.ts';
import { createFixedStepper } from './sim/fixedStep.ts';
import { notchLabel } from './sim/train.ts';
import { createDebugHud, createFpsMeter } from './ui/hud.ts';
import { waitForStart } from './ui/screenMode.ts';
import { loadSettings } from './ui/settings.ts';
import { createSettingsPanel } from './ui/settingsPanel.ts';
import { cabView, type CabView } from './world/carBody.ts';
import { createChunkManager } from './world/chunkManager.ts';
import { createGround } from './world/ground.ts';
import { loadRoute } from './world/route.ts';
import { createTrackPath } from './world/trackPath.ts';

declare global {
  interface Window {
    /** Set in screenshot mode once the scene has been rendered. */
    __yamanoteReady?: boolean;
  }
}

/** A jump larger than this rebuilds all chunks at once (no pop-in). */
const TELEPORT_M = 100;
/** Camera choice (not a real-world value): look 1 m down over 100 m ahead. */
const VIEW_DROP_PER_100_M = 1;

function byId(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} missing in index.html`);
  return el;
}

async function main(): Promise<void> {
  const params = parseParams(window.location.search);
  const settings = loadSettings();
  const route = loadRoute();
  const path = createTrackPath(route);
  // PLACEHOLDER(stop-marker-11): the train front stops at the OSM stop position
  // until step 7 sets the real stop positions.
  const stops = route.stations.map((st) => st.stopS);

  const container = byId('app');
  const { renderer, resize } = createRenderer(container);
  const scene = createScene();
  const camera = createCabCamera();
  const mid = path.sample(route.length / 2);
  scene.add(createGround(mid.x, mid.z));
  const chunks = createChunkManager(scene, path);

  const onResize = () => {
    resize(camera);
    updateCabFov(camera);
  };
  onResize();
  window.addEventListener('resize', onResize);

  // DEMO: the autopilot drives Tokyo → Kanda → Akihabara and starts over.
  // s is the position of the front end of the train.
  const run = createDemoRun(stops, params.startS ?? stops[0]);
  let sPrev = run.train.s;
  let sCurr = sPrev;
  let running = false;
  const stepper = createFixedStepper((dt) => {
    if (!running) return;
    sPrev = sCurr;
    stepDemoRun(run, dt);
    sCurr = run.train.s;
    // Starting over is a jump: do not interpolate across it.
    if (Math.abs(sCurr - sPrev) > TELEPORT_M) sPrev = sCurr;
  });
  chunks.update(sCurr, Infinity);

  const hud = byId('hud');
  const showDebug = createDebugHud(hud);
  createSettingsPanel(hud, settings);
  const fpsMeter = createFpsMeter();
  const started = waitForStart(byId('start'), params.shot, () => settings.orientation);

  const eye: CabView = { x: 0, y: 0, z: 0, dx: 0, dz: -1 };
  let lastS = sCurr;
  let last = performance.now();
  let framesRendered = 0;
  renderer.setAnimationLoop((now) => {
    const frameSeconds = (now - last) / 1000;
    last = now;
    const alpha = stepper.advance(frameSeconds);
    const s = sPrev + (sCurr - sPrev) * alpha;
    chunks.update(s, Math.abs(s - lastS) > TELEPORT_M ? Infinity : 1);
    lastS = s;

    cabView(path, s, eye);
    camera.position.set(eye.x, eye.y, eye.z);
    camera.lookAt(eye.x + eye.dx * 100, eye.y - VIEW_DROP_PER_100_M, eye.z + eye.dz * 100);
    renderer.render(scene, camera);

    if (fpsMeter.tick(frameSeconds)) {
      const station = route.stations[run.stopIndex]!;
      const where = `${station.nameEn} (${station.id})`;
      showDebug({
        fps: fpsMeter.fps,
        pixelRatio: renderer.getPixelRatio(),
        bufferWidth: renderer.domElement.width,
        bufferHeight: renderer.domElement.height,
        s,
        speedKmh: run.train.v * 3.6,
        accelKmhS: run.train.a * 3.6,
        notch: notchLabel(run.notch),
        stop: run.driver
          ? `nächster Halt: ${where} in ${(station.stopS - s).toFixed(1)} m`
          : `Halt: ${where}, Abfahrt in ${Math.max(0, run.dwell).toFixed(0)} s`,
      });
    }
    if (params.shot && ++framesRendered === 10) window.__yamanoteReady = true;
  });

  await started;
  // The train waits for the start tap and stays put in screenshot mode.
  running = !params.shot;
}

void main();
