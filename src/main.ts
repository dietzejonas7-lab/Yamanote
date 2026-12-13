import './ui/base.css';
import { parseParams } from './params.ts';
import { createRenderer } from './render/renderer.ts';
import { createCabCamera, createScene } from './render/scene.ts';
import { createFixedStepper } from './sim/fixedStep.ts';
import { createDebugHud, createFpsMeter } from './ui/hud.ts';
import { waitForStart } from './ui/fullscreen.ts';
import { createPlaceholderTrack, PLACEHOLDER_TRACK_LENGTH_M } from './world/placeholderTrack.ts';

declare global {
  interface Window {
    /** Set in screenshot mode once the scene has been rendered. */
    __yamanoteReady?: boolean;
  }
}

// PLACEHOLDER(cab-eye-height): driver eye height above top of rail.
const CAB_EYE_HEIGHT_M = 2.4;
// SCAFFOLD ONLY: constant test speed until the driving physics exist.
const SCAFFOLD_SPEED_MS = 10;

function byId(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} missing in index.html`);
  return el;
}

async function main(): Promise<void> {
  const params = parseParams(window.location.search);
  const container = byId('app');
  const { renderer, resize } = createRenderer(container);
  const scene = createScene();
  const camera = createCabCamera();
  scene.add(createPlaceholderTrack());

  resize(camera);
  window.addEventListener('resize', () => resize(camera));

  // Simulation state: position along the (placeholder) track in metres.
  const wrapLength = PLACEHOLDER_TRACK_LENGTH_M - 200;
  const speed = params.shot ? 0 : SCAFFOLD_SPEED_MS;
  let sPrev = params.startS;
  let sCurr = params.startS;
  const stepper = createFixedStepper((dt) => {
    sPrev = sCurr;
    sCurr += speed * dt;
    if (sCurr > wrapLength) {
      sCurr -= wrapLength;
      sPrev = sCurr;
    }
  });

  const showDebug = createDebugHud(byId('hud'));
  const fpsMeter = createFpsMeter();

  const started = waitForStart(byId('start'), params.shot);

  let last = performance.now();
  let framesRendered = 0;
  renderer.setAnimationLoop((now) => {
    const frameSeconds = (now - last) / 1000;
    last = now;
    const alpha = stepper.advance(frameSeconds);
    const s = sPrev + (sCurr - sPrev) * alpha;

    // Track runs north (-z); camera on the track centre line, looking ahead.
    camera.position.set(0, CAB_EYE_HEIGHT_M, -s);
    camera.lookAt(0, CAB_EYE_HEIGHT_M - 1, -s - 100);
    renderer.render(scene, camera);

    if (fpsMeter.tick(frameSeconds)) {
      const size = renderer.domElement;
      showDebug({
        fps: fpsMeter.fps,
        pixelRatio: renderer.getPixelRatio(),
        bufferWidth: size.width,
        bufferHeight: size.height,
        s,
        speedKmh: speed * 3.6,
      });
    }
    if (params.shot && ++framesRendered === 10) window.__yamanoteReady = true;
  });

  await started;
}

void main();
