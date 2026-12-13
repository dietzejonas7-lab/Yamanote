/**
 * Field of view of the cab camera for any screen aspect (portrait or
 * landscape). Camera parameters, not real-world sizes: they only decide how
 * much of the 1:1 world fits on screen. Tuned again with the cab in phase 2.
 */
const DEG = Math.PI / 180;

/** Horizontal view we aim for (reached in landscape). */
export const CAB_HFOV_TARGET_DEG = 70;
/** Vertical limits: portrait would otherwise need > 110° to show 70° across. */
export const CAB_VFOV_MIN_DEG = 40;
export const CAB_VFOV_MAX_DEG = 75;

/** Vertical FOV in degrees (Three.js PerspectiveCamera.fov) for width / height. */
export function cabVerticalFov(aspect: number): number {
  const a = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
  const v = 2 * Math.atan(Math.tan((CAB_HFOV_TARGET_DEG * DEG) / 2) / a) / DEG;
  return Math.min(CAB_VFOV_MAX_DEG, Math.max(CAB_VFOV_MIN_DEG, v));
}

export function horizontalFov(verticalDeg: number, aspect: number): number {
  return (2 * Math.atan(Math.tan((verticalDeg * DEG) / 2) * aspect)) / DEG;
}
