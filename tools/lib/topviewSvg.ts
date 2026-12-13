/** SVG drawing of the debug top view (north up, metres → pixels). */
import type { RouteData } from '../../src/world/routeData.ts';
import type { P2 } from './geom.ts';

export interface RailLine {
  id: number;
  name: string;
  trackRef?: string;
  layer: number;
  points: P2[];
}

export interface PlatformOutline {
  key: string;
  ref?: string;
  layer: number;
  closed: boolean;
  points: P2[];
}

export interface View {
  file: string;
  title: string;
  center: P2;
  widthM: number;
  heightM: number;
  pxPerM: number;
  /** Text lines drawn in the info box (e.g. the cross-section). */
  notes?: string[];
}

const LINE_COLOURS: [RegExp, string][] = [
  [/山手/, '#5fae2e'],
  [/京浜東北/, '#00a7db'],
  [/新幹線/, '#1d2a8a'],
  [/中央/, '#f15a22'],
  [/東海道|東北本線|宇都宮|高崎|上野東京/, '#e08a00'],
  [/総武|横須賀|京葉/, '#7d5aa6'],
];

export function lineColour(name: string): string {
  return LINE_COLOURS.find(([re]) => re.test(name))?.[1] ?? '#8a8a8a';
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function renderTopview(
  view: View,
  rails: readonly RailLine[],
  platforms: readonly PlatformOutline[],
  route: RouteData,
  ourPlatforms: ReadonlySet<string>,
): { svg: string; width: number; height: number } {
  const width = Math.round(view.widthM * view.pxPerM);
  const height = Math.round(view.heightM * view.pxPerM);
  const x0 = view.center.x - view.widthM / 2;
  const z0 = view.center.z - view.heightM / 2;
  const k = view.pxPerM;
  const px = (p: P2) => `${((p.x - x0) * k).toFixed(1)},${((p.z - z0) * k).toFixed(1)}`;
  const inView = (pts: P2[]) =>
    pts.some((p) => p.x > x0 - 50 && p.x < x0 + view.widthM + 50 && p.z > z0 - 50 && p.z < z0 + view.heightM + 50);
  const fs = Math.max(10, Math.min(16, 3 * k));
  const out: string[] = [];
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" font-family="IPAGothic, sans-serif">`);
  out.push(`<rect width="100%" height="100%" fill="#f3f1ea"/>`);

  for (const p of platforms) {
    if (!inView(p.points)) continue;
    const ours = ourPlatforms.has(p.key);
    const fill = ours ? '#ffd54f' : '#d9d5c9';
    const dash = p.layer >= 3 || p.layer < 0 ? ' stroke-dasharray="4 3" fill-opacity="0.35"' : '';
    const tag = p.closed ? 'polygon' : 'polyline';
    out.push(`<${tag} points="${p.points.map(px).join(' ')}" fill="${p.closed ? fill : 'none'}" stroke="#77736a" stroke-width="1"${dash}/>`);
  }
  for (const r of rails) {
    if (!inView(r.points)) continue;
    const dash = r.layer >= 3 || r.layer < 0 ? ' stroke-dasharray="6 4" stroke-opacity="0.5"' : '';
    out.push(
      `<polyline points="${r.points.map(px).join(' ')}" fill="none" stroke="${lineColour(r.name)}" ` +
        `stroke-width="${Math.max(1.5, 1.4 * k).toFixed(1)}" stroke-linecap="round"${dash}/>`,
    );
  }

  // Our centreline with s ticks.
  const ours: P2[] = route.x.map((x, i) => ({ x, z: route.z[i]! }));
  out.push(`<polyline points="${ours.map(px).join(' ')}" fill="none" stroke="#d0021b" stroke-width="${Math.max(1, 0.5 * k).toFixed(1)}"/>`);
  const tickEvery = k >= 1 ? 50 : 500;
  for (let s = 0; s <= route.length; s += tickEvery) {
    const i = Math.round(s / route.stepM);
    const p = ours[i]!;
    if (!inView([p])) continue;
    out.push(`<circle cx="${px(p).split(',')[0]}" cy="${px(p).split(',')[1]}" r="2.5" fill="#d0021b"/>`);
    if (s % (tickEvery * 2) === 0) {
      out.push(label(p, `s=${s}`, fs * 0.85, '#d0021b', px, 6));
    }
  }

  // Labels: track refs of the other tracks, platform refs, stops.
  if (k >= 1) {
    for (const r of rails) {
      if (!r.trackRef || !inView(r.points)) continue;
      const mid = r.points[Math.floor(r.points.length / 2)]!;
      out.push(label(mid, r.trackRef, fs * 0.8, lineColour(r.name), px, 0));
    }
    for (const p of platforms) {
      if (!p.ref || !inView(p.points) || !p.closed) continue;
      const c = centroid(p.points);
      out.push(label(c, `▭ ${p.ref}`, fs * 0.85, '#4a463d', px, 0));
    }
  }
  for (const st of route.stops) {
    const p = ours[Math.round(st.s / route.stepM)]!;
    if (!inView([p])) continue;
    const [cx, cy] = px(p).split(',');
    out.push(`<circle cx="${cx}" cy="${cy}" r="5" fill="#fff" stroke="#d0021b" stroke-width="2.5"/>`);
    out.push(label(p, `${st.name} (stop s=${st.s.toFixed(0)})`, fs * 1.1, '#111', px, 10));
  }

  out.push(infoBox(view, width, fs));
  out.push(`</svg>`);
  return { svg: out.join('\n'), width, height };
}

function label(p: P2, text: string, size: number, colour: string, px: (p: P2) => string, dx: number): string {
  const [x, y] = px(p).split(',').map(Number);
  return (
    `<text x="${(x! + dx).toFixed(1)}" y="${(y! + size / 3).toFixed(1)}" font-size="${size.toFixed(1)}" fill="${colour}" ` +
    `stroke="#f3f1ea" stroke-width="3" paint-order="stroke">${esc(text)}</text>`
  );
}

function centroid(pts: P2[]): P2 {
  const sum = pts.reduce((a, p) => ({ x: a.x + p.x, z: a.z + p.z }), { x: 0, z: 0 });
  return { x: sum.x / pts.length, z: sum.z / pts.length };
}

function infoBox(view: View, width: number, fs: number): string {
  const lines = [view.title, ...(view.notes ?? [])];
  const lh = fs * 1.3;
  const boxH = lh * lines.length + 12;
  const scaleM = view.widthM > 1000 ? 500 : 50;
  const scalePx = scaleM * view.pxPerM;
  const parts = [
    `<rect x="6" y="6" width="${width - 12}" height="${boxH}" fill="#ffffff" fill-opacity="0.88" stroke="#bbb"/>`,
    ...lines.map(
      (t, i) =>
        `<text x="14" y="${(6 + lh * (i + 1)).toFixed(1)}" font-size="${(i === 0 ? fs * 1.1 : fs * 0.9).toFixed(1)}" ` +
        `font-weight="${i === 0 ? 'bold' : 'normal'}" fill="#222">${esc(t)}</text>`,
    ),
    `<g transform="translate(${width - scalePx - 20}, ${boxH + 30})">`,
    `<rect x="0" y="0" width="${scalePx}" height="5" fill="#222"/>`,
    `<text x="0" y="20" font-size="${fs * 0.85}" fill="#222">${scaleM} m</text>`,
    `<text x="${scalePx - 10}" y="-8" font-size="${fs}" font-weight="bold" fill="#222">N ↑</text>`,
    `</g>`,
  ];
  return parts.join('\n');
}
