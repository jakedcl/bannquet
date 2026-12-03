import { NextResponse } from 'next/server';
import { loadWeatherExtremes } from '@/lib/weather-extremes';

export async function GET(request: Request) {
  const report = await loadWeatherExtremes();
  const headlineOnly = new URL(request.url).searchParams.get('headline') === '1';

  const response = NextResponse.json(report.success ? {
    success: true,
    stats: report.stats,
    ...(headlineOnly ? {} : {
      stations: report.stations,
      missing: report.missing,
      notReporting: report.notReporting,
      unavailable: report.unavailable,
      attempted: report.attempted,
      succeeded: report.succeeded,
      failed: report.failed,
    }),
  } : {
    success: false,
    error: report.error,
    attempted: report.attempted,
    failed: report.failed,
  }, { status: report.error === 'Failed to fetch weather data' ? 500 : 200 });

  if (report.success) {
    response.headers.set('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
  }
  return response;
}
