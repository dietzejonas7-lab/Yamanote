/**
 * Exports a Three.js object as binary glTF (.glb) in Node, with the
 * GLTFExporter that ships with three (no extra dependency).
 */
import type { Object3D } from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

/**
 * Node has Blob but no FileReader, which GLTFExporter uses to assemble the
 * binary file. Only the two calls the exporter makes are provided.
 */
class BlobReader {
  result: ArrayBuffer | string | null = null;
  onloadend: (() => void) | null = null;

  readAsArrayBuffer(blob: Blob): void {
    void blob.arrayBuffer().then((buffer) => {
      this.result = buffer;
      this.onloadend?.();
    });
  }

  readAsDataURL(blob: Blob): void {
    void blob.arrayBuffer().then((buffer) => {
      const type = blob.type || 'application/octet-stream';
      this.result = `data:${type};base64,${Buffer.from(buffer).toString('base64')}`;
      this.onloadend?.();
    });
  }
}

function ensureFileReader(): void {
  const g = globalThis as { FileReader?: unknown };
  g.FileReader ??= BlobReader;
}

export async function exportGlb(object: Object3D): Promise<Uint8Array> {
  ensureFileReader();
  const result = await new GLTFExporter().parseAsync(object, { binary: true });
  if (!(result instanceof ArrayBuffer)) throw new Error('GLTFExporter returned JSON instead of GLB');
  return new Uint8Array(result);
}
