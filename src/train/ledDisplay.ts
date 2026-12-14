/**
 * The LED display at one cab end of the train, and its head and tail lamps.
 * The display hangs on the `led_display` node of both LOD levels of the cab
 * car (one canvas texture for both); it redraws only when its content changes.
 */
import { CanvasTexture, Mesh, MeshBasicMaterial, MeshStandardMaterial, type Object3D, PlaneGeometry, SRGBColorSpace } from 'three';
import { LED_DISPLAY_NODE } from '../sim/e235Front.ts';
import { type LedContent, ledKey } from '../sim/e235Led.ts';
import { createLedPainter } from './ledMatrix.ts';

export interface EndDisplay {
  readonly canvas: HTMLCanvasElement;
  show(content: LedContent): void;
}

export function createEndDisplay(levels: readonly Object3D[]): EndDisplay {
  const painter = createLedPainter();
  const texture = new CanvasTexture(painter.canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  const material = new MeshBasicMaterial({ map: texture, toneMapped: false });
  let geometry: PlaneGeometry | null = null;
  for (const level of levels) {
    const anchor = level.getObjectByName(LED_DISPLAY_NODE);
    if (!anchor) continue;
    geometry ??= new PlaneGeometry(anchor.userData.width as number, anchor.userData.height as number);
    const mesh = new Mesh(geometry, material);
    mesh.name = 'ledDisplay';
    anchor.add(mesh);
  }
  let key = '';
  return {
    canvas: painter.canvas,
    show(content) {
      const k = ledKey(content);
      if (k === key) return;
      key = k;
      painter.paint(content);
      texture.needsUpdate = true;
    },
  };
}

/**
 * Lamps as seen at each end: white headlights at the lead end, red tail
 * lamps at the rear. The models store them unlit (material names 'lamp' and
 * 'tailLamp', tools/model/materials.ts).
 * PLACEHOLDER(e235-lamp-colours): colours and brightness not measured.
 */
const lit = {
  lamp: new MeshBasicMaterial({ name: 'lampLit', color: 0xfff6e2, toneMapped: false }),
  tailLamp: new MeshBasicMaterial({ name: 'tailLampLit', color: 0xff2610, toneMapped: false }),
};

export function lightEnd(levels: readonly Object3D[], end: 'head' | 'tail'): void {
  const name = end === 'head' ? 'lamp' : 'tailLamp';
  for (const level of levels) {
    level.traverse((o) => {
      if (o instanceof Mesh && (o.material as MeshStandardMaterial).name === name) o.material = lit[name];
    });
  }
}
