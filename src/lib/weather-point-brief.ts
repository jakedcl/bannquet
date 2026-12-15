import { nwsApiFetch } from '@/lib/nws-api-fetch';

export type BriefPointForecast = {
  lat: number;
  lon: number;
  periodName: string;
  temperature: number;
  shortForecast: string;
  windSpeed: string | null;
  windDirection: string | null;
};

type PointsBody = {
  properties?: { forecastHourly?: string; forecast?: string };
};

export class MarineGridForecastUnsupported extends Error {
  constructor() {
    super('NWS grid forecast is not published for this marine grid point');
    this.name = 'MarineGridForecastUnsupported';
  }
}

type HourlyBody = {
  properties?: {
    periods?: Array<{
      name?: string;
      temperature?: number;
      shortForecast?: string;
      windSpeed?: string;
      windDirection?: string;
    }>;
  };
};

type HourlyPeriod = NonNullable<NonNullable<HourlyBody['properties']>['periods']>[number];

async function readHourlyPeriod(hourlyUrl: string): Promise<HourlyPeriod> {
  const hourlyRes = await nwsApiFetch(hourlyUrl);
  if (!hourlyRes.ok) {
    const body = await hourlyRes.text().catch(() => '');
    if (hourlyRes.status === 404 && body.includes('MarineForecastNotSupported')) {
      throw new MarineGridForecastUnsupported();
    }
    throw new Error(`NWS hourly forecast failed (${hourlyRes.status})`);
  }
  const hourly = (await hourlyRes.json()) as HourlyBody;
  const period = hourly.properties?.periods?.[0];
  if (!period || typeof period.temperature !== 'number') {
    throw new Error('Forecast unavailable');
  }
  return period;
}

/** NWS grid forecast for a coordinate: current or next hourly period only. */
export async function loadBriefPointForecast(lat: number, lon: number): Promise<BriefPointForecast> {
  const pointRes = await nwsApiFetch(`https://api.weather.gov/points/${lat},${lon}`);
  if (!pointRes.ok) {
    throw new Error(`NWS points lookup failed (${pointRes.status})`);
  }
  const point = (await pointRes.json()) as PointsBody;
  const hourlyUrl = point.properties?.forecastHourly;
  if (!hourlyUrl) {
    throw new MarineGridForecastUnsupported();
  }
  const period = await readHourlyPeriod(hourlyUrl);
  const temperature = period.temperature!;
  return {
    lat,
    lon,
    periodName: period.name?.trim() || 'Now',
    temperature,
    shortForecast: period.shortForecast?.trim() || '—',
    windSpeed: period.windSpeed?.trim() || null,
    windDirection: period.windDirection?.trim() || null,
  };
}