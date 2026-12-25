/**
 * One material for all buildings of the city: a standard material whose
 * walls get their windows drawn in the shader from the facade attributes
 * (src/world/city/meshWriter.ts): windows, balcony railings with the dark
 * recess behind, shop fronts with sign bands. The patterns are box-filtered
 * per pixel, so they fade to their average colour in the distance instead of
 * shimmering. No textures, one draw call per chunk.
 */
import { Color, MeshStandardMaterial } from 'three';

// PLACEHOLDER(city-buildings): glass, shop and sign colours chosen by eye.
/** Glass colours (facade attribute aFacade2.w, low three bits). */
export const GLASS_COLOURS = [0x2f3a46, 0x34423f, 0x3e5470, 0x3a3d42, 0x6c8299, 0x4a4137, 0x23272c, 0x7d96ad];
/** Hazy sky mirrored in the glass at grazing angles. */
const SKY_TINT = 0xb9c9d8;

const vertexHead = /* glsl */ `
attribute vec4 aWall;
attribute vec4 aFacade;
attribute vec4 aFacade2;
varying vec4 vWall;
varying vec4 vFacade;
varying vec4 vFacade2;`;

const fragmentHead = /* glsl */ `
varying vec4 vWall;
varying vec4 vFacade;
varying vec4 vFacade2;
uniform vec3 glassColours[8];
uniform vec3 skyTint;
float facadeGlass = 0.0;
// Share of [x - w/2, x + w/2] covered by the pulses [a, b] + k (box filter of a periodic pulse).
float pulseInt(float x, float a, float b) { return floor(x) * (b - a) + clamp(fract(x) - a, 0.0, b - a); }
float pulseAA(float x, float a, float b, float w) { return (pulseInt(x + 0.5 * w, a, b) - pulseInt(x - 0.5 * w, a, b)) / w; }
float above(float edge, float x, float w) { return clamp((x - edge) / w + 0.5, 0.0, 1.0); }
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec3 signColour(float h) {
  if (h < 0.2) return vec3(0.55, 0.04, 0.03);
  if (h < 0.4) return vec3(0.82, 0.82, 0.78);
  if (h < 0.55) return vec3(0.03, 0.08, 0.28);
  if (h < 0.7) return vec3(0.85, 0.55, 0.04);
  if (h < 0.82) return vec3(0.04, 0.25, 0.09);
  if (h < 0.92) return vec3(0.75, 0.2, 0.02);
  return vec3(0.03);
}`;

const facadeCode = /* glsl */ `
if (vFacade.x > 0.0) {
  float floorH = vFacade.x;
  float bay = vFacade.y;
  float groundH = vFacade2.x;
  float topH = vFacade2.y;
  float style = vFacade2.w;
  float balcony = mod(floor(style / 8.0 + 0.01), 2.0);
  float shop = mod(floor(style / 16.0 + 0.01), 2.0);
  float u = vWall.x;
  float v = vWall.y;
  float uMax = vWall.z;
  // Rounded: an interpolated varying is not exactly constant, and the hash would turn that into noise.
  float seed = floor(vWall.w + 0.5);
  vec2 cell = vec2(u / bay, (v - groundH) / floorH);
  vec2 fw = max(fwidth(cell), vec2(1e-4));
  float fu = max(fwidth(u), 1e-4);
  float fv = max(fwidth(v), 1e-4);
  float a = 0.5 - 0.5 * vFacade.z / bay;
  float wx = pulseAA(cell.x, a, 1.0 - a, fw.x);
  float wy = pulseAA(cell.y, vFacade2.z / floorH, (vFacade2.z + vFacade.w) / floorH, fw.y);
  float inBays = above(0.0, u, fu) * above(u, uMax, fu);
  float zone = inBays * above(groundH, v, fv) * above(v, topH, fv);
  float win = wx * wy * zone;
  vec3 wallCol = diffuseColor.rgb;
  if (balcony > 0.5) {
    // Railing panel from the floor up, the slab edge at the top, the shaded recess between.
    float rail = pulseAA(cell.y, 0.0, min(1.15 / floorH, 0.6), fw.y);
    float slab = pulseAA(cell.y, 1.0 - 0.22 / floorH, 1.0, fw.y);
    float recess = clamp(1.0 - rail - slab, 0.0, 1.0) * zone;
    wallCol = mix(wallCol, wallCol * 0.38, recess);
    win *= 1.0 - rail;
  }
  vec2 id = floor(cell);
  // Window-to-window differences (blinds, curtains) fade out once a window is only a few pixels big.
  float detail = clamp(1.6 - 2.5 * max(fw.x, fw.y), 0.0, 1.0);
  float h = mix(0.5, hash12(id + vec2(seed * 0.37, seed * 0.11)), detail);
  vec3 glass = glassColours[int(mod(style, 8.0) + 0.01)] * (0.65 + 0.7 * h);
  glass = mix(glass, vec3(0.6, 0.56, 0.48), step(0.87, h) * 0.6 * detail);
  float fres = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 3.0);
  glass = mix(glass, skyTint, 0.12 + 0.45 * fres);
  vec3 col = mix(wallCol, glass, win);
  facadeGlass = win;
  if (shop > 0.5) {
    float g = 1.0 - above(groundH, v, fv);
    float sx = u / 3.0;
    float sw = pulseAA(sx, 0.05, 0.95, max(fwidth(sx), 1e-4)) * above(0.12, v, fv) * (1.0 - above(groundH - 1.1, v, fv)) * inBays;
    float band = above(groundH - 1.0, v, fv) * (1.0 - above(groundH - 0.2, v, fv)) * g;
    vec3 sign = signColour(hash12(vec2(floor(u / 6.0), seed)));
    col = mix(col, sign, band * inBays);
    vec3 inside = mix(vec3(0.16, 0.15, 0.13), vec3(0.7, 0.66, 0.57), hash12(vec2(floor(sx), seed + 3.0)));
    inside = mix(inside, skyTint, 0.15 + 0.4 * fres);
    col = mix(col, inside, sw * g);
    facadeGlass = max(facadeGlass, sw * g);
  }
  diffuseColor.rgb = col;
}`;

export function createFacadeMaterial(): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0 });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.glassColours = { value: GLASS_COLOURS.map((c) => new Color(c)) };
    shader.uniforms.skyTint = { value: new Color(SKY_TINT) };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${vertexHead}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWall = aWall; vFacade = aFacade; vFacade2 = aFacade2;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${fragmentHead}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${facadeCode}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.2, facadeGlass);');
  };
  m.customProgramCacheKey = () => 'city-facade-1';
  return m;
}
