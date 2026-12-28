import { ForecastPeriod, ForecastSnippet, ForecastSpans, WeatherData, WeatherHazard } from '@/types/weather';
import { nwsApiFetch } from '@/lib/nws-api-fetch';
import { logMountainWeatherSourceError } from '@/lib/mountain-weather/log-source-error';
import { forecastFeelsLikeF } from '@/lib/feels-like';
import {
  formatGridWeatherLayer,
  gridElevationFt,
  gridWeatherAtInstant,
  humanizeWeatherToken,
  type GridSeries,
  type GridWeatherSeries,
} from '@/lib/grid-series';
import {
  gridSeriesSamplesForKind,
  gridSeriesSpans,
  normalizeGridScalar,
  type GridScalarKind,
} from '@/lib/mountain-weather/grid-display-units';

const USER_AGENT = 'Bannquet-Weather-App (admin@bannquet.com)';

// Simple helper to fetch data
async function fetchWeather<T = unknown>(url: string): Promise<T> {
  const response = await nwsApiFetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'application/geo+json',
    },
  });
  
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(
      `Weather API Error: ${response.status} ${response.statusText} (${url})${body ? ` :: ${body.slice(0, 200)}` : ''}`
    );
  }
  
  return response.json() as Promise<T>;
}

type AlertFeature = {
  id: string;
  properties?: {
    event?: string;
    headline?: string;
    description?: string;
    severity?: string;
    instruction?: string;
    areaDesc?: string;
  };
};

/** Active NWS alerts at a point. Throws when NWS does not answer, so "no alerts" is never a failed read. */
export async function fetchPointAlerts(lat: number, lon: number): Promise<WeatherHazard[]> {
  const alertResponse = await fetchWeather<{ features?: AlertFeature[] }>(
    `https://api.weather.gov/alerts/active?point=${lat},${lon}`
  );

  if (!alertResponse?.features) return [];

  return alertResponse.features.map((feature) => ({
    id: feature.id,
    event: feature.properties?.event ?? '',
    headline: feature.properties?.headline,
    description: feature.properties?.description,
    severity: feature.properties?.severity,
    instruction: feature.properties?.instruction,
    areaDesc: feature.properties?.areaDesc,
  }));
}

async function fetchAlerts(lat: number, lon: number): Promise<WeatherHazard[]> {
  try {
    return await fetchPointAlerts(lat, lon);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    logMountainWeatherSourceError('nws-alerts', `https://api.weather.gov/alerts/active?point=${lat},${lon}`, msg);
    return [];
  }
}

// Get enhanced weather data for a location
type PointResponse = {
  properties: {
    forecastHourly: string;
    forecast: string;
    gridX: number;
    gridY: number;
    gridId: string;
  };
};

type GridpointResponse = {
  properties: Record<string, GridSeries> & {
    elevation?: { value?: number | null; uom?: string; unitCode?: string };
  };
};

type ForecastResponse = {
  properties: {
    periods: ForecastPeriod[];
    /** When the forecaster last issued this forecast (NWS `updateTime`). */
    updateTime?: string;
  };
};

