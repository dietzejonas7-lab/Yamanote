/**
 * Small station kit, plaza furniture: the entrance sign on a stair shelter,
 * a stand-alone IC card reader (入場) and a drinks vending machine. Drawn
 * here: no logos or brands, only the invented station name.
 */
import { BoxGeometry, CanvasTexture, Group, Mesh, MeshStandardMaterial, SRGBColorSpace, type Material, type Matrix4 } from 'three';
import type { StationName } from '../routeData.ts';
import type { TrackPath } from '../trackPath.ts';
import { PLAZA_TOP_M, type Underpass } from './access.ts';
import { SHELTER_ROOF_M } from './plaza.ts';
import { span } from './underpass.ts';

// PLACEHOLDER(small-station-access): sizes by eye from the mod pictures.
const SIGN_M: [number, number] = [2.6, 0.65];
const READER_M = { across: 0.32, up: 1.15, along: 0.28 };
const VENDING_M = { width: 1.0, up: 1.83, depth: 0.75 };

function canvasTexture(w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d')!);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function signTexture(st: StationName & { id: string }): CanvasTexture {
  return canvasTexture(1024, 256, (ctx) => {
    ctx.fillStyle = '#f3f3ef';
    ctx.fillRect(0, 0, 1024, 256);
    ctx.fillStyle = '#1e8f3c';
    ctx.fillRect(0, 0, 190, 256);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 64px sans-serif';
    ctx.fillText(st.id, 95, 128);
    ctx.fillStyle = '#1b1b1b';
    ctx.font = '700 92px sans-serif';
    ctx.fillText(`${st.nameJa}駅`, 607, 88);
    ctx.font = '600 44px sans-serif';
    ctx.fillText(`${st.nameEn} Station`, 607, 166);
    ctx.fillStyle = '#555555';
    ctx.font = '500 26px sans-serif';
    ctx.fillText('駅入口 / STATION ENTRANCE', 607, 224);
  });
}

function readerTexture(): CanvasTexture {
  return canvasTexture(128, 448, (ctx) => {
    ctx.fillStyle = '#d9dcdf';
    ctx.fillRect(0, 0, 128, 448);
    ctx.fillStyle = '#26292d';
    ctx.fillRect(10, 12, 108, 120);
    ctx.strokeStyle = '#4fa8ff';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(64, 72, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 26px sans-serif';
    ctx.fillText('IC', 64, 72);
    ctx.fillStyle = '#1b1b1b';
    ctx.font = '700 34px sans-serif';
    ctx.fillText('入場', 64, 170);
    ctx.font = '500 16px sans-serif';
    ctx.fillText('Entrance', 64, 200);
    ctx.fillStyle = '#2b5fb4';
    ctx.fillRect(0, 380, 128, 40);
  });
}

function vendingTexture(): CanvasTexture {
  return canvasTexture(256, 470, (ctx) => {
    ctx.fillStyle = '#1f3c86';
    ctx.fillRect(0, 0, 256, 470);
    ctx.fillStyle = '#e9edf2';
    ctx.fillRect(14, 14, 228, 200);
    const colours = ['#c8102e', '#f2a900', '#00843d', '#6d2077', '#0072ce', '#8a5a2b', '#e35205', '#f7f7f7'];
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 7; i++) {
        const x = 22 + i * 31;
        const y = 24 + row * 64;
        ctx.fillStyle = colours[(i * 3 + row * 5) % colours.length]!;
        ctx.fillRect(x + 4, y + 8, 20, 34);
        ctx.fillStyle = '#9aa0a6';
        ctx.fillRect(x + 8, y + 2, 12, 6);
        ctx.fillStyle = '#d0021b';
        ctx.fillRect(x, y + 46, 28, 10);
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 9px sans-serif';
        ctx.fillText(row === 2 ? '¥160' : '¥130', x + 2, y + 54);
      }
    }
    ctx.fillStyle = '#2d2f33';
    ctx.fillRect(150, 232, 92, 110);
    ctx.fillStyle = '#7fe08a';
    ctx.fillRect(160, 244, 72, 18);
    ctx.fillStyle = '#9aa0a6';
    ctx.fillRect(166, 276, 10, 34);
    ctx.fillRect(196, 276, 36, 8);
    ctx.fillStyle = '#e9edf2';
    ctx.fillRect(14, 232, 120, 110);
    ctx.fillStyle = '#1f3c86';
    ctx.font = '700 22px sans-serif';
    ctx.fillText('つめた〜い', 22, 280);
    ctx.fillStyle = '#111214';
    ctx.fillRect(40, 380, 176, 60);
    ctx.fillStyle = '#ffffff';
    ctx.font = '500 14px sans-serif';
    ctx.fillText('取出口', 108, 455);
  });
}

/**
 * A box showing its texture on the given faces (BoxGeometry order: 0 +x, 1 −x,
 * 4 +z, 5 −z); the other faces take the texture's colour at `plain` (u, v).
 * One material, one draw call.
 */
function faced(m: Matrix4, material: Material, faces: readonly number[], plain: [number, number]): Mesh {
  const g = new BoxGeometry(1, 1, 1);
  const uv = g.getAttribute('uv');
  for (let f = 0; f < 6; f++) if (!faces.includes(f)) for (let i = f * 4; i < f * 4 + 4; i++) uv.setXY(i, ...plain);
  g.clearGroups();
  const mesh = new Mesh(g, material);
  mesh.matrixAutoUpdate = false;
  mesh.matrix.copy(m);
  return mesh;
}

export function createPlazaFurniture(path: TrackPath, u: Underpass, station: StationName & { id: string }): Group {
  const group = new Group();
  group.name = 'small-station-plaza-furniture';
  const [a, b] = u.flights.filter((f) => f.where === 'plaza');
  const { inner, out } = u.plaza;
  if (a) {
    // Sign under the front edge of the roof over the stair that is entered walking along +s.
    const roof = a.top + SHELTER_ROOF_M + 0.12;
    const s = a.entry - a.down * 0.35;
    const [w, h] = SIGN_M;
    const sign = new MeshStandardMaterial({ map: signTexture(station), roughness: 0.6, emissive: 0xffffff, emissiveIntensity: 0.15 });
    sign.emissiveMap = sign.map;
    group.add(faced(span(path, s - 0.04, s + 0.04, a.centre - w / 2, a.centre + w / 2, roof - h, roof), sign, [4, 5], [0.6, 0.99]));
    const r = READER_M;
    const rs = a.entry - a.down * 2.2;
    const rl = inner + out * 0.9;
    const reader = new MeshStandardMaterial({ map: readerTexture(), roughness: 0.4 });
    group.add(faced(span(path, rs - r.along / 2, rs + r.along / 2, rl - r.across / 2, rl + r.across / 2, PLAZA_TOP_M, PLAZA_TOP_M + r.up), reader, [a.down === 1 ? 5 : 4], [0.01, 0.6]));
  }
  if (b) {
    const v = VENDING_M;
    const vs = b.entry - b.down * 0.9;
    const vl = inner + out * (0.05 + v.depth / 2);
    const front = new MeshStandardMaterial({ map: vendingTexture(), roughness: 0.35, emissive: 0xffffff, emissiveIntensity: 0.25 });
    front.emissiveMap = front.map;
    group.add(faced(span(path, vs - v.width / 2, vs + v.width / 2, vl - v.depth / 2, vl + v.depth / 2, PLAZA_TOP_M, PLAZA_TOP_M + v.up), front, [out === 1 ? 0 : 1], [0.01, 0.99]));
  }
  return group;
}
