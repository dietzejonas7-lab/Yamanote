import './ui/base.css';
import { Scene, Vector3 } from 'three';
import { parseParams } from './params.ts';
import { createRenderer } from './render/renderer.ts';
import { createCabCamera, enableShadows, updateCabFov } from './render/scene.ts';
import { addDaylight } from './render/daylight.ts';
import { createDriveSession, restartDrive, setAutopilot, setLever, stepDrive } from './sim/drive.ts';
import { createFixedStepper } from './sim/fixedStep.ts';
import { startAutoUpdate } from './ui/autoUpdate.ts';
import { createCreditsPanel } from './ui/credits.ts';
import { createDriverHud, type ViewMode } from './ui/driverHud.ts';
import { createDebugHud, createFpsMeter } from './ui/hud.ts';
import { waitForStart } from './ui/screenMode.ts';
import { loadSettings } from './ui/settings.ts';
import { createSettingsPanel } from './ui/settingsPanel.ts';
import { createCab } from './train/cab.ts';
import { createTrainSet } from './train/trainSet.ts';
import { attachOrbitInput, defaultOrbit, orbitPose } from './render/outsideCamera.ts';
import { attachFreeKeys, attachFreeLook, emptyFreeMove, freeCamAt, freeLookDir, lookAlong, stepFreeCam } from './render/freeCamera.ts';
import { createFreeCamPad } from './ui/freeCamPad.ts';
import { nearestS } from './world/nearestS.ts';
import { createWiper, stepWiper, wiperAngle } from './sim/wiper.ts';
import { createRearLed, frontLed, rearLed, sideLed, stepRearLed } from './sim/e235Led.ts';
import { cabView, emptyCabView, emptyCarFrame, rearEnd } from './world/carBody.ts';
import { createChunkManager } from './world/chunkManager.ts';
import { createCity } from './world/city/index.ts';
import { createGround } from './world/ground.ts';
import { stairwellOpenings } from './world/platformStairs.ts';
import { createPlatforms } from './world/platforms.ts';
import { createSmallStations, smallStationOpenings } from './world/smallStation/index.ts';
import { isLeftOfUs } from './world/platformOutline.ts';
import { doorOpenness } from './sim/doorMotion.ts';
import { createDoorCueCursor, pollDoorCues } from './sim/doorCues.ts';
import { createAudioEngine } from './audio/audioEngine.ts';
import { playDoorCue } from './audio/doorSounds.ts';
import { atStop } from './sim/stopTracker.ts';
import { createTrackFurniture } from './world/trackFurniture.ts';
import { createParkedTrains } from './world/parkedTrains.ts';
import { loadRoute } from './world/route.ts';
import { stopPositionS } from './world/stopPositions.ts';
import { createTrackPath } from './world/trackPath.ts';

declare global {
  interface Window {
    /** Set in screenshot mode once the scene has been rendered. */
    __yamanoteReady?: boolean;
    /** Screenshot mode: the LED display canvases (lead end, rear end), for tools. */
    __yamanoteLed?: HTMLCanvasElement[];
    /** Screenshot mode: the outside camera's orbit (azimuth, pitch, distance), for tools. */
    __yamanoteOrbit?: { azimuth: number; pitch: number; distance: number };
    /** Screenshot mode: the free camera (x, y, z, yaw, pitch), for tools. */
    __yamanoteFree?: { x: number; y: number; z: number; yaw: number; pitch: number };
  }
}

/** A jump larger than this rebuilds all chunks at once (no pop-in). */
const TELEPORT_M = 100;
/**
 * Camera choice (not a real-world value): the view is tipped down from the
 * body axis so the horizon sits below the middle of the picture and the
 * console stays in view in landscape too.
 */
const VIEW_PITCH_DOWN = Math.tan((6 * Math.PI) / 180);
/** Free camera: the shadowed area is centred this far ahead of it (rendering choice). */
const FREE_SHADOW_AHEAD_M = 20;
/** Cab view: the shadowed area is centred this far ahead of the eye (rendering choice). */
const SHADOW_AHEAD_M = 45;
/** Mixing choice: how far door sounds lean to the platform side. */
const DOOR_PAN = 0.5;

