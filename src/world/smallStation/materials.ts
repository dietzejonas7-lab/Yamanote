/**
 * Small station kit: materials. Surface layers on the platform top (edge
 * stones, tactile strip, asphalt) lie flat on the body and win the depth test
 * by polygon offset.
 */
import { DoubleSide, MeshDepthMaterial, MeshStandardMaterial, RGBADepthPacking, type Texture } from 'three';
import { asphaltTexture, copingTexture, meshTexture, roofTexture, tactileTexture } from './textures.ts';

export interface SmallStationMaterials {
  body: MeshStandardMaterial;
  coping: MeshStandardMaterial;
  copingTop: MeshStandardMaterial;
  tactile: MeshStandardMaterial;
  band: MeshStandardMaterial;
  asphalt: MeshStandardMaterial;
  fence: MeshStandardMaterial;
  fenceMesh: MeshStandardMaterial;
  /** Shadow of the chain-link mesh: only its wires. */
  fenceMeshDepth: MeshDepthMaterial;
  black: MeshStandardMaterial;
  frame: MeshStandardMaterial;
  roof: MeshStandardMaterial;
  gutter: MeshStandardMaterial;
  lamp: MeshStandardMaterial;
}

function layer(colour: number, map?: Texture): MeshStandardMaterial {
  return new MeshStandardMaterial({ color: colour, map, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
}

export function createSmallStationMaterials(): SmallStationMaterials {
  const wires = meshTexture();
  return {
    body: new MeshStandardMaterial({ color: 0x9c978d, roughness: 0.95 }),
    coping: new MeshStandardMaterial({ color: 0xc4c1b8, roughness: 0.9 }),
    copingTop: layer(0xffffff, copingTexture()),
    tactile: layer(0xffffff, tactileTexture()),
    band: layer(0xb3b0a7),
    asphalt: layer(0xffffff, asphaltTexture()),
    fence: new MeshStandardMaterial({ color: 0x5b8a62, roughness: 0.7 }),
    fenceMesh: new MeshStandardMaterial({ color: 0x8fb592, map: wires, alphaTest: 0.4, side: DoubleSide, roughness: 0.7 }),
    fenceMeshDepth: new MeshDepthMaterial({ depthPacking: RGBADepthPacking, map: wires, alphaTest: 0.4 }),
    black: new MeshStandardMaterial({ color: 0x1e1f20, roughness: 0.6 }),
    frame: new MeshStandardMaterial({ color: 0xe2dbd0, roughness: 0.7 }),
    roof: new MeshStandardMaterial({ color: 0xffffff, map: roofTexture(), roughness: 0.7, side: DoubleSide }),
    gutter: new MeshStandardMaterial({ color: 0x7a7d7f, roughness: 0.6 }),
    lamp: new MeshStandardMaterial({ color: 0xfff6e0, emissive: 0xfff1d0, emissiveIntensity: 0.9 }),
  };
}
