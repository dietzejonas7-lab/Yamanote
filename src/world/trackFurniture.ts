/**
 * Things at the ends of the partial tracks (src/world/trackEnds.ts): a buffer
 * stop (車止め) where a siding ends and a point machine (転てつ機) beside the
 * points of every switch. Built once: only a few.
 */
import { BoxGeometry, CanvasTexture, Group, Mesh, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from 'three';
import type { RouteData } from './routeData.ts';
import { offsetAt, sideTrackPath } from './sideTracks.ts';
import { trackEnds, type TrackEnd } from './trackEnds.ts';
import { GAUGE_M, RAIL_HEIGHT_M } from './trackConstants.ts';
import type { TrackPath } from './trackPath.ts';

// PLACEHOLDER(buffer-stop): look and size of the buffer stop and its sign;
// a beam in yellow and black on two raked frames, a red lamp above.
const BEAM_WIDTH_M = 2.2;
const BEAM_HEIGHT_M = 0.4;
const BEAM_TOP_M = 1.15;
const FRAME_LENGTH_M = 2.2;
// PLACEHOLDER(point-machine): size and place of the point machine.
const MACHINE_SIZE: [number, number, number] = [0.45, 0.35, 1.1];
const MACHINE_OUT_M = 1.75;
const MACHINE_INTO_SWITCH_M = 3;

function stripes(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 32;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#e8c01c';
  ctx.fillRect(0, 0, 128, 32);
  ctx.fillStyle = '#1b1b1b';
  for (let x = -32; x < 160; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 32);
    ctx.lineTo(x + 16, 32);
    ctx.lineTo(x + 32, 0);
    ctx.lineTo(x + 16, 0);
    ctx.fill();
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = RepeatWrapping;
  return t;
}

interface Mats {
  beam: MeshStandardMaterial;
  frame: MeshStandardMaterial;
  lamp: MeshStandardMaterial;
  machine: MeshStandardMaterial;
}

/** Local frame at the end: +z points along the track away from the end, into the siding. */
function placeAt(path: TrackPath, s: number, offset: number, along: 1 | -1, y: number): Group {
  const q = path.sample(s);
  const g = new Group();
  g.position.set(q.x + q.dz * offset, q.y + y, q.z - q.dx * offset);
  g.rotation.y = Math.atan2(q.dx * along, q.dz * along);
  return g;
}

function bufferStop(path: TrackPath, e: TrackEnd, m: Mats): Group {
  const g = placeAt(sideTrackPath(path, e.track), e.s, 0, e.dir, 0);
  // Placed lateral 0 on the side track's own path; position from the side path.
  const beam = new Mesh(new BoxGeometry(BEAM_WIDTH_M, BEAM_HEIGHT_M, 0.3), [m.frame, m.frame, m.frame, m.frame, m.beam, m.beam]);
  beam.position.set(0, BEAM_TOP_M - BEAM_HEIGHT_M / 2, 0);
  g.add(beam);
  for (const x of [-GAUGE_M / 2, GAUGE_M / 2]) {
    // Raked strut from the beam down to the rail behind it.
    const strut = new Mesh(new BoxGeometry(0.12, 0.12, FRAME_LENGTH_M), m.frame);
    const rise = BEAM_TOP_M - BEAM_HEIGHT_M / 2;
    strut.position.set(x, rise / 2, -FRAME_LENGTH_M / 2 + 0.2);
    strut.rotation.x = -Math.atan2(rise, FRAME_LENGTH_M);
    g.add(strut);
    const post = new Mesh(new BoxGeometry(0.14, BEAM_TOP_M, 0.14), m.frame);
    post.position.set(x, BEAM_TOP_M / 2 - RAIL_HEIGHT_M, -0.15);
    g.add(post);
  }
  const lamp = new Mesh(new BoxGeometry(0.3, 0.3, 0.12), m.lamp);
  lamp.position.set(0, BEAM_TOP_M + 0.35, 0);
  const lampPost = new Mesh(new BoxGeometry(0.06, 0.3, 0.06), m.frame);
  lampPost.position.set(0, BEAM_TOP_M + 0.1, 0);
  g.add(lampPost, lamp);
  return g;
}

function pointMachine(path: TrackPath, e: TrackEnd, m: Mats): Mesh {
  const parentAt = (s: number) => (e.parent ? offsetAt(e.parent, s)! : 0);
  const s = e.s + e.dir * MACHINE_INTO_SWITCH_M;
  // Beside the parent track, on the side away from the branch.
  const branch = Math.sign((offsetAt(e.track, e.s + e.dir * 30) ?? e.offset) - e.offset) || 1;
  const lateral = parentAt(s) - branch * MACHINE_OUT_M;
  const q = path.sample(s);
  const box = new Mesh(new BoxGeometry(...MACHINE_SIZE), m.machine);
  box.position.set(q.x + q.dz * lateral, q.y - RAIL_HEIGHT_M + MACHINE_SIZE[1] / 2 - 0.1, q.z - q.dx * lateral);
  box.rotation.y = Math.atan2(q.dx, q.dz);
  return box;
}

export function createTrackFurniture(route: RouteData, path: TrackPath): Group {
  const group = new Group();
  group.name = 'track-furniture';
  const m: Mats = {
    beam: new MeshStandardMaterial({ map: stripes(), roughness: 0.6 }),
    frame: new MeshStandardMaterial({ color: 0x3a3a38, roughness: 0.7, metalness: 0.3 }),
    lamp: new MeshStandardMaterial({ color: 0x400000, emissive: 0xff2010, emissiveIntensity: 1.2 }),
    machine: new MeshStandardMaterial({ color: 0x8a8f8c, roughness: 0.6, metalness: 0.2 }),
  };
  for (const e of trackEnds(route.sideTracks, route.length)) group.add(e.kind === 'buffer' ? bufferStop(path, e, m) : pointMachine(path, e, m));
  return group;
}