function byId(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} missing in index.html`);
  return el;
}

async function main(): Promise<void> {
  const params = parseParams(window.location.search);
  startAutoUpdate(!params.shot);
  const settings = loadSettings();
  const route = loadRoute();
  const path = createTrackPath(route);
  const stops = route.stations.map((st) => stopPositionS(st, route.platforms));

  const container = byId('app');
  const { renderer, resize } = createRenderer(container);
  const scene = new Scene();
  const daylight = addDaylight(scene);
  const camera = createCabCamera();
  const mid = path.sample(route.length / 2);
  const ground = createGround(mid.x, mid.z, [...stairwellOpenings(route.platforms, path), ...smallStationOpenings(route, path)]);
  enableShadows(ground, false);
  scene.add(ground);
  const chunks = createChunkManager(scene, path, route.sideTracks);
  const city = createCity(route, path);
  scene.add(city.group);
  const platforms = createPlatforms(route, path, stops);
  enableShadows(platforms.group);
  scene.add(platforms.group);
  const smallStations = createSmallStations(route, path);
  enableShadows(smallStations);
  scene.add(smallStations);
  const furniture = createTrackFurniture(route, path);
  enableShadows(furniture);
  scene.add(furniture);
  const parked = createParkedTrains(route, path);
  scene.add(parked.group);
  const cab = createCab(scene, route.stations);
  const train = createTrainSet(scene);
  train.setClearWindows(settings.clearWindows);
  let view: ViewMode = params.free ? 'free' : params.outside ? 'outside' : 'cab';
  let rearView = params.rear;
  const rearFrame = emptyCarFrame();
  const freeCam = params.freePose ? freeCamAt(path, ...params.freePose) : freeCamAt(path, params.startS ?? stops[0] ?? 0, -6, 3, 150, -10);
  const freeMove = emptyFreeMove();
  const pad = createFreeCamPad(byId('hud'), freeMove);
  const setView = (mode: ViewMode) => {
    // The free camera starts where the camera is.
    if (mode === 'free' && view !== 'free') {
      Object.assign(freeCam, { x: camera.position.x, y: camera.position.y, z: camera.position.z });
      const d = camera.getWorldDirection(new Vector3());
      lookAlong(freeCam, d.x, d.y, d.z);
    }
    view = mode;
    cab.setVisible(mode === 'cab');
    train.setVisible(mode !== 'cab');
    pad.setVisible(mode === 'free');
  };
  setView(view);
  const orbit = defaultOrbit();
  attachOrbitInput(renderer.domElement, orbit, () => view === 'outside');
  attachFreeLook(renderer.domElement, freeCam, () => view === 'free');
  attachFreeKeys(window, freeMove, () => view === 'free');
  const wiper = createWiper();
  const rearLedState = createRearLed();
  rearLedState.flowers = params.flowers;
  let ledClock = 0;

  const onResize = () => {
    resize(camera);
    updateCabFov(camera);
  };
  onResize();
  window.addEventListener('resize', onResize);

  // s is the position of the front end of the train.
  const drive = createDriveSession(stops, params.startS ?? stops[0]);
  setAutopilot(drive, params.auto);
  let sPrev = drive.train.s;
  let sCurr = sPrev;
  let running = false;
  const stepper = createFixedStepper((dt) => {
    if (!running) return;
    sPrev = sCurr;
    stepDrive(drive, dt);
    sCurr = drive.train.s;
  });
  chunks.update(sCurr, Infinity);
  city.update(sCurr, Infinity);

  const audio = createAudioEngine(settings.sound && !params.shot);
  const doorCues = createDoorCueCursor(drive.tracker);
  const hud = byId('hud');
  const showDebug = createDebugHud(hud);
  const driverHud = createDriverHud(hud, route.stations, {
    lever: (n) => setLever(drive, n),
    autopilot: (on) => setAutopilot(drive, on),
    wiper: (on) => (wiper.on = on),
    view: setView,
    rear: (on) => (rearView = on),
  }, view, rearView);
  const credits = createCreditsPanel(hud, __BUILD_ID__);
  createSettingsPanel(hud, settings, {
    restart() {
      restartDrive(drive);
      Object.assign(doorCues, createDoorCueCursor(drive.tracker));
      sPrev = sCurr = drive.train.s; // a jump: no interpolation across it
    },
    credits: () => credits.open(),
    sound: (on) => audio.setEnabled(on),
    clearWindows: (clear) => train.setClearWindows(clear),
  });
  const fpsMeter = createFpsMeter();
  const started = waitForStart(byId('start'), params.shot, () => settings.orientation);

  const eye = emptyCabView();
  let modelsReady = false;
  void Promise.all([cab.ready, train.ready, parked.ready]).then(() => (modelsReady = true));
  const camPos: [number, number, number] = [0, 0, 0];
  const camTarget: [number, number, number] = [0, 0, 0];
  const focus = new Vector3();
  let lastS = sCurr;
  let last = performance.now();
  let framesRendered = 0;
  renderer.setAnimationLoop((now) => {
    const frameSeconds = (now - last) / 1000;
    last = now;
    const alpha = stepper.advance(frameSeconds);
    const s = sPrev + (sCurr - sPrev) * alpha;
    // Chunks stream round the train, or round the free camera.
    if (view === 'free') stepFreeCam(freeCam, freeMove, frameSeconds);
    const sView = view === 'free' ? nearestS(route, freeCam.x, freeCam.z) : s;
    const jumped = Math.abs(sView - lastS) > TELEPORT_M;
    chunks.update(sView, jumped ? Infinity : 1);
    city.update(sView, jumped ? Infinity : undefined);
    lastS = sView;

    cabView(path, s, eye);
    stepWiper(wiper, frameSeconds);
    const wa = wiperAngle(wiper);
    cab.update(eye.body, drive, s, frameSeconds, wa);
    train.update(path, s, wa);
    // Train and platform doors at the stop the train stands at (screenshot mode: ?doors opens them).
    const station = route.stations[drive.tracker.index];
    const cues = pollDoorCues(doorCues, drive.tracker);
    const doorsOpen = params.shot && params.doors ? 1 : atStop(drive.tracker) ? doorOpenness(drive.tracker) : 0;
    if (station) {
      const pl = route.platforms.find((p) => p.id === station.platform);
      platforms.doors.set(station.platform, doorsOpen);
      const side = pl && isLeftOfUs(pl) ? 1 : -1;
      if (pl) train.setDoors(side, doorsOpen);
      // Door sounds come from the platform side (pan −1 = left).
      const ctx = audio.context;
      if (ctx && audio.output) for (const cue of cues) playDoorCue(ctx, audio.output, cue, -side * DOOR_PAN);
    }
    ledClock += frameSeconds;
    if (!params.flowers) stepRearLed(rearLedState, drive.train.v);
    // PLACEHOLDER(flower-motifs): the month comes from the device date; only November is drawn.
    train.showLed(frontLed(ledClock), rearLed(rearLedState, ledClock, new Date().getMonth() + 1), sideLed(ledClock));
    if (view === 'free') {
      const [dx, dy, dz] = freeLookDir(freeCam);
      camera.position.set(freeCam.x, freeCam.y, freeCam.z);
      camera.lookAt(freeCam.x + dx, freeCam.y + dy, freeCam.z + dz);
      const h = Math.hypot(dx, dz) || 1;
      camTarget[0] = freeCam.x + (dx / h) * FREE_SHADOW_AHEAD_M;
      camTarget[1] = freeCam.y;
      camTarget[2] = freeCam.z + (dz / h) * FREE_SHADOW_AHEAD_M;
    } else if (view === 'outside') {
      orbitPose(orbit, rearView ? rearEnd(path, s, rearFrame) : eye.body, camPos, camTarget);
      camera.position.set(...camPos);
      camera.lookAt(...camTarget);
    } else {
      camera.position.set(eye.x, eye.y, eye.z);
      // Along the (pitched) body axis.
      const [fx, fy, fz] = eye.body.forward;
      camera.lookAt(eye.x + fx, eye.y + fy - VIEW_PITCH_DOWN, eye.z + fz);
    }
    if (view !== 'cab') focus.set(...camTarget);
    else focus.set(eye.x + eye.body.forward[0] * SHADOW_AHEAD_M, eye.y, eye.z + eye.body.forward[2] * SHADOW_AHEAD_M);
    daylight.update(camera.position, focus);
    renderer.render(scene, camera);

    driverHud.update(drive, s);
    if (fpsMeter.tick(frameSeconds)) {
      showDebug({
        fps: fpsMeter.fps,
        pixelRatio: renderer.getPixelRatio(),
        bufferWidth: renderer.domElement.width,
        bufferHeight: renderer.domElement.height,
        s,
        accelKmhS: drive.train.a * 3.6,
        drawCalls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
      });
    }
    if (params.shot && modelsReady && ++framesRendered === 10) {
      window.__yamanoteLed = train.ledCanvases();
      window.__yamanoteOrbit = orbit;
      window.__yamanoteFree = freeCam;
      window.__yamanoteReady = true;
    }
  });

  await started;
  // The train waits for the start tap and stays put in screenshot mode.
  running = !params.shot;
}

void main();
