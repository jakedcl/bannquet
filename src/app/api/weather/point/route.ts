import { NextResponse } from 'next/server';
import { loadBriefPointForecast, MarineGridForecastUnsupported } from '@/lib/weather-point-brief';

function parseCoord(raw: string | null): number | null {
  if (raw == null || raw === '') return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const lat = parseCoord(params.get('lat'));
  const lon = parseCoord(params.get('lon'));
  if (lat == null || lon == null || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return NextResponse.json({ error: 'Invalid lat or lon' }, { status: 400 });
  }

  try {
    const forecast = await loadBriefPointForecast(lat, lon);
    const response = NextResponse.json({ ok: true, forecast });
    response.headers.set('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=1800');
    return response;
  } catch (err) {
    if (err instanceof MarineGridForecastUnsupported) {
      return NextResponse.json({
        ok: false,
        reason: 'marine_unsupported',
        error: 'NWS does not publish a land grid forecast for this marine grid point.',
      });
    }
    const message = err instanceof Error ? err.message : 'Forecast unavailable';
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}