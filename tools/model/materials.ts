/**
 * Materials of the train models: plain colours, no textures
 * ("detailreich in der Form, schlicht im Material").
 */
import { MeshStandardMaterial } from 'three';
import { LINE_GREEN, STAINLESS } from '../../src/sim/e235Body.ts';

export type MaterialName =
  | 'stainless'
  | 'roof'
  | 'green'
  | 'black'
  | 'glass'
  | 'rubber'
  | 'underfloor'
  | 'bogie'
  | 'wheel'
  | 'coupler'
  | 'equipment'
  | 'lamp'
  | 'led'
  | 'tailLamp'
  | 'cabMark'
  | 'interior'
  | 'interiorDark'
  | 'cabFloor'
  | 'screen'
  | 'seat'
  | 'yellow'
  | 'red'
  | 'desk'
  | 'window'
  | 'saloonWall'
  | 'saloonDoor'
  | 'saloonEnd'
  | 'saloonFloor'
  | 'saloonCeiling'
  | 'saloonLight'
  | 'cushion'
  | 'seatBack'
  | 'priorityCushion'
  | 'priorityBack'
  | 'partition'
  | 'pole'
  | 'rack'
  | 'strap'
  | 'pink'
  | 'nexWhite'
  | 'nexRed'
  | 'nexDark'
  | 'nexGrey'
  | 'nexPanel'
  | 'nexCoupler'
  | 'nexHousing'
  | 'nexReflector'
  | 'nexUnder'
  | 'nexUnderLight'
  | 'nexBogie'
  | 'nexWindow'
  | 'nexSeat'
  | 'nexSeatBase'
  | 'nexHeadrest'
  | 'nexCabinWall'
  | 'nexWood'
  | 'nexCabinFloor'
  | 'nexCarpet'
  | 'nexCeiling'
  | 'nexCeilingLight'
  | 'nexRack'
  | 'nexPartition';

function standard(name: string, color: number, roughness: number, metalness = 0): MeshStandardMaterial {
  return new MeshStandardMaterial({ name, color, roughness, metalness });
}

/** The room's own lighting, as a faint glow of the surfaces it falls on. */
function lit(m: MeshStandardMaterial, glow: number): MeshStandardMaterial {
  m.emissive.setHex(glow);
  return m;
}

/** See-through material (alpha blended); casts no shadow in the game (src/render/scene.ts). */
function clear(name: string, color: number, roughness: number, opacity: number): MeshStandardMaterial {
  return new MeshStandardMaterial({ name, color, roughness, transparent: true, opacity, depthWrite: false });
}

