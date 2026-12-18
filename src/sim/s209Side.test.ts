import { describe, expect, it } from 'vitest';
import { S209_BODY_LENGTH_M, S209_DOOR_LEAVES_WIDTH_M, S209_DOOR_PITCH_M, S209_WINDOW_WIDTH_M } from './s209.ts';
import { s209CabSide, s209MiddleSide, type S209Side } from './s209Side.ts';

/** Every opening as [u0, u1], sorted: doors, windows and the crew door must not touch. */
function spans(side: S209Side): [number, number][] {
  const h = S209_DOOR_LEAVES_WIDTH_M / 2;
  const all: [number, number][] = [...side.doors.map((u): [number, number] => [u - h, u + h]), ...side.windows.map((w): [number, number] => [w.u0, w.u1])];
  if (side.crewDoor) all.push(side.crewDoor);
  return all.sort((a, b) => a[0] - b[0]);
}

describe('209-500 side layout', () => {
  it('spaces the middle-car doors evenly and centres the car between its ends', () => {
    const side = s209MiddleSide();
    expect(side.doors).toHaveLength(4);
    for (let i = 1; i < 4; i++) expect(side.doors[i]! - side.doors[i - 1]!).toBeCloseTo(S209_DOOR_PITCH_M, 9);
    expect(side.doors[0]! + side.doors[3]!).toBeCloseTo(S209_BODY_LENGTH_M, 9);
    expect(side.windows).toHaveLength(5);
    expect(side.windows[1]!.u1 - side.windows[1]!.u0).toBeCloseTo(S209_WINDOW_WIDTH_M, 9);
    expect(side.display).toBeCloseTo(S209_BODY_LENGTH_M / 2, 9);
  });

  it('keeps every opening apart and inside the body', () => {
    for (const side of [s209MiddleSide(), s209CabSide()]) {
      const s = spans(side);
      expect(s[0]![0]).toBeGreaterThan(0);
      expect(s.at(-1)![1]).toBeLessThan(S209_BODY_LENGTH_M);
      for (let i = 1; i < s.length; i++) expect(s[i]![0] - s[i - 1]![1]).toBeGreaterThan(0.1);
    }
  });

  it('gives the cab car a shorter bay before the cab, a crew door and no window at the cab end', () => {
    const side = s209CabSide();
    expect(side.doors[3]! - side.doors[2]!).toBeLessThan(S209_DOOR_PITCH_M - 0.3);
    expect(side.windows).toHaveLength(4);
    expect(side.windows.every((w) => w.u1 < side.doors[3]!)).toBe(true);
    expect(side.crewDoor![0]).toBeGreaterThan(side.doors[3]! + S209_DOOR_LEAVES_WIDTH_M / 2);
  });
});