export async function getWeather(lat: number, lon: number): Promise<WeatherData> {
  const pointData = await fetchWeather<PointResponse>(
    `https://api.weather.gov/points/${lat},${lon}`
  );
  
  const { forecastHourly, forecast, gridX, gridY, gridId } = pointData.properties;

  const [hourlyData, dailyData, gridData, hazards] = await Promise.all([
    fetchWeather<ForecastResponse>(forecastHourly),
    fetchWeather<ForecastResponse>(forecast),
    fetchWeather<GridpointResponse>(`https://api.weather.gov/gridpoints/${gridId}/${gridX},${gridY}`),
    fetchAlerts(lat, lon),
  ]);

  const hourlyPeriods = Array.isArray(hourlyData?.properties?.periods)
    ? hourlyData.properties.periods
    : [];
  const dailyPeriods = Array.isArray(dailyData?.properties?.periods)
    ? dailyData.properties.periods
    : [];
  const currentPeriod = hourlyPeriods[0] ?? null;
  const gridProps = gridData.properties;

  const temperatureF = typeof currentPeriod?.temperature === 'number' ? currentPeriod.temperature : null;
  const gridNow = (series: GridSeries | undefined, kind: GridScalarKind) =>
    normalizeGridScalar(series, kind);
  const apparentTemperature = gridNow(gridProps.apparentTemperature, 'temperature');
  const windChill = gridNow(gridProps.windChill, 'temperature');
  const heatIndex = gridNow(gridProps.heatIndex, 'temperature');
  const relativeHumidity = gridNow(gridProps.relativeHumidity, 'percent');
  const summitWind = gridNow(gridProps.windSpeed, 'windSpeed');
  const windGust = gridNow(gridProps.windGust, 'windSpeed');
  const snowLevel = gridNow(gridProps.snowLevel, 'lengthFeet');
  const snowAmount = gridNow(gridProps.snowfallAmount, 'precipInches');
  const iceAccumulation = gridNow(gridProps.iceAccumulation, 'precipInches');
  const visibility = gridNow(gridProps.visibility, 'visibility');
  const dewpoint = gridNow(gridProps.dewpoint, 'temperature');
  const skyCover = gridNow(gridProps.skyCover, 'percent');
  const quantitativePrecipitation = gridNow(gridProps.quantitativePrecipitation, 'precipInches');
  const probabilityOfThunderstorm = gridNow(gridProps.probabilityOfThunderstorm, 'percent');
  const ceilingHeight = gridNow(gridProps.ceilingHeight, 'ceilingHeight');
  const elevationFt = gridElevationFt(gridProps.elevation);
  const gridExtras = {
    elevationFt,
    snowLevel: gridSeriesSamplesForKind(gridProps.snowLevel, 'lengthFeet'),
    snowfallAmount: gridSeriesSamplesForKind(gridProps.snowfallAmount, 'precipInches'),
    iceAccumulation: gridSeriesSamplesForKind(gridProps.iceAccumulation, 'precipInches'),
    ceilingHeight: gridSeriesSamplesForKind(gridProps.ceilingHeight, 'ceilingHeight'),
    visibility: gridSeriesSamplesForKind(gridProps.visibility, 'visibility'),
    dewpoint: gridSeriesSamplesForKind(gridProps.dewpoint, 'temperature'),
    skyCover: gridSeriesSamplesForKind(gridProps.skyCover, 'percent'),
    quantitativePrecipitation: gridSeriesSamplesForKind(gridProps.quantitativePrecipitation, 'precipInches'),
    probabilityOfThunderstorm: gridSeriesSamplesForKind(gridProps.probabilityOfThunderstorm, 'percent'),
    windChill: gridSeriesSamplesForKind(gridProps.windChill, 'temperature'),
    heatIndex: gridSeriesSamplesForKind(gridProps.heatIndex, 'temperature'),
    apparentTemperature: gridSeriesSamplesForKind(gridProps.apparentTemperature, 'temperature'),
    relativeHumidity: gridSeriesSamplesForKind(gridProps.relativeHumidity, 'percent'),
  };

  const forecastSpans: ForecastSpans = {
    snowIn: gridSeriesSpans(gridProps.snowfallAmount, 'precipInches'),
    waterIn: gridSeriesSpans(gridProps.quantitativePrecipitation, 'precipInches'),
    skyCoverPct: gridSeriesSpans(gridProps.skyCover, 'percent'),
    ceilingFt: gridSeriesSpans(gridProps.ceilingHeight, 'ceilingHeight'),
    gustMph: gridSeriesSpans(gridProps.windGust, 'windSpeed'),
    windChillF: gridSeriesSpans(gridProps.windChill, 'temperature'),
    heatIndexF: gridSeriesSpans(gridProps.heatIndex, 'temperature'),
    apparentF: gridSeriesSpans(gridProps.apparentTemperature, 'temperature'),
    humidityPct: gridSeriesSpans(gridProps.relativeHumidity, 'percent'),
  };

  const precipRaw = currentPeriod?.probabilityOfPrecipitation?.value;
  const precipitation = precipRaw === null || precipRaw === undefined ? null : precipRaw;

  const feelsLike = forecastFeelsLikeF(apparentTemperature);

  const weatherSeries = gridProps.weather as GridWeatherSeries | undefined;
  const hourlyForecast = enrichHourlyWithGridWeather(
    mapForecastSlice(hourlyPeriods, false, true),
    weatherSeries,
  );
  const dailyForecast = buildDailyHighLow(dailyPeriods, 7);
  const forecastPeriods = mapForecastSlice(dailyPeriods, false, true);
  
  return {
    temperature: temperatureF,
    apparentTemperature,
    windChill,
    heatIndex,
    feelsLike,
    relativeHumidity,
    conditions: currentPeriod?.shortForecast ? [currentPeriod.shortForecast] : [],
    windSpeed: currentPeriod?.windSpeed ?? null,
    windDirection: currentPeriod?.windDirection ?? null,
    windGust,
    summitWind,
    precipitation,
    snowLevel,
    snowAmount,
    iceAccumulation,
    visibility,
    dewpoint,
    skyCover,
    quantitativePrecipitation,
    probabilityOfThunderstorm,
    ceilingHeight,
    gridExtras,
    forecastSpans,
    hazards,
    timestamp: currentPeriod?.startTime ?? null,
    forecastIssuedAt: typeof dailyData?.properties?.updateTime === 'string' ? dailyData.properties.updateTime : null,
    icon: currentPeriod?.icon,
    hourlyForecast,
    dailyForecast,
    forecastPeriods,
  };
}

