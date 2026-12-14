import { getVersion, setWorkerUrl } from 'maplibre-gl';
import { mapLibreWorkerUrl as workerUrlForVersion } from './maplibre-worker-url';

/**
 * Turbopack rewrites `import.meta.url`, so MapLibre's default worker lookup can fetch HTML instead of the worker.
 * We serve a copy from `public/` (synced in postinstall/prebuild). The `?v=` query must stay in sync with
 * `getVersion()` so browsers do not keep an old worker after a library upgrade (Sentry BANNQUET-3).
 */
export function mapLibreWorkerUrl(): string {
  return workerUrlForVersion(getVersion());
}

let configured = false;

/** Call once before any `Map` is constructed (safe to call repeatedly). */
export function configureMapLibreWorker(): void {
  if (configured || typeof window === 'undefined') return;
  setWorkerUrl(mapLibreWorkerUrl());
  configured = true;
}

configureMapLibreWorker();