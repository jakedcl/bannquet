import { loadWeatherMapLazyLayer } from '@/lib/mountain-weather/weather-map-lazy';
import type { WeatherLegendLayerId } from '@/lib/maps/objects/weather';
import { weatherLegendLayerIsLazy } from '@/lib/maps/objects/weather-legend';

export const dynamic = 'force-dynamic';

const LAZY = new Set<string>([
  'alerts',
  'forecast',
  'observations',
  'lsr-snow',
  'air-quality',
  'drought',
  'forecast-zones',
  'spc-outlook',
]);

export async function GET(request: Request) {
  const layer = new URL(request.url).searchParams.get('layer');
  if (!layer || !LAZY.has(layer)) {
    return Response.json({ error: 'Unknown layer' }, { status: 400 });
  }
  if (!weatherLegendLayerIsLazy(layer as WeatherLegendLayerId)) {
    return Response.json({ error: 'Layer is not lazy-loaded' }, { status: 400 });
  }
  const result = await loadWeatherMapLazyLayer(layer as WeatherLegendLayerId);
  return Response.json(result);
}