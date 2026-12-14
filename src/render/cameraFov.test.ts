import { describe, expect, it } from 'vitest';
import { CAB_HFOV_TARGET_DEG, CAB_VFOV_MAX_DEG, CAB_VFOV_MIN_DEG, cabVerticalFov, horizontalFov } from './cameraFov.ts';

describe('cabVerticalFov', () => {
  it('reaches the target horizontal FOV on a moderately wide screen', () => {
    const aspect = 1.3;
    expect(horizontalFov(cabVerticalFov(aspect), aspect)).toBeCloseTo(CAB_HFOV_TARGET_DEG, 6);
  });

  it('caps the vertical FOV in portrait', () => {
    const portrait = 360 / 792;
    expect(cabVerticalFov(portrait)).toBe(CAB_VFOV_MAX_DEG);
    expect(horizontalFov(CAB_VFOV_MAX_DEG, portrait)).toBeGreaterThan(35);
  });

  it('keeps a minimum vertical FOV on very wide landscape screens', () => {
    expect(cabVerticalFov(792 / 360)).toBe(CAB_VFOV_MIN_DEG);
  });

  it('falls back to a square aspect for invalid input', () => {
    expect(cabVerticalFov(0)).toBe(cabVerticalFov(1));
  });
});
