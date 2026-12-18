import { describe, expect, it } from 'vitest';
import { DOOR_LEAVES_WIDTH_M } from './e235Body.ts';
import { BENCH_CLEARANCE_M, PRIORITY_SEATS, SEAT, SEAT_WIDTH_M, WALL_X_M, type SaloonLayout, cabCarSaloon, middleCarSaloon } from './e235Interior.ts';

function expectClearOfDoors(room: SaloonLayout): void {
  for (const b of room.benches) {
    for (const d of room.doors) {
      const gap = Math.max(b.u0 - (d + DOOR_LEAVES_WIDTH_M / 2), d - DOOR_LEAVES_WIDTH_M / 2 - b.u1);
      expect(gap).toBeGreaterThanOrEqual(BENCH_CLEARANCE_M - 1e-9);
    }
    expect(b.u0).toBeGreaterThan(room.u0);
    expect(b.u1).toBeLessThan(room.u1);
    expect(b.u1 - b.u0).toBeCloseTo(b.seats * SEAT_WIDTH_M, 9);
  }
}

describe('E235 passenger room of the cab car', () => {
  const room = cabCarSaloon();

  it('has seven-seat benches between the doors, a shorter one by the cab, on both sides', () => {
    const plain = room.benches.filter((b) => !b.priority);
    expect(plain.map((b) => b.seats).sort()).toEqual([4, 4, 7, 7, 7, 7]);
    expect(room.front).toBe('cab');
  });

  it('keeps every bench clear of the door openings', () => expectClearOfDoors(room));

  it('puts the priority seats and the free space opposite each other at the gangway end', () => {
    const p = room.benches.filter((b) => b.priority);
    expect(p).toHaveLength(1);
    expect(p[0]!.seats).toBe(PRIORITY_SEATS);
    expect(p[0]!.u1).toBeLessThan(room.doors[0]!);
    expect(room.freeSpace!.side).toBe(-p[0]!.side);
    expect(room.freeSpace!.u1).toBeLessThanOrEqual(room.doors[0]!);
    expect(room.priorityFloor.x1).toBeCloseTo(p[0]!.side * (WALL_X_M - SEAT.depth), 9);
  });

  it('mirrors priority seats, free space and stripes for the second cab car', () => {
    const m = cabCarSaloon(true);
    expect(m.benches.find((b) => b.priority)!.side).toBe(-1);
    expect(m.freeSpace!.side).toBe(1);
    expect(m.priorityFloor.x0).toBeCloseTo(-room.priorityFloor.x1, 9);
    expect(m.priorityFloor.x1).toBeCloseTo(-room.priorityFloor.x0, 9);
  });
});

describe('E235 passenger room of a middle car', () => {
  const room = middleCarSaloon();

  it('has seven-seat benches between the doors and three-seat benches at both ends', () => {
    expect(room.benches.map((b) => b.seats).sort()).toEqual([3, 3, 3, 3, 7, 7, 7, 7, 7, 7]);
    expect(room.front).toBe('gangway');
    expect(room.freeSpace).toBeUndefined();
  });

  it('keeps every bench clear of the door openings', () => expectClearOfDoors(room));

  it('has priority seats on both sides at the rear end with the striped floor between them', () => {
    const p = room.benches.filter((b) => b.priority);
    expect(p.map((b) => b.side).sort()).toEqual([-1, 1]);
    for (const b of p) expect(b.u1).toBeLessThan(room.doors[0]!);
    expect(room.priorityFloor.u1).toBeLessThanOrEqual(room.doors[0]!);
    expect(room.priorityFloor.x0).toBeCloseTo(-room.priorityFloor.x1, 9);
  });
});
