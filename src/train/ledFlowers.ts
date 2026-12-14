/**
 * Flower motifs for the rear LED display, drawn here from simple shapes (no
 * copy of the KEN OKUYAMA DESIGN originals or of mod textures, CLAUDE.md).
 * So far only November: ginkgo and maple leaves scattered over the display
 * (user, 14.12.2026, after TF3 mod screenshots: yellow ginkgo fans and red to
 * orange maple leaves on black, filling the whole height).
 *
 * PLACEHOLDER(flower-motifs): the other eleven months are not drawn yet;
 * every month shows November.
 * PLACEHOLDER(flower-animation): how the real motif moves every 3 s is not
 * known; here the leaves turn and sink a little between two frames.
 */
import { LED_COLS, LED_ROWS } from '../sim/e235Led.ts';

export type Pt = [number, number];
export type LeafKind = 'ginkgo' | 'maple';

export interface Leaf {
  kind: LeafKind;
  /** Centre of the blade in LED pixels (x right, y down). */
  x: number;
  y: number;
  /** Blade radius in LED pixels. */
  size: number;
  /** Rotation, radians, 0 = stem pointing down. */
  angle: number;
  fill: string;
  vein: string;
}

const deg = Math.PI / 180;

/**
 * Ginkgo blade around its petiole junction (0, 0), opening upwards (−y),
 * radius 1: a fan of ±65° with a wavy rim and the notch in the middle.
 */
export function ginkgoOutline(): Pt[] {
  const pts: Pt[] = [[0, 0]];
  for (let i = 0; i <= 26; i++) {
    const th = (-65 + (130 * i) / 26) * deg;
    const notch = 1 - 0.32 * Math.exp(-((th / (9 * deg)) ** 2));
    const r = (1 + 0.04 * Math.sin(th * 14)) * notch;
    pts.push([r * Math.sin(th), -r * Math.cos(th)]);
  }
  return pts;
}

/** Japanese maple: seven pointed lobes round the centre (0, 0), the top lobe length 1. */
const MAPLE_LOBES: readonly [number, number][] = [
  [0, 1],
  [-46, 0.95],
  [46, 0.95],
  [-92, 0.78],
  [92, 0.78],
  [-138, 0.45],
  [138, 0.45],
];

export function mapleOutline(): Pt[] {
  const lobes = [...MAPLE_LOBES].sort((a, b) => a[0] - b[0]);
  const pts: Pt[] = [];
  const at = (a: number, r: number): Pt => [r * Math.sin(a * deg), -r * Math.cos(a * deg)];
  lobes.forEach(([a, len], i) => {
    const prev = lobes[i - 1];
    if (prev) pts.push(at((a + prev[0]) / 2, 0.28));
    else pts.push([0, 0.12]);
    pts.push(at(a - 15, len * 0.5), at(a - 8, len * 0.8), at(a, len), at(a + 8, len * 0.8), at(a + 15, len * 0.5));
  });
  return pts;
}

export function mapleTips(): Pt[] {
  return MAPLE_LOBES.map(([a, len]): Pt => [len * Math.sin(a * deg), -len * Math.cos(a * deg)]);
}

/** Small deterministic random generator (mulberry32). */
function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GINKGO_COLOURS: readonly [string, string][] = [
  ['#f7dc4c', '#dc9a26'],
  ['#f2c83a', '#e07f24'],
  ['#f9e66e', '#d9a82c'],
];
const MAPLE_COLOURS: readonly [string, string][] = [
  ['#e6402b', '#f28a52'],
  ['#f2662e', '#f7b35a'],
  ['#c92a2e', '#ef5b3c'],
];

const LEAF_COUNT = 13;

/** The November leaves for one animation frame, inside the LED_COLS × LED_ROWS matrix. */
export function novemberLeaves(frame: number): Leaf[] {
  const rnd = random(1111);
  const leaves: Leaf[] = [];
  for (let i = 0; i < LEAF_COUNT; i++) {
    const kind: LeafKind = rnd() < 0.5 ? 'ginkgo' : 'maple';
    const [fill, vein] = (kind === 'ginkgo' ? GINKGO_COLOURS : MAPLE_COLOURS)[Math.floor(rnd() * 3)]!;
    const size = LED_ROWS * (0.34 + 0.2 * rnd());
    const turn = (rnd() < 0.5 ? -1 : 1) * (10 + 10 * rnd()) * deg;
    leaves.push({
      kind,
      x: ((i + 0.2 + 0.6 * rnd()) / LEAF_COUNT) * LED_COLS,
      y: LED_ROWS * (0.3 + 0.4 * rnd()) + frame * 2,
      size,
      angle: (rnd() * 2 - 1) * Math.PI + frame * turn,
      fill,
      vein,
    });
  }
  return leaves;
}

function path(ctx: CanvasRenderingContext2D, pts: Pt[]): void {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
}

function drawLeaf(ctx: CanvasRenderingContext2D, leaf: Leaf): void {
  ctx.save();
  ctx.translate(leaf.x, leaf.y);
  ctx.rotate(leaf.angle);
  ctx.scale(leaf.size, leaf.size);
  ctx.lineCap = 'round';
  // Ginkgo: blade above its junction, so shift it to centre the leaf.
  const g = leaf.kind === 'ginkgo';
  if (g) ctx.translate(0, 0.45);
  ctx.strokeStyle = leaf.fill;
  ctx.lineWidth = 1.6 / leaf.size;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, g ? 0.6 : 0.75);
  ctx.stroke();
  ctx.fillStyle = leaf.fill;
  path(ctx, g ? ginkgoOutline() : mapleOutline());
  ctx.fill();
  ctx.strokeStyle = leaf.vein;
  ctx.lineWidth = 1 / leaf.size;
  ctx.beginPath();
  if (g) {
    for (const a of [-45, -22, 22, 45]) {
      ctx.moveTo(0, 0);
      ctx.lineTo(0.75 * Math.sin(a * deg), -0.75 * Math.cos(a * deg));
    }
  } else {
    for (const [x, y] of mapleTips()) {
      ctx.moveTo(0, 0);
      ctx.lineTo(0.8 * x, 0.8 * y);
    }
  }
  ctx.stroke();
  ctx.restore();
}

/** Draws the motif for `month` (only November so far) onto a matrix-sized canvas. */
export function drawFlower(ctx: CanvasRenderingContext2D, _month: number, frame: number): void {
  for (const leaf of novemberLeaves(frame)) drawLeaf(ctx, leaf);
}
