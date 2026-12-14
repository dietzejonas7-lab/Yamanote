import { NeutralToneMapping, PCFShadowMap, PerspectiveCamera, WebGLRenderer } from 'three';

/** Upper bound for devicePixelRatio (target device renders at up to 2x). */
export const MAX_PIXEL_RATIO = 2;

export function clampPixelRatio(dpr: number, max: number = MAX_PIXEL_RATIO): number {
  if (!Number.isFinite(dpr) || dpr <= 0) return 1;
  return Math.min(dpr, max);
}

export interface RendererHandle {
  readonly renderer: WebGLRenderer;
  /** Resizes the drawing buffer to the container and updates the camera aspect. */
  resize(camera: PerspectiveCamera): void;
}

export function createRenderer(container: HTMLElement): RendererHandle {
  const renderer = new WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.toneMapping = NeutralToneMapping;
  // Only the sun casts shadows, and only objects that ask for it (src/render/daylight.ts).
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setPixelRatio(clampPixelRatio(window.devicePixelRatio));
  container.appendChild(renderer.domElement);

  return {
    renderer,
    resize(camera: PerspectiveCamera) {
      const width = Math.max(1, container.clientWidth);
      const height = Math.max(1, container.clientHeight);
      renderer.setPixelRatio(clampPixelRatio(window.devicePixelRatio));
      renderer.setSize(width, height, true);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    },
  };
}
