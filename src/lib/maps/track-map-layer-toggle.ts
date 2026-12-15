/**
 * Fire-and-forget layer toggle events for later aggregation from Vercel runtime logs ($0; no DB, no paid analytics).
 */
export function trackMapLayerToggle(mapId: string, layerId: string, on: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    const body = JSON.stringify({ mapId, layerId, on, t: Date.now() });
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: 'application/json' });
      navigator.sendBeacon('/api/analytics/map-layer', blob);
      return;
    }
    void fetch('/api/analytics/map-layer', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
      keepalive: true,
    });
  } catch {
    /* optional telemetry */
  }
}