import { loadWeatherMapLazyLayer } from '@/lib/mountain-weather/weather-map-lazy';
import { weatherLegendLayerIsLazy } from '@/lib/maps/objects/weather-legend';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const layer = new URL(request.url).searchParams.get('layer');
  if (!layer || !weatherLegendLayerIsLazy(layer)) {
    return Response.json({ error: 'Unknown layer' }, { status: 400 });
  }
  const result = await loadWeatherMapLazyLayer(layer);
  return Response.json(result);
}
