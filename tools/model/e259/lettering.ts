/**
 * Lettering and signs on the E259, drawn here as plain shapes (no font
 * files, no copied artwork): a blocky display face for "SERIES E259" and the
 * "JR" mark in the manner of the 2023 colours, a 5 × 7 pixel face for car
 * and set numbers, simple signs by the doors (no smoking, Wi-Fi, Green car).
 * Placement after the mod screenshots. PLACEHOLDER(e259-lettering): sizes ≈.
 */
import { E259_BAND_BOTTOM_M } from '../../../src/sim/e259.ts';
import type { MaterialName } from '../materials.ts';
import type { Parts } from '../parts.ts';
import type { BodySection, Pt } from '../profile.ts';
import { sideFlat } from '../side.ts';
import { FRONT_TEXT, facePolygon } from './face.ts';
import type { FaceZ } from './facePatch.ts';
import { decal, LIFT_M } from './sides.ts';

const r = (x0: number, y0: number, x1: number, y1: number): Pt[] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];

/** Blocky face on a grid 5 high, strokes 1 wide; convex parts. */
const BLOCK: Record<string, { w: number; parts: Pt[][] }> = {
  S: {
    w: 4,
    parts: [
      [[0.7, 5], [0, 4.3], [0, 4], [4, 4], [4, 5]],
      r(0, 3, 1, 4),
      r(0, 2, 4, 3),
      r(3, 1, 4, 2),
      [[0, 0], [3.3, 0], [4, 0.7], [4, 1], [0, 1]],
    ],
  },
  E: { w: 4, parts: [r(0, 0, 1, 5), r(1, 4, 4, 5), r(1, 2, 3.4, 3), r(1, 0, 4, 1)] },
  R: { w: 4, parts: [r(0, 0, 1, 5), r(1, 4, 4, 5), r(3, 3, 4, 4), r(1, 2, 4, 3), [[2, 2], [3.1, 2], [4, 0], [2.9, 0]]] },
  I: { w: 1, parts: [r(0, 0, 1, 5)] },
  J: { w: 4, parts: [r(3, 1, 4, 5), r(0, 0, 4, 1), r(0, 1, 1, 2)] },
  '2': { w: 4, parts: [r(0, 4, 4, 5), r(3, 3, 4, 4), r(0, 2, 4, 3), r(0, 1, 1, 2), r(0, 0, 4, 1)] },
  '5': { w: 4, parts: [r(0, 4, 4, 5), r(0, 3, 1, 4), r(0, 2, 4, 3), r(3, 1, 4, 2), r(0, 0, 4, 1)] },
  '9': { w: 4, parts: [r(0, 4, 4, 5), r(0, 2, 1, 4), r(3, 0, 4, 4), r(1, 2, 3, 3), r(0, 0, 3, 1)] },
  ' ': { w: 2, parts: [] },
};

/** 5 × 7 pixel face (own drawing) for numbers: rows top to bottom. */
const PIXEL: Record<string, string[]> = {
  '0': ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '...#.', '.##..'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  N: ['#...#', '##..#', '##..#', '#.#.#', '#..##', '#..##', '#...#'],
  e: ['.....', '.....', '.###.', '#...#', '#####', '#....', '.###.'],
  '-': ['.....', '.....', '.....', '#####', '.....', '.....', '.....'],
  ク: ['.#...', '.####', '#...#', '....#', '...#.', '..#..', '##...'],
  ハ: ['.....', '.#.#.', '.#..#', '.#..#', '#...#', '#...#', '.....'],
  モ: ['#####', '..#..', '#####', '..#..', '..#..', '..#.#', '..###'],
  ロ: ['.....', '#####', '#...#', '#...#', '#...#', '#####', '.....'],
};

/** Text as convex outlines in metres: u along the text from 0 to width, v up from the baseline. */
export interface Text {
  polys: Pt[][];
  width: number;
}

/** "SERIES E259" style text, `height` m high. */
export function blockText(text: string, height: number, gap = 1): Text {
  const k = height / 5;
  const polys: Pt[][] = [];
  let u = 0;
  for (const ch of text) {
    const g = BLOCK[ch];
    if (!g) throw new Error(`no block glyph for ${ch}`);
    for (const p of g.parts) polys.push(p.map(([x, y]): Pt => [(u + x) * k, y * k]));
    u += g.w + gap;
  }
  return { polys, width: (u - gap) * k };
}

