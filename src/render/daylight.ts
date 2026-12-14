/**
 * Daylight for the game scene: the real sun position over Tokyo, a sun with
 * shadows round the point the camera looks at, sky and ground light, the sky
 * dome and distance haze.
 *
 * PLACEHOLDER(time-of-day): the device's date at a fixed 11:00 JST until the
 * times of day come (phase 6). Colours and light levels are a look chosen
 * after the screenshots, not measured.
 */
import { Color, DirectionalLight, FogExp2, HemisphereLight, type Scene, Vector3 } from 'three';
import { ORIGIN } from '../geo/origin.ts';
import { sunDirection, sunPosition } from '../geo/sun.ts';
import { createSky } from './sky.ts';

const ZENITH = 0x4f86c6;
const HORIZON = 0xc9d5de;
const SUN_COLOUR = 0xfff0dc;
const SUN_INTENSITY = 3.0;
const SKY_LIGHT = 0xc4d6ea;
const GROUND_LIGHT = 0x7a776e;
const HEMI_INTENSITY = 1.3;
/**
 * Distance haze, exponential: ≈ 15 % at 300 m, ≈ 95 % at 1.25 km, where the
 * streamed world ends.
 */
const FOG_DENSITY = 0.0014;
/** Half size of the area round the focus point that gets shadows. */
const SHADOW_HALF_M = 70;
const SHADOW_MAP_PX = 2048;
const LIGHT_DISTANCE_M = 400;
/** Lowest sun used for lighting, so a winter dawn never leaves the scene black. */
const MIN_ELEVATION_DEG = 12;

/** Fixed time of day: 11:00 Japan time on the given day. */
export function daylightTime(day: Date): Date {
  const jst = new Date(day.getTime() + 9 * 3_600_000);
  return new Date(Date.UTC(jst.getUTCFullYear(), jst.getUTCMonth(), jst.getUTCDate(), 2, 0));
}

export interface Daylight {
  /** Moves the shadowed area and the sky dome with the camera. */
  update(cameraPosition: Vector3, focus: Vector3): void;
}

export function addDaylight(scene: Scene, day = new Date()): Daylight {
  const pos = sunPosition(daylightTime(day), ORIGIN);
  const dir = new Vector3(...sunDirection({ ...pos, elevation: Math.max(pos.elevation, MIN_ELEVATION_DEG) }));

  scene.background = new Color(HORIZON);
  scene.fog = new FogExp2(HORIZON, FOG_DENSITY);
  scene.add(new HemisphereLight(SKY_LIGHT, GROUND_LIGHT, HEMI_INTENSITY));

  const sun = new DirectionalLight(SUN_COLOUR, SUN_INTENSITY);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_MAP_PX, SHADOW_MAP_PX);
  const cam = sun.shadow.camera;
  cam.left = cam.bottom = -SHADOW_HALF_M;
  cam.right = cam.top = SHADOW_HALF_M;
  cam.near = 10;
  cam.far = 2 * LIGHT_DISTANCE_M;
  cam.updateProjectionMatrix();
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);

  const sky = createSky(ZENITH, HORIZON, SUN_COLOUR, dir);
  scene.add(sky.mesh);

  // Snap the shadow area to whole shadow-map texels, so its edges do not shimmer as the train moves.
  const texel = (2 * SHADOW_HALF_M) / SHADOW_MAP_PX;
  const f = new Vector3();
  return {
    update(cameraPosition, focus) {
      sky.follow(cameraPosition);
      f.set(Math.round(focus.x / texel) * texel, Math.round(focus.y / texel) * texel, Math.round(focus.z / texel) * texel);
      sun.target.position.copy(f);
      sun.position.copy(f).addScaledVector(dir, LIGHT_DISTANCE_M);
    },
  };
}
