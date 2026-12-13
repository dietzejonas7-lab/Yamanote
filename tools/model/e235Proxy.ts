/**
 * Placeholder model of one E235 middle car for the model pipeline (phase 2,
 * step 2): the body as its real outer box and the passenger doors as green
 * panels. The real shape follows in step 5.
 *
 * Model axes: origin at the car centre (half way between the coupling
 * planes) on top of rail; +z = front, +x = left in the direction of
 * travel, y = up. Metres.
 */
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, PlaneGeometry, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  BODY_BOTTOM_M,
  BODY_LENGTH_M,
  BODY_WIDTH_M,
  DOOR_CLEAR_WIDTH_M,
  DOOR_HEIGHT_M,
  FLOOR_HEIGHT_M,
  LINE_GREEN,
  ROOF_TOP_M,
  STAINLESS,
  doorCentres,
} from '../../src/sim/e235Body.ts';

/** Door panels sit this far outside the body side (avoids z-fighting). */
const PANEL_OFFSET_M = 0.005;

function bodyGeometry(): BufferGeometry {
  const height = ROOF_TOP_M - BODY_BOTTOM_M;
  const geometry = new BoxGeometry(BODY_WIDTH_M, height, BODY_LENGTH_M);
  geometry.translate(0, BODY_BOTTOM_M + height / 2, 0);
  return geometry;
}

function doorGeometry(): BufferGeometry {
  const panels: BufferGeometry[] = [];
  for (const side of [1, -1]) {
    for (const centre of doorCentres()) {
      const panel = new PlaneGeometry(DOOR_CLEAR_WIDTH_M, DOOR_HEIGHT_M);
      panel.rotateY((side * Math.PI) / 2); // face outwards (±x)
      panel.translate(
        side * (BODY_WIDTH_M / 2 + PANEL_OFFSET_M),
        FLOOR_HEIGHT_M + DOOR_HEIGHT_M / 2,
        BODY_LENGTH_M / 2 - centre,
      );
      panels.push(panel);
    }
  }
  const merged = mergeGeometries(panels);
  if (!merged) throw new Error('door panels could not be merged');
  return merged;
}

export function buildE235Proxy(): Group {
  const stainless = new MeshStandardMaterial({ name: 'stainless', color: STAINLESS, roughness: 0.45 });
  const green = new MeshStandardMaterial({ name: 'line-green', color: LINE_GREEN, roughness: 0.6 });
  const body = new Mesh(bodyGeometry(), stainless);
  body.name = 'body';
  const doors = new Mesh(doorGeometry(), green);
  doors.name = 'doors';
  const car = new Group();
  car.name = 'E235-middle-car-proxy';
  car.add(body, doors);
  return car;
}
