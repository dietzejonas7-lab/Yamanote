/** Serves the production build (dist/) for the headless screenshot tools. */
import { preview } from 'vite';

export interface PreviewServer {
  /** e.g. http://localhost:4173/Yamanote/ */
  baseUrl: string;
  close(): Promise<void>;
}

export async function startPreview(): Promise<PreviewServer> {
  const server = await preview({ preview: { port: 4173, strictPort: false }, logLevel: 'warn' });
  const baseUrl = server.resolvedUrls?.local[0];
  if (!baseUrl) throw new Error('vite preview did not report a URL (did you run npm run build?)');
  return { baseUrl, close: () => server.close() };
}
