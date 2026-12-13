/**
 * Curvature band (Krümmungsband) as SVG: curvature 1000/R over s, the usual
 * way to read a railway alignment – straights sit on the zero line, arcs are
 * plateaus, transition curves the ramps between them.
 */

export interface CurvePoint {
  s: number;
  /** Curvature in 1/km (= 1000 / radius in m), positive = turning left. */
  k: number;
}

export interface CurvatureChart {
  title: string;
  s0: number;
  s1: number;
  fitted: CurvePoint[];
  osm: CurvePoint[];
  stations: { label: string; s: number; platform?: [number, number] }[];
  otherStops: { label: string; s: number }[];
  notes: string[];
}

const W = 1500;
const PAD_L = 118;
const PAD_R = 24;
const TOP = 96;
const PLOT_H = 330;
const K_MAX = 3.5;
const INK = '#191919';
const INK_2 = '#666666';
const GRID = '#e6e6e6';
const FITTED = '#257de0';
const OSM = '#9c9c9c';
const PLATFORM = '#f2f2f2';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function renderCurvature(c: CurvatureChart): { svg: string; width: number; height: number } {
  const height = TOP + PLOT_H + 56 + 22 * c.notes.length + 16;
  const plotW = W - PAD_L - PAD_R;
  const x = (s: number) => PAD_L + ((s - c.s0) / (c.s1 - c.s0)) * plotW;
  const y = (k: number) => TOP + PLOT_H / 2 - (Math.max(-K_MAX, Math.min(K_MAX, k)) / K_MAX) * (PLOT_H / 2);
  const out: string[] = [];
  const text = (tx: number, ty: number, s: string, attrs = '') =>
    out.push(`<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" ${attrs}>${esc(s)}</text>`);
  const path = (pts: CurvePoint[], colour: string, w: number) => {
    const inRange = pts.filter((p) => p.s >= c.s0 && p.s <= c.s1);
    const d = inRange.map((p, i) => `${i ? 'L' : 'M'}${x(p.s).toFixed(1)},${y(p.k).toFixed(1)}`).join('');
    out.push(`<path d="${d}" fill="none" stroke="${colour}" stroke-width="${w}" stroke-linejoin="round"/>`);
  };

  text(PAD_L, 30, c.title, `font-size="20" font-weight="600" fill="${INK}"`);
  // Legend.
  out.push(`<line x1="${PAD_L}" y1="58" x2="${PAD_L + 28}" y2="58" stroke="${FITTED}" stroke-width="2.5"/>`);
  text(PAD_L + 36, 63, 'Angepasste Trasse (Geraden, Übergangsbögen, Kreisbögen)', `font-size="15" fill="${INK}"`);
  out.push(`<line x1="${PAD_L + 530}" y1="58" x2="${PAD_L + 558}" y2="58" stroke="${OSM}" stroke-width="1.5"/>`);
  text(PAD_L + 566, 63, 'OSM-Gleislinie (Spline durch die Knoten, Krümmung über ±10 m)', `font-size="15" fill="${INK}"`);

  // Platforms of our stations, stops.
  for (const st of c.stations) {
    if (st.platform) {
      const a = x(Math.max(st.platform[0], c.s0));
      const b = x(Math.min(st.platform[1], c.s1));
      out.push(`<rect x="${a.toFixed(1)}" y="${TOP}" width="${(b - a).toFixed(1)}" height="${PLOT_H}" fill="${PLATFORM}"/>`);
    }
  }
  // Grid and y axis: curvature with the matching radius.
  for (let k = -3; k <= 3; k++) {
    out.push(`<line x1="${PAD_L}" y1="${y(k)}" x2="${W - PAD_R}" y2="${y(k)}" stroke="${k === 0 ? '#b3b3b3' : GRID}" stroke-width="1"/>`);
    const label = k === 0 ? 'gerade 0' : `${k > 0 ? 'links' : 'rechts'} R ${Math.round(1000 / Math.abs(k))} m`;
    text(PAD_L - 8, y(k) + 5, label, `font-size="13" fill="${INK_2}" text-anchor="end"`);
  }
  for (let s = Math.ceil(c.s0 / 100) * 100; s <= c.s1; s += 100) {
    const major = s % 500 === 0;
    out.push(`<line x1="${x(s)}" y1="${TOP + PLOT_H}" x2="${x(s)}" y2="${TOP + PLOT_H + (major ? 8 : 4)}" stroke="${INK_2}"/>`);
    if (major) text(x(s), TOP + PLOT_H + 26, `${s} m`, `font-size="13" fill="${INK_2}" text-anchor="middle"`);
  }
  for (const st of [...c.stations, ...c.otherStops]) {
    if (st.s < c.s0 || st.s > c.s1) continue;
    const ours = c.stations.includes(st as CurvatureChart['stations'][number]);
    out.push(`<line x1="${x(st.s)}" y1="${TOP}" x2="${x(st.s)}" y2="${TOP + PLOT_H}" stroke="${INK_2}" stroke-dasharray="4 4"/>`);
    text(x(st.s) + 5, TOP + 18, st.label, `font-size="14" fill="${ours ? INK : INK_2}"${ours ? ' font-weight="600"' : ''}`);
  }
  path(c.osm, OSM, 1.5);
  path(c.fitted, FITTED, 2.5);
  c.notes.forEach((n, i) => text(PAD_L, TOP + PLOT_H + 56 + 22 * i, n, `font-size="15" fill="${INK}"`));

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${height}" ` +
    `font-family="system-ui, sans-serif" style="background:#ffffff">${out.join('')}</svg>`;
  return { svg, width: W, height };
}