/** Pixel text, `height` m high (7 pixels); horizontal runs of pixels become one rectangle. */
export function pixelText(text: string, height: number): Text {
  const k = height / 7;
  const polys: Pt[][] = [];
  let u = 0;
  for (const ch of text) {
    const g = PIXEL[ch];
    if (!g) throw new Error(`no pixel glyph for ${ch}`);
    g.forEach((row, j) => {
      const v = 6 - j;
      for (const m of row.matchAll(/#+/g)) polys.push(r((u + m.index) * k, v * k, (u + m.index + m[0].length) * k, (v + 1) * k));
    });
    u += 6;
  }
  return { polys, width: (u - 1) * k };
}

/** Flat shape on the side wall that follows its narrowing near the bottom (both sides). */
function onWall(parts: Parts, s: BodySection, material: MaterialName, outline: Pt[], side: 1 | -1, layer: 1 | 2, holes: Pt[][] = []): void {
  const g = sideFlat(outline, side, s.halfWidth, holes);
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) pos.setX(i, side * (s.sideX(pos.getY(i)) + LIFT_M * layer));
  parts.add(material, g, decal(material, layer));
}

/** Text on both car sides centred at zc, baseline y, reading left to right from either side. */
export function sideText(parts: Parts, s: BodySection, text: Text, zc: number, y: number, material: MaterialName, layer: 1 | 2): void {
  for (const side of [1, -1] as const) {
    // Seen from +x the text runs towards −z.
    const dir = -side;
    for (const p of text.polys) onWall(parts, s, material, p.map(([u, v]): Pt => [zc + dir * (u - text.width / 2), y + v]), side, layer);
  }
}

/** Text on the face from x0 (left seen from the front), baseline y. */
export function faceText(parts: Parts, text: Text, x0: number, y: number, zOf: FaceZ, material: MaterialName, layer: 1 | 2): void {
  for (const p of text.polys) facePolygon(parts, material, p.map(([u, v]): Pt => [x0 + u, y + v]), zOf, layer, undefined, 2, 0.06);
}

/** Front: "SERIES E259" on the centre panel, "JR" and the set number (e.g. Ne001) low on its right. */
export function addFrontLettering(parts: Parts, zOf: FaceZ, set: string): void {
  const f = FRONT_TEXT;
  const big = blockText('E259', f.big);
  faceText(parts, big, f.x0, f.bottom, zOf, 'nexDark', 2);
  faceText(parts, blockText('SERIES', f.small), f.x0, f.bottom + f.big + f.gap, zOf, 'nexDark', 2);
  faceText(parts, blockText('JR', f.jr), f.jrX0, f.jrBase, zOf, 'nexDark', 2);
  faceText(parts, pixelText(set, f.set), f.jrX0, f.setBase, zOf, 'nexDark', 2);
}

/** Height of the side lettering in the grey fields; their middle is halfway up the band zone. */
const FIELD_TEXT = { series: 0.36, short: 0.27 };
/**
 * "JR" under the band where the grey field starts; the car number low on
 * the body, about 0.2 m over its lower edge, further along (mod screenshots;
 * photos of MohaE258-501 and the AU302A on Wikimedia Commons agree).
 */
const MARKS = { jr: 0.14, jrBase: 1.76, number: 0.08, numberBase: 1.17, numberFromJr: 2.9 };

/** "SERIES E259" (long field of the Green car) or "E259" in the grey field from z0 to z1 (layer 2, on the grey). */
export function addFieldText(parts: Parts, s: BodySection, z0: number, z1: number, series: boolean): void {
  const h = series ? FIELD_TEXT.series : FIELD_TEXT.short;
  const text = blockText(series ? 'SERIES E259' : 'E259', h);
  sideText(parts, s, text, (z0 + z1) / 2, (E259_BAND_BOTTOM_M + s.sideTop - h) / 2, 'nexDark', 2);
}

/** "JR" centred at zJr under the band, the car number `toward` (±z) from it. */
export function addSideMarks(parts: Parts, s: BodySection, zJr: number, toward: 1 | -1, number: string): void {
  const m = MARKS;
  sideText(parts, s, blockText('JR', m.jr), zJr, m.jrBase, 'nexDark', 1);
  sideText(parts, s, pixelText(number, m.number), zJr + toward * m.numberFromJr, m.numberBase, 'nexDark', 1);
}

function circle(zc: number, yc: number, radius: number, n = 16): Pt[] {
  return Array.from({ length: n }, (_, i): Pt => [zc + radius * Math.cos((2 * Math.PI * i) / n), yc + radius * Math.sin((2 * Math.PI * i) / n)]);
}

/**
 * Signs beside a door whose edge is at zEdge, `toward` (±1) the side they
 * stand on, as in the mod screenshots: no smoking (red ring and bar) and a
 * small green Wi-Fi sign side by side, on the Green car the green clover
 * mark under the first.
 */
export function addDoorSigns(parts: Parts, s: BodySection, zEdge: number, toward: 1 | -1, green: boolean): void {
  const z1 = zEdge + toward * 0.12;
  const z2 = zEdge + toward * 0.26;
  const y1 = 2.72;
  const y3 = y1 - 0.15;
  for (const side of [1, -1] as const) {
    onWall(parts, s, 'red', circle(z1, y1, 0.05), side, 1, [circle(z1, y1, 0.04)]);
    // The bar runs from top left to bottom right as seen from each side.
    const d = -side * 0.028;
    const bar: Pt[] = [
      [z1 - d - 0.006, y1 + 0.028],
      [z1 - d + 0.006, y1 + 0.028],
      [z1 + d + 0.006, y1 - 0.028],
      [z1 + d - 0.006, y1 - 0.028],
    ];
    onWall(parts, s, 'red', bar, side, 1);
    onWall(parts, s, 'green', r(z2 - 0.035, y1 - 0.05, z2 + 0.035, y1 + 0.05), side, 1);
    if (!green) continue;
    // Green circle with the clover left white (four leaves as holes).
    const leaves = [
      [0, 0.016],
      [0, -0.016],
      [0.016, 0],
      [-0.016, 0],
    ] as const;
    const q = r(z1 - 0.034, y3 - 0.034, z1 + 0.034, y3 + 0.034);
    onWall(parts, s, 'green', circle(z1, y3, 0.05, 24), side, 1, [q]);
    onWall(parts, s, 'green', q, side, 1, leaves.map(([dz, dy]) => circle(z1 + dz, y3 + dy, 0.0105, 12)));
  }
}
