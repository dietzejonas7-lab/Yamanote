/**
 * The two desk screens of the cab as canvas textures: speed display (left)
 * and train information monitor (centre). Hung on the empty nodes
 * `screen_<id>` of e235-cab.glb (tools/model/cabScreenAnchors.ts).
 */
import { CanvasTexture, Mesh, MeshBasicMaterial, type Object3D, PlaneGeometry, SRGBColorSpace } from 'three';
import type { CabScreenId } from '../sim/e235Cab.ts';
import type { DriveSession } from '../sim/drive.ts';
import type { StationData } from '../world/routeData.ts';
import { drawInfoDisplay, infoDisplayState } from './infoDisplay.ts';
import { drawSpeedDisplay, speedDisplayState } from './speedDisplay.ts';

/** Canvas pixels per metre of screen: sharp enough at the driver's distance. */
const PX_PER_M = 1600;
/** At most this many redraws per second (only when the content changed). */
const MAX_REDRAW_HZ = 15;

type Station = Pick<StationData, 'id' | 'nameJa' | 'nameEn'>;

interface Screen {
  ctx: CanvasRenderingContext2D;
  texture: CanvasTexture;
  key: string;
}

export interface CabScreens {
  /** Redraws what changed; `s` is the interpolated position of the train front. */
  update(d: DriveSession, s: number, dt: number): void;
}

function attach(model: Object3D, id: CabScreenId): Screen | null {
  const node = model.getObjectByName(`screen_${id}`);
  const w = Number(node?.userData.width);
  const h = Number(node?.userData.height);
  if (!node || !(w > 0) || !(h > 0)) {
    console.error(`cab model: no anchor for screen ${id}`);
    return null;
  }
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * PX_PER_M);
  canvas.height = Math.round(h * PX_PER_M);
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  // Displays glow by themselves: unlit, not tone mapped.
  const material = new MeshBasicMaterial({ map: texture, toneMapped: false });
  const mesh = new Mesh(new PlaneGeometry(w, h), material);
  mesh.name = `display_${id}`;
  node.add(mesh);
  return { ctx, texture, key: '' };
}

export function createCabScreens(model: Object3D, stations: readonly Station[]): CabScreens {
  const speed = attach(model, 'speed');
  const info = attach(model, 'info');
  let sinceDraw = Infinity;
  const redraw = (sc: Screen | null, key: string, draw: (ctx: CanvasRenderingContext2D) => void) => {
    if (!sc || sc.key === key) return;
    sc.key = key;
    draw(sc.ctx);
    sc.texture.needsUpdate = true;
  };
  return {
    update(d, s, dt) {
      sinceDraw += dt;
      if (sinceDraw < 1 / MAX_REDRAW_HZ) return;
      sinceDraw = 0;
      const sp = speedDisplayState(d);
      redraw(speed, JSON.stringify(sp), (ctx) => drawSpeedDisplay(ctx, sp));
      const inf = infoDisplayState(d, s, stations, new Date());
      redraw(info, JSON.stringify(inf), (ctx) => drawInfoDisplay(ctx, inf));
    },
  };
}