/** One material object per name, shared by all meshes of one model. */
export function createMaterials(): Record<MaterialName, MeshStandardMaterial> {
  // PLACEHOLDER(e235-colors): all colours except the line green.
  const lamp = standard('lamp', 0x6a6d70, 0.25);
  // Head and tail lamps are stored unlit; the game lights the ones at each end (src/train/endLights.ts).
  const tailLamp = standard('tailLamp', 0x3a1012, 0.25);
  const cabMark = standard('cabMark', 0xf2efe6, 0.2);
  // Ceiling light strips of the passenger room (LED lighting, Impress Travel Watch).
  const light = standard('saloonLight', 0xf4f6f2, 0.4);
  light.emissive.setHex(0xe8ecea);
  cabMark.emissive.setHex(0xfff2d8);
  return {
    stainless: standard('stainless', STAINLESS, 0.45),
    roof: standard('roof', 0x8f9396, 0.8),
    green: standard('green', LINE_GREEN, 0.45),
    black: standard('black', 0x141618, 0.45),
    glass: standard('glass', 0x222c34, 0.1),
    rubber: standard('rubber', 0x232426, 0.9),
    underfloor: standard('underfloor', 0x3b3e42, 0.75),
    bogie: standard('bogie', 0x2b2d30, 0.7),
    wheel: standard('wheel', 0x5c5e61, 0.5),
    // Coupler face: bare, slightly warm steel (photo U2).
    coupler: standard('coupler', 0x8a8079, 0.55),
    equipment: standard('equipment', 0xd4d7d9, 0.6),
    lamp,
    tailLamp,
    // Lit white marks on the cab desk (controller scale).
    cabMark,
    led: standard('led', 0x0b0c0d, 0.15),
    // PLACEHOLDER(e235-cab): cab colours after the TF3 mod screenshots.
    interior: standard('interior', 0xb3b8bc, 0.7),
    interiorDark: standard('interiorDark', 0x4d5156, 0.7),
    cabFloor: standard('cabFloor', 0x676b70, 0.9),
    screen: standard('screen', 0x0e1a24, 0.5),
    seat: standard('seat', 0x2e3c94, 0.85),
    yellow: standard('yellow', 0xd8b31f, 0.8),
    red: standard('red', 0xc0262b, 0.5),
    desk: standard('desk', 0x85898e, 0.7),
    // Passenger windows of cars with a modelled room: tinted, see-through.
    window: clear('window', 0x1d2a2e, 0.05, 0.4),
    // PLACEHOLDER(e235-interior): passenger room colours after the TF3 mod.
    saloonWall: lit(standard('saloonWall', 0xe3e5e2, 0.75), 0x2c2d2c),
    saloonDoor: standard('saloonDoor', 0xd9dcda, 0.6),
    saloonEnd: standard('saloonEnd', 0xa4a9ad, 0.6),
    saloonFloor: lit(standard('saloonFloor', 0xc8c5cd, 0.85), 0x262529),
    saloonCeiling: lit(standard('saloonCeiling', 0xc3c6c8, 0.8), 0x6a6c6e),
    saloonLight: light,
    cushion: standard('cushion', 0x4a5068, 0.95),
    seatBack: standard('seatBack', 0x5aae32, 0.9),
    priorityCushion: standard('priorityCushion', 0x34383d, 0.95),
    priorityBack: standard('priorityBack', 0x7e2236, 0.9),
    // Seat-end partitions are translucent on the real car (Wikipedia (ja)).
    partition: clear('partition', 0xdfe5e6, 0.4, 0.7),
    pole: standard('pole', 0xb9bec3, 0.3, 0.3),
    rack: standard('rack', 0x9a9fa4, 0.5, 0.2),
    strap: standard('strap', 0x868b90, 0.6),
    pink: standard('pink', 0xe0559a, 0.8),
    // PLACEHOLDER(e259-colors): E259 paint, after the colour names (ja): white, carmine roof.
    nexWhite: standard('nexWhite', 0xeef0ef, 0.35),
    nexRed: standard('nexRed', 0xd0263f, 0.45),
    // Dark navy of the cab canopy (2023 colours, photos and the mod screenshots).
    nexDark: standard('nexDark', 0x29303c, 0.25),
    // Light warm grey of the end fields and the cab shoulder (2023 colours, mod screenshots).
    nexGrey: standard('nexGrey', 0xc9c8c0, 0.4),
    // Front panel of the E259, darker than the body stainless as on the mod screenshots. PLACEHOLDER(e259-colors).
    nexPanel: standard('nexPanel', 0x979ca1, 0.3),
    nexCoupler: standard('nexCoupler', 0x45484b, 0.6),
    // Headlight housings and lamp bezels: dark, slightly glossy grey (mod screenshots).
    nexHousing: standard('nexHousing', 0x303336, 0.3),
    // Reflector bowls of the headlights: polished, they show bright in the mod screenshots.
    nexReflector: standard('nexReflector', 0xc8cdd2, 0.2),
    // Underfloor equipment brown, louvres lighter, bogie frames near black (the user's mod screenshots).
    nexUnder: standard('nexUnder', 0x5f4d40, 0.8),
    nexUnderLight: standard('nexUnderLight', 0x8a7363, 0.7),
    nexBogie: standard('nexBogie', 0x262523, 0.7),
    // Passenger windows: lightly tinted, the room behind shows (mod screenshots). PLACEHOLDER(e259-colors): tint ≈.
    nexWindow: clear('nexWindow', 0x1a2126, 0.05, 0.45),
    // Passenger room (ja: black seats with red head-rest covers; Green car walls in wood grain).
    // Unlit colours (tools/model/parts.ts), so a little darker than the real surfaces.
    nexSeat: standard('nexSeat', 0x2b2c31, 0.9),
    nexSeatBase: standard('nexSeatBase', 0x4a4d52, 0.6),
    nexHeadrest: standard('nexHeadrest', 0xc0202c, 0.9),
    nexCabinWall: standard('nexCabinWall', 0xc9cbc8, 0.7),
    nexWood: standard('nexWood', 0x80634a, 0.7),
    nexCabinFloor: standard('nexCabinFloor', 0x85878a, 0.9),
    nexCarpet: standard('nexCarpet', 0x5b4d48, 0.95),
    nexCeiling: standard('nexCeiling', 0xd4d6d3, 0.7),
    nexCeilingLight: standard('nexCeilingLight', 0xf4f4ee, 0.5),
    nexRack: standard('nexRack', 0xa7abae, 0.5),
    nexPartition: standard('nexPartition', 0x5d6a70, 0.3),
  };
}
