/**
 * Station kit, station name sign (駅名標): a backlit board hanging from the
 * canopy on the column line, printed on both sides. Own layout in the style
 * of JR East signs: station number, name in kanji with kana and romaji, and
 * a band in the line colour with the neighbour stations.
 */
import { BoxGeometry, CanvasTexture, Group, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, type Material } from 'three';
import type { StationName } from './routeData.ts';
import type { SignFace } from './stationLayout.ts';
import { ROOF_RIDGE_HEIGHT_M } from './stationLayout.ts';
import { PLATFORM_HEIGHT_M } from './trackConstants.ts';
import type { TrackPath } from './trackPath.ts';

// PLACEHOLDER(station-sign): board size and height, colours.
const SIGN_WIDTH_M = 2.4;
const SIGN_HEIGHT_M = 0.8;
const SIGN_DEPTH_M = 0.12;
const SIGN_BOTTOM_M = 2.35;
/** Yamanote line colour (ウグイス). */
export const LINE_GREEN = '#80c241';
const PX = 500;

function drawNeighbour(ctx: CanvasRenderingContext2D, st: StationName | undefined, x: number, y: number, align: 'left' | 'right') {
  if (!st) return;
  ctx.textAlign = align;
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 ${PX * 0.11}px sans-serif`;
  const arrow = align === 'left' ? '◀ ' : ' ▶';
  const text = align === 'left' ? `${arrow}${st.nameJa}` : `${st.nameJa}${arrow}`;
  ctx.fillText(text, x, y);
  ctx.font = `500 ${PX * 0.06}px sans-serif`;
  ctx.fillText(st.nameEn, x + (align === 'left' ? PX * 0.12 : -PX * 0.12), y + PX * 0.075);
}

/** Canvas of one sign face, 3 : 1. */
export function drawSignFace(face: SignFace): HTMLCanvasElement {
  const w = PX * 3;
  const h = PX;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f6f6f3';
  ctx.fillRect(0, 0, w, h);
  ctx.textBaseline = 'alphabetic';

  // Name: kana above, kanji large, romaji below.
  const cx = w * 0.5;
  ctx.fillStyle = '#1a1a1a';
  ctx.textAlign = 'center';
  ctx.font = `500 ${h * 0.09}px sans-serif`;
  ctx.fillText(face.station.nameKana, cx, h * 0.15);
  ctx.font = `700 ${h * 0.3}px sans-serif`;
  const nameWidth = ctx.measureText(face.station.nameJa).width;
  ctx.fillText(face.station.nameJa, cx, h * 0.47);
  ctx.font = `600 ${h * 0.1}px sans-serif`;
  ctx.fillText(face.station.nameEn, cx, h * 0.62);

  // Station number left of the name: square in the line colour, "JY" over the number.
  const box = h * 0.34;
  const bx = cx - nameWidth / 2 - box - h * 0.12;
  const by = h * 0.16;
  ctx.fillStyle = LINE_GREEN;
  ctx.fillRect(bx, by, box, box);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(bx + box * 0.09, by + box * 0.09, box * 0.82, box * 0.82);
  ctx.fillStyle = '#1a1a1a';
  ctx.font = `700 ${box * 0.3}px sans-serif`;
  ctx.fillText(face.station.id.slice(0, 2), bx + box / 2, by + box * 0.42);
  ctx.font = `700 ${box * 0.42}px sans-serif`;
  ctx.fillText(face.station.id.slice(2), bx + box / 2, by + box * 0.82);

  // Band in the line colour with the neighbours.
  const band = h * 0.3;
  ctx.fillStyle = LINE_GREEN;
  ctx.fillRect(0, h - band, w, band);
  drawNeighbour(ctx, face.left, w * 0.03, h - band * 0.5, 'left');
  drawNeighbour(ctx, face.right, w * 0.97, h - band * 0.5, 'right');
  return canvas;
}

function faceMaterial(face: SignFace): Material {
  const tex = new CanvasTexture(drawSignFace(face));
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  // Backlit board: the print glows a little.
  return new MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.4 });
}

/** One sign per s, all with the same two faces. */
export function createStationSigns(path: TrackPath, faces: readonly [SignFace, SignFace], centre: number, at: readonly number[]): Group {
  const group = new Group();
  const mats = faces.map(faceMaterial);
  const frameMat = new MeshStandardMaterial({ color: 0x3c3f42, roughness: 0.6, metalness: 0.3 });
  const frame = new BoxGeometry(SIGN_DEPTH_M, SIGN_HEIGHT_M + 0.06, SIGN_WIDTH_M + 0.06);
  const plane = new PlaneGeometry(SIGN_WIDTH_M, SIGN_HEIGHT_M);
  const rodLength = ROOF_RIDGE_HEIGHT_M - SIGN_BOTTOM_M - SIGN_HEIGHT_M;
  const rod = new BoxGeometry(0.04, rodLength, 0.04);
  const yMid = PLATFORM_HEIGHT_M + SIGN_BOTTOM_M + SIGN_HEIGHT_M / 2;
  for (const s of at) {
    const q = path.sample(s);
    const sign = new Group();
    sign.position.set(q.x + q.dz * centre, yMid, q.z - q.dx * centre);
    // Local +z along the track, local +x to the left of our direction.
    sign.rotation.y = Math.atan2(q.dx, q.dz);
    sign.add(new Mesh(frame, frameMat));
    faces.forEach((f, i) => {
      const m = new Mesh(plane, mats[i]);
      m.rotation.y = (f.facing * Math.PI) / 2;
      m.position.x = f.facing * (SIGN_DEPTH_M / 2 + 0.002);
      sign.add(m);
    });
    for (const z of [-SIGN_WIDTH_M * 0.4, SIGN_WIDTH_M * 0.4]) {
      const r = new Mesh(rod, frameMat);
      r.position.set(0, SIGN_HEIGHT_M / 2 + rodLength / 2, z);
      sign.add(r);
    }
    group.add(sign);
  }
  return group;
}
