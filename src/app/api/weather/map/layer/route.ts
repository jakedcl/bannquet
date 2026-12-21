import { loadWeatherMapLazyLayer } from '@/lib/mountain-weather/weather-map-lazy';
import { weatherLegendLayerIsLazy } from '@/lib/maps/objects/weather-legend';
import { WPC_WSSI_OVERALL_LAYER_ID, type WpcWssiPeriod } from '@/lib/maps/wpc-wssi';

export const dynamic = 'force-dynamic';

function parseWssiPeriod(raw: string | null): WpcWssiPeriod | undefined {
  if (!raw) return undefined;
  return raw in WPC_WSSI_OVERALL_LAYER_ID ? (raw as WpcWssiPeriod) : undefined;
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const layer = params.get('layer');
  if (!layer || !weatherLegendLayerIsLazy(layer)) {
    return Response.json({ error: 'Unknown layer' }, { status: 400 });
  }
  const wssiPeriod = parseWssiPeriod(params.get('wssiPeriod'));
  if (params.get('wssiPeriod') && layer === 'winter-storm-impacts' && !wssiPeriod) {
    return Response.json({ error: 'Invalid wssiPeriod' }, { status: 400 });
  }
  const result = await loadWeatherMapLazyLayer(layer, { wssiPeriod });
  return Response.json(result);
}
