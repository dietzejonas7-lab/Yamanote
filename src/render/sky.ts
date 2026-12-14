/**
 * Sky dome: a gradient from a hazy horizon to a blue zenith with a soft glow
 * round the sun. Drawn behind everything, centred on the camera every frame;
 * the horizon colour is also the fog colour, so the far end of the streamed
 * world fades into it.
 */
import { BackSide, Color, Mesh, ShaderMaterial, SphereGeometry, Vector3 } from 'three';

const vertexShader = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize((modelMatrix * vec4(position, 0.0)).xyz);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position.z = gl_Position.w; // on the far plane
}`;

const fragmentShader = /* glsl */ `
uniform vec3 zenith;
uniform vec3 horizon;
uniform vec3 sunColour;
uniform vec3 sunDir;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float h = max(d.y, 0.0);
  vec3 c = mix(horizon, zenith, pow(h, 0.45));
  float s = max(dot(d, sunDir), 0.0);
  c += sunColour * (0.25 * pow(s, 12.0) + 0.6 * pow(s, 300.0) + 4.0 * pow(s, 4000.0));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

export interface Sky {
  readonly mesh: Mesh;
  /** Keeps the dome round the camera. */
  follow(cameraPosition: Vector3): void;
}

export function createSky(zenith: number, horizon: number, sunColour: number, sunDir: Vector3): Sky {
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      zenith: { value: new Color(zenith) },
      horizon: { value: new Color(horizon) },
      sunColour: { value: new Color(sunColour) },
      sunDir: { value: sunDir.clone().normalize() },
    },
    side: BackSide,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const mesh = new Mesh(new SphereGeometry(1000, 32, 16), material);
  mesh.name = 'sky';
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return {
    mesh,
    follow(p) {
      mesh.position.copy(p);
    },
  };
}
