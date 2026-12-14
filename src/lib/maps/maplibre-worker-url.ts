const WORKER_BASE = '/maplibre-gl-worker.mjs';

export function mapLibreWorkerUrl(version: string): string {
  return `${WORKER_BASE}?v=${encodeURIComponent(version)}`;
}