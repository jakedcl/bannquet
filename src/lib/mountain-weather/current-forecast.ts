import { forecastFeelsLikeF } from '@/lib/feels-like';
import type { BaselineForecast } from '@/lib/mountain-weather/baseline-forecast';
import { spanValueAt } from '@/lib/mountain-weather/forecast-matrix';
import type { GridValueSample } from '@/types/weather';

const HOUR_MS = 3_600_000;

/** The sample in force at `nowMs`. The list is cut short, so its last entry has no known end and is never used. */
function sampleAt(samples: GridValueSample[] | undefined, nowMs: number): number | null {
  if (!samples) return null;
  const next = samples.findIndex((sample) => Date.parse(sample.validTime) > nowMs);
  return next > 0 ? samples[next - 1].value : null;
}

/**
 * A saved forecast with its "right now" numbers taken from the hour it is now, not the hour it was saved.
 * The saved copy can be hours old while its hourly forecast still covers this hour. Unchanged when it does not.
 */
export function forecastForHour(saved: BaselineForecast, nowMs: number): BaselineForecast {
  const hour = saved.hourlyForecast?.find((period) => {
    const start = Date.parse(period.startTime);
    return nowMs >= start && nowMs < start + HOUR_MS;
  });
  const spans = saved.forecastSpans;
  if (!hour || !spans || hour.startTime === saved.timestamp) return saved;
  const apparent = spanValueAt(spans.apparentF, nowMs);
  return {
    ...saved,
    temperature: hour.temperature,
    conditions: hour.shortForecast ? [hour.shortForecast] : [],
    windSpeed: hour.windSpeed ?? null,
    windDirection: hour.windDirection ?? null,
    precipitation: hour.precipChance ?? null,
    icon: hour.icon,
    timestamp: hour.startTime,
    windGust: spanValueAt(spans.gustMph, nowMs),
    apparentTemperature: apparent,
    feelsLike: forecastFeelsLikeF(apparent),
    windChill: spanValueAt(spans.windChillF, nowMs),
    heatIndex: spanValueAt(spans.heatIndexF, nowMs),
    relativeHumidity: spanValueAt(spans.humidityPct, nowMs),
    skyCover: spanValueAt(spans.skyCoverPct, nowMs),
    quantitativePrecipitation: spanValueAt(spans.waterIn, nowMs),
    dewpoint: sampleAt(saved.gridExtras?.dewpoint, nowMs),
    probabilityOfThunderstorm: sampleAt(saved.gridExtras?.probabilityOfThunderstorm, nowMs),
    visibility: sampleAt(saved.gridExtras?.visibility, nowMs),
  };
}
