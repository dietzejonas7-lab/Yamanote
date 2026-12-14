/**
 * Coupler and its suspension under the cab front, measured on photo U2
 * (front view, ≈ ±2 cm); the rendering U3 shows the same layout. Front view
 * only: x = lateral (+x = left in the direction of travel, as in the
 * model), y = height above top of rail, metres. Boxes are [x0, y0, x1, y1].
 */

export type Box2 = [number, number, number, number];

/**
 * Tight-lock coupler face: a plate with a raised block on top, a recess with
 * the guide horn in its −x half (the coupler face is not symmetric), a
 * narrow slot either side of the recess and two air ports on the centre
 * line, above and below the recess.
 */
export const COUPLER_FACE: Box2 = [-0.227, 0.696, 0.227, 1.014];
export const COUPLER_FACE_TOP: Box2 = [-0.154, 1.014, 0.181, 1.053];
export const COUPLER_FACE_CHAMFER_M = 0.025;
export const COUPLER_RECESS: Box2 = [-0.17, 0.766, 0.142, 0.961];
export const COUPLER_HORN: Box2 = [-0.155, 0.78, -0.01, 0.955];
export const COUPLER_SLOT_X_M: [number, number] = [0.172, 0.198];
export const COUPLER_SLOT_Y_M: [number, number] = [0.83, 0.965];
export const COUPLER_PORT_X_M = 0.005;
export const COUPLER_PORTS_Y_M: [number, number] = [0.999, 0.745];
export const COUPLER_PORT_RADIUS_M = 0.024;
/** Thin upright lever right beside the face (+x side). */
export const COUPLER_LEVER_X_M = 0.243;
export const COUPLER_LEVER_Y_M: [number, number] = [0.73, 0.86];

/**
 * Carrier under the coupler, hat-shaped in front view: a beam right under
 * the head, a leg down at either end, a foot outwards from each leg.
 */
export const CARRIER = {
  beamHalfWidth: 0.425,
  top: 0.72,
  beamBottom: 0.645,
  legInner: 0.365,
  footHalfWidth: 0.565,
  footTop: 0.615,
  bottom: 0.555,
};

/**
 * Spring hangers above the carrier feet, left and right: a top plate under
 * the underframe, a body narrowing downwards with a slot showing the coil
 * spring, a rod down to the foot. Lateral values are |x|.
 */
export const HANGER = {
  plateX: [0.39, 0.59] as [number, number],
  plateY: [0.86, 0.89] as [number, number],
  bodyTopX: [0.4, 0.58] as [number, number],
  bodyBottomX: [0.44, 0.555] as [number, number],
  bodyBottom: 0.665,
  slotX: 0.49,
  slotWidth: 0.055,
  slotY: [0.72, 0.81] as [number, number],
  coilTurns: 4,
};

/** Stays from the underframe down onto the skirt, T-shaped in front view. */
export const SKIRT_STAY = {
  x: 0.815,
  stemWidth: 0.044,
  capWidth: 0.1,
  capY: [0.86, 0.885] as [number, number],
};
