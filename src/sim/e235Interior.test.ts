import { describe, expect, it } from 'vitest';
import { DOOR_LEAVES_WIDTH_M } from './e235Body.ts';
import { BENCH_CLEARANCE_M, PRIORITY_SEATS, SEAT_WIDTH_M, cabCarSaloon } from './e235Interior.ts';

describe('E235 passenger room of the cab car', () => {
  const room = cabCarSaloon();

  it('has seven-seat benches between the doors, a shorter one by the cab, on both sides', () => {
    const plain = room.benches.filter((b) => !b.priority);
    expect(plain.map((b) => b.seats).sort()).toEqual([4, 4, 7, 7, 7, 7]);
    for (const b of plain) expect(b.u1 - b.u0).toBeCloseTo(b.seats * SEAT_WIDTH_M, 9);
  });

  it('keeps every bench clear of the door openings', () => {
    for (const b of room.benches) {
      for (const d of room.doors) {
        const gap = Math.max(b.u0 - (d + DOOR_LEAVES_WIDTH_M / 2), d - DOOR_LEAVES_WIDTH_M / 2 - b.u1);
        expect(gap).toBeGreaterThanOrEqual(BENCH_CLEARANCE_M - 1e-9);
      }
      expect(b.u0).toBeGreaterThan(room.u0);
      expect(b.u1).toBeLessThan(room.u1);
    }
  });

  it('puts the priority seats and the free space opposite each other at the gangway end', () => {
    const p = room.benches.filter((b) => b.priority);
    expect(p).toHaveLength(1);
    expect(p[0]!.seats).toBe(PRIORITY_SEATS);
    expect(p[0]!.u1).toBeLessThan(room.doors[0]!);
    expect(room.freeSpace.side).toBe(-p[0]!.side);
    expect(room.freeSpace.u1).toBeLessThanOrEqual(room.doors[0]!);
  });
});
