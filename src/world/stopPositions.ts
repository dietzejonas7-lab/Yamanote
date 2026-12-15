/**
 * Where the front of our 11-car train stops at each station. Plain numbers only.
 */
import { TRAIN_LENGTH_M } from '../sim/e235.ts';
import type { PlatformData, StationData } from './routeData.ts';

// PLACEHOLDER(stop-marker-11): the train is centred on its platform, but its
// front stops at least STOP_MARGIN_M before the platform end.
export const STOP_MARGIN_M = 5;

/** Front position at the station; falls back to station.stopS without platform. */
export function stopPositionS(station: StationData, platforms: readonly PlatformData[]): number {
  const p = platforms.find((pl) => pl.id === station.platform);
  if (!p) return station.stopS;
  const centred = (p.s0 + p.s1) / 2 + TRAIN_LENGTH_M / 2;
  return Math.min(centred, p.s1 - STOP_MARGIN_M);
}
