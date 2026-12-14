/**
 * Train information monitor on the centre desk screen: line and direction,
 * clock, next stop with the distance to it, door state.
 *
 * PLACEHOLDER(e235-cab-displays): own layout with the game's data, not the
 * real TIMS/INTEROS screens (and not the mod's picture of them).
 */
import type { DriveSession } from '../sim/drive.ts';
import { atStop } from '../sim/stopTracker.ts';
import type { StationData } from '../world/routeData.ts';
import { formatToStop } from '../ui/format.ts';

type Station = Pick<StationData, 'id' | 'nameJa' | 'nameEn'>;

export interface InfoDisplayState {
  clock: string;
  label: string;
  nameJa: string;
  nameEn: string;
  dist: string;
  doors: string;
  doorsOk: boolean;
}

function two(n: number): string {
  return String(n).padStart(2, '0');
}

export function infoDisplayState(
  d: DriveSession,
  s: number,
  stations: readonly Station[],
  now: Date,
): InfoDisplayState {
  const t = d.tracker;
  const station = stations[t.index] ?? null;
  const stopS = t.stops[t.index];
  const standing = atStop(t);
  const doors =
    t.phase === 'doorsOpen' ? '戸開' : t.phase === 'arrived' || t.phase === 'doorsClosing' ? '戸閉待ち' : '戸閉';
  return {
    clock: `${two(now.getHours())}:${two(now.getMinutes())}:${two(now.getSeconds())}`,
    label: !station ? '終点 Ende' : standing ? '停車駅 Halt' : '次駅 Next',
    nameJa: station?.nameJa ?? '',
    nameEn: station ? `${station.nameEn} ${station.id}` : '',
    dist: station && !standing && stopS !== undefined ? formatToStop(stopS - s) : '',
    doors,
    doorsOk: doors === '戸閉',
  };
}

export function drawInfoDisplay(ctx: CanvasRenderingContext2D, st: InfoDisplayState): void {
  const { width: w, height: h } = ctx.canvas;
  const pad = w * 0.035;
  ctx.fillStyle = '#04070b';
  ctx.fillRect(0, 0, w, h);
  ctx.textBaseline = 'middle';
  // Title bar: line and direction, clock.
  const bar = h * 0.16;
  ctx.fillStyle = '#123a5c';
  ctx.fillRect(0, 0, w, bar);
  ctx.fillStyle = '#e8eef2';
  ctx.font = `600 ${Math.round(bar * 0.55)}px sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillText('山手線 内回り', pad, bar / 2);
  ctx.textAlign = 'right';
  ctx.fillText(st.clock, w - pad, bar / 2);
  // Next stop.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fb2c2';
  ctx.font = `500 ${Math.round(h * 0.075)}px sans-serif`;
  ctx.fillText(st.label, pad, h * 0.27);
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 ${Math.round(h * 0.17)}px sans-serif`;
  ctx.fillText(st.nameJa, pad, h * 0.42);
  ctx.fillStyle = '#c8d4dc';
  ctx.font = `500 ${Math.round(h * 0.075)}px sans-serif`;
  ctx.fillText(st.nameEn, pad, h * 0.56);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd34d';
  ctx.font = `700 ${Math.round(h * 0.11)}px sans-serif`;
  ctx.fillText(st.dist, w - pad, h * 0.42);
  // Door state box at the bottom.
  const by = h * 0.7;
  const bh = h * 0.2;
  const bw = w * 0.3;
  ctx.fillStyle = st.doorsOk ? '#1d6b2c' : '#8a5a00';
  ctx.fillRect(pad, by, bw, bh);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = `700 ${Math.round(bh * 0.6)}px sans-serif`;
  ctx.fillText(st.doors, pad + bw / 2, by + bh / 2);
}
