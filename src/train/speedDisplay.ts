/**
 * Speed display on the left desk screen: round speed scale with needle and
 * digital value, master controller notch beside it.
 *
 * PLACEHOLDER(e235-cab-displays): own layout, not after photos of the real
 * E235 screen (which ones it shows and how is open).
 */
import { LINE_MAX_SPEED_MS } from '../sim/e235.ts';
import type { DriveSession } from '../sim/drive.ts';
import { EB_NOTCH, notchLabel } from '../sim/train.ts';

const MAX_KMH = 120;
const START_DEG = 135;
const SWEEP_DEG = 270;

export interface SpeedDisplayState {
  /** Speed, rounded to 0.2 km/h (the needle does not need more). */
  kmh: number;
  notch: string;
  kind: 'eb' | 'brake' | 'neutral' | 'power';
}

export function speedDisplayState(d: DriveSession): SpeedDisplayState {
  const n = d.lever;
  return {
    kmh: Math.round(d.train.v * 3.6 * 5) / 5,
    notch: notchLabel(n),
    kind: n === EB_NOTCH ? 'eb' : n < 0 ? 'brake' : n === 0 ? 'neutral' : 'power',
  };
}

const KIND_COLOUR: Record<SpeedDisplayState['kind'], string> = {
  eb: '#ff4a3d',
  brake: '#ffb347',
  neutral: '#e8eef2',
  power: '#8fe36b',
};

function rad(kmh: number): number {
  const v = Math.min(Math.max(kmh, 0), MAX_KMH);
  return ((START_DEG + (SWEEP_DEG * v) / MAX_KMH) * Math.PI) / 180;
}

function dial(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, kmh: number): void {
  ctx.lineCap = 'butt';
  ctx.strokeStyle = '#d23a32';
  ctx.lineWidth = r * 0.06;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.9, rad(LINE_MAX_SPEED_MS * 3.6), rad(MAX_KMH));
  ctx.stroke();
  ctx.strokeStyle = '#e8eef2';
  ctx.fillStyle = '#e8eef2';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${Math.round(r * 0.16)}px sans-serif`;
  for (let v = 0; v <= MAX_KMH; v += 5) {
    const a = rad(v);
    const major = v % 10 === 0;
    const r0 = r * (major ? 0.8 : 0.86);
    ctx.lineWidth = r * (major ? 0.035 : 0.02);
    ctx.beginPath();
    ctx.moveTo(cx + r0 * Math.cos(a), cy + r0 * Math.sin(a));
    ctx.lineTo(cx + r * 0.95 * Math.cos(a), cy + r * 0.95 * Math.sin(a));
    ctx.stroke();
    if (v % 20 === 0) ctx.fillText(String(v), cx + r * 0.62 * Math.cos(a), cy + r * 0.62 * Math.sin(a));
  }
  const a = rad(kmh);
  ctx.strokeStyle = '#ffa31a';
  ctx.lineWidth = r * 0.045;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.12 * Math.cos(a), cy - r * 0.12 * Math.sin(a));
  ctx.lineTo(cx + r * 0.85 * Math.cos(a), cy + r * 0.85 * Math.sin(a));
  ctx.stroke();
  ctx.fillStyle = '#ffa31a';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.06, 0, Math.PI * 2);
  ctx.fill();
}

export function drawSpeedDisplay(ctx: CanvasRenderingContext2D, st: SpeedDisplayState): void {
  const { width: w, height: h } = ctx.canvas;
  ctx.fillStyle = '#04070b';
  ctx.fillRect(0, 0, w, h);
  const r = h * 0.46;
  const cx = h * 0.52;
  const cy = h * 0.5;
  dial(ctx, cx, cy, r, st.kmh);
  // Digital speed under the needle hub.
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = `700 ${Math.round(h * 0.15)}px sans-serif`;
  ctx.fillText(String(Math.floor(st.kmh)), cx, cy + r * 0.5);
  ctx.font = `500 ${Math.round(h * 0.06)}px sans-serif`;
  ctx.fillText('km/h', cx, cy + r * 0.74);
  // Notch panel on the right.
  const px = h * 1.08;
  const pw = w - px - h * 0.05;
  ctx.strokeStyle = '#3a4a58';
  ctx.lineWidth = 2;
  ctx.strokeRect(px, h * 0.18, pw, h * 0.64);
  ctx.fillStyle = '#9fb2c2';
  ctx.font = `500 ${Math.round(h * 0.07)}px sans-serif`;
  ctx.fillText('ノッチ', px + pw / 2, h * 0.28);
  ctx.fillStyle = KIND_COLOUR[st.kind];
  ctx.font = `700 ${Math.round(h * 0.22)}px sans-serif`;
  ctx.fillText(st.notch, px + pw / 2, h * 0.56);
}
