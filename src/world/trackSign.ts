/**
 * Station kit, track sign (番線表示): a small dark board hanging over the
 * walkway, across the platform, printed on both sides: track number, line
 * name in its colour and the direction (「…方面」). Own layout in JR style.
 */
import { BoxGeometry, CanvasTexture, Group, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import type { LineName, StationName } from './routeData.ts';
import type { TrackPath } from './trackPath.ts';

// PLACEHOLDER(track-sign): board size and height.
export const TRACK_SIGN_WIDTH_M = 1.2;
const TRACK_SIGN_HEIGHT_M = 0.4;
export const TRACK_SIGN_BOTTOM_M = 2.4;
const PX = 120;

export interface TrackSignText {
  track: string;
  line: LineName;
  towards: StationName[];
}

function draw(t: TrackSignText): HTMLCanvasElement {
  const w = PX * 3;
  const h = PX;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#23272c';
  ctx.fillRect(0, 0, w, h);
  // Track number on white.
  const box = h * 0.76;
  const m = (h - box) / 2;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(m, m, box, box);
  ctx.fillStyle = '#111111';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${box * 0.8}px sans-serif`;
  ctx.fillText(t.track, m + box / 2, h / 2 + box * 0.04);
  // Line colour bar and name, direction below.
  const x = m * 2 + box;
  ctx.fillStyle = t.line.colour;
  ctx.fillRect(x, m, h * 0.08, box);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 ${h * 0.24}px sans-serif`;
  ctx.fillText(t.line.nameJa, x + h * 0.16, h * 0.3);
  const ja = t.towards.length ? `${t.towards.map((s) => s.nameJa).join('・')}方面` : '';
  const en = t.towards.length ? `for ${t.towards.map((s) => s.nameEn).join(' & ')}` : t.line.nameEn;
  ctx.font = `700 ${h * 0.22}px sans-serif`;
  ctx.fillText(ja, x + h * 0.16, h * 0.6);
  ctx.font = `500 ${h * 0.13}px sans-serif`;
  ctx.fillText(en, x + h * 0.16, h * 0.84);
  return c;
}

/** One hanging sign at s, lateral, hung from the roof underside at `roofY` (above rail). */
export function createTrackSign(path: TrackPath, s: number, lateral: number, yBottom: number, roofY: number, text: TrackSignText): Group {
  const tex = new CanvasTexture(draw(text));
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  const face = new MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.4 });
  const frame = new MeshStandardMaterial({ color: 0x2c2f33, roughness: 0.6, metalness: 0.3 });
  const q = path.sample(s);
  const g = new Group();
  g.position.set(q.x + q.dz * lateral, q.y + yBottom + TRACK_SIGN_HEIGHT_M / 2, q.z - q.dx * lateral);
  // Local +z along the track, +x to the left: the board spans x, faces ±z.
  g.rotation.y = Math.atan2(q.dx, q.dz);
  g.add(new Mesh(new BoxGeometry(TRACK_SIGN_WIDTH_M + 0.04, TRACK_SIGN_HEIGHT_M + 0.04, 0.08), frame));
  const plane = new PlaneGeometry(TRACK_SIGN_WIDTH_M, TRACK_SIGN_HEIGHT_M);
  for (const dir of [1, -1]) {
    const m = new Mesh(plane, face);
    m.position.z = dir * 0.042;
    m.rotation.y = dir === 1 ? 0 : Math.PI;
    g.add(m);
  }
  const rodLength = roofY - yBottom - TRACK_SIGN_HEIGHT_M;
  for (const x of [-TRACK_SIGN_WIDTH_M * 0.35, TRACK_SIGN_WIDTH_M * 0.35]) {
    const rod = new Mesh(new BoxGeometry(0.03, rodLength, 0.03), frame);
    rod.position.set(x, TRACK_SIGN_HEIGHT_M / 2 + rodLength / 2, 0);
    g.add(rod);
  }
  return g;
}