function enrichHourlyWithGridWeather(periods: ForecastSnippet[], weatherSeries?: GridWeatherSeries): ForecastSnippet[] {
  return periods.map((period) => {
    const layer = gridWeatherAtInstant(weatherSeries, period.startTime);
    return {
      ...period,
      gridWeather: formatGridWeatherLayer(layer),
      gridWeatherCoverage: humanizeWeatherToken(layer?.coverage),
      gridWeatherType: humanizeWeatherToken(layer?.weather),
      gridWeatherIntensity: humanizeWeatherToken(layer?.intensity),
    };
  });
}

function mapForecastSlice(
  periods: ForecastPeriod[],
  compactName = false,
  fullHourly = false,
): ForecastSnippet[] {
  const slice = fullHourly ? periods : periods.slice(0, 8);
  return slice.map((period) => ({
    name: compactName ? abbreviateName(period.name, period.startTime) : period.name,
    startTime: period.startTime,
    temperature: period.temperature,
    windSpeed: period.windSpeed,
    windDirection: period.windDirection,
    windGust: period.windGust ?? undefined,
    shortForecast: period.shortForecast,
    detailedForecast: period.detailedForecast,
    precipChance: period.probabilityOfPrecipitation?.value ?? null,
    isDaytime: period.isDaytime,
    icon: period.icon,
  }));
}

function abbreviateName(_name: string, startTime: string) {
  // Every place is in the Northeast; the server runs in UTC, so name the day in Eastern time.
  return new Date(startTime).toLocaleDateString('en-US', { weekday: 'short', timeZone: 'America/New_York' });
}

/**
 * One row per day: the daytime high with the low of the night that follows it. When the
 * forecast starts at night, the first row is "Tonight" with only the low (isDaytime false),
 * so Friday's high is never paired with Thursday night's low.
 */
export function buildDailyHighLow(periods: ForecastPeriod[], limit: number): ForecastSnippet[] {
  const results: ForecastSnippet[] = [];
  for (let i = 0; i < periods.length && results.length < limit; i++) {
    const period = periods[i];
    if (!period.name) continue;
    if (!period.isDaytime) {
      if (results.length === 0) {
        results.push({
          name: 'Tonight',
          startTime: period.startTime,
          temperature: period.temperature,
          windSpeed: period.windSpeed,
          shortForecast: period.shortForecast,
          isDaytime: false,
          icon: period.icon,
        });
      }
      continue;
    }
    const next = periods[i + 1];
    const night = next && !next.isDaytime ? next : undefined;
    results.push({
      name: abbreviateName('', period.startTime),
      startTime: period.startTime,
      temperature: period.temperature,
      windSpeed: period.windSpeed,
      shortForecast: period.shortForecast,
      isDaytime: true,
      icon: period.icon,
      secondaryTemp: night?.temperature,
      secondaryForecast: night?.shortForecast,
    });
    if (night) i += 1;
  }
  return results.slice(0, limit);
}
