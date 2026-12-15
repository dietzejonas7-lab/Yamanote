import { describe, expect, it } from 'vitest';
import { createDriveSession } from '../sim/drive.ts';
import { infoDisplayState } from './infoDisplay.ts';
import { speedDisplayState } from './speedDisplay.ts';

const stations = [
  { id: 'JY01', nameJa: '千代橋', nameEn: 'Chiyobashi' },
  { id: 'JY02', nameJa: '花見坂', nameEn: 'Hanamizaka' },
];

describe('cab displays', () => {
  it('shows speed and notch of the drive', () => {
    const d = createDriveSession([100, 1400], 100);
    d.train.v = 50 / 3.6;
    d.lever = 3;
    expect(speedDisplayState(d)).toEqual({ kmh: 50, notch: 'P3', kind: 'power' });
    d.lever = -8;
    expect(speedDisplayState(d).kind).toBe('eb');
  });

  it('shows the stop the train stands at, then the next one with its distance', () => {
    const d = createDriveSession([100, 1400], 100);
    const now = new Date(2026, 11, 14, 9, 5, 7);
    const standing = infoDisplayState(d, 100, stations, now);
    expect(standing).toMatchObject({ clock: '09:05:07', nameJa: '千代橋', dist: '', doors: '戸閉', doorsOk: true });
    d.tracker.index = 1;
    d.tracker.phase = 'approach';
    const running = infoDisplayState(d, 900, stations, now);
    expect(running).toMatchObject({ nameJa: '花見坂', nameEn: 'Hanamizaka JY02', dist: '500 m' });
  });
});
