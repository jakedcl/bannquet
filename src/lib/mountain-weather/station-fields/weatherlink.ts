import {
  type FieldGroup,
  type ParsedStation,
  type StationDetail,
  type StationField,
  cToF,
  humanize,
  kmhToMph,
  knotsToMph,
  mpsToMph,
  numberOrNull,
  round1,
} from './types';

const SETTINGS = new Set(['timeZoneId', 'timeFormat', 'barometerUnits', 'windUnits', 'rainUnits', 'tempUnits']);

/** Parses a public WeatherLink share page's `getData` JSON. */
export function parseWeatherLinkStation(jsonText: string): ParsedStation {
  const doc = JSON.parse(jsonText) as Record<string, unknown>;
  if (doc.noAccess === true) throw new Error('WeatherLink page is not public');
  const tempUnits = String(doc.tempUnits ?? '');
  const windUnits = String(doc.windUnits ?? '').toLowerCase();
  const baroUnits = String(doc.barometerUnits ?? '').replace(/&deg;/g, '°');
  const rainUnits = String(doc.rainUnits ?? '');

  const temp = (v: unknown) => {
    const n = numberOrNull(v);
    if (n === null) return null;
    return /C/.test(tempUnits) && !/F/.test(tempUnits) ? cToF(n) : n;
  };
  const wind = (v: unknown) => {
    const n = numberOrNull(v);
    if (n === null) return null;
    if (windUnits.includes('km')) return kmhToMph(n);
    if (windUnits.includes('kt') || windUnits.includes('knot')) return knotsToMph(n);
    if (windUnits.includes('m/s')) return mpsToMph(n);
    return n;
  };
  const time = (v: unknown) => {
    const n = numberOrNull(v);
    return n === null ? null : new Date(n).toISOString();
  };

  const fields: StationField[] = [];
  const details: StationDetail[] = [];
  const ignored: ParsedStation['ignored'] = [];
  const used = new Set<string>();
  const add = (key: string, label: string, group: FieldGroup, value: number | string | null, unit: string | null, extra: Partial<StationField> = {}) => {
    used.add(key);
    if (value === null) return;
    fields.push({ sourceKey: key, label, group, value, unit, ...extra });
  };

  add('temperature', 'Air temperature', 'temperature', temp(doc.temperature), '°F', { primary: true });
  add('temperatureFeelLike', 'Feels like', 'temperature', temp(doc.temperatureFeelLike), '°F', { primary: true });
  add('hiTemp', "Today's high", 'temperature', temp(doc.hiTemp), '°F', { observedAt: time(doc.hiTempDate) });
  used.add('hiTempDate');
  add('loTemp', "Today's low", 'temperature', temp(doc.loTemp), '°F', { observedAt: time(doc.loTempDate) });
  used.add('loTempDate');
  add('wind', 'Wind speed', 'wind', wind(doc.wind), 'mph', { primary: true });
  add('windDirection', 'Wind direction', 'wind', numberOrNull(doc.windDirection), '°');
  // WeatherLink's "gust" is the day's strongest gust; gustAt says when. It is not the current gust.
  add('gust', "Today's strongest gust", 'wind', wind(doc.gust), 'mph', { observedAt: time(doc.gustAt) });
  used.add('gustAt');
  add('humidity', 'Relative humidity', 'moisture', numberOrNull(doc.humidity), '%');
  add('barometer', 'Barometer', 'pressure', numberOrNull(doc.barometer), baroUnits || null);
  if (typeof doc.barometerTrend === 'string' && doc.barometerTrend) add('barometerTrend', 'Barometer trend', 'pressure', doc.barometerTrend, null);
  used.add('barometerTrend');
  add('rain', 'Rain today', 'precipitation', numberOrNull(doc.rain), rainUnits || null);
  add('seasonalRain', 'Rain this season', 'precipitation', numberOrNull(doc.seasonalRain), rainUnits || null);
  used.add('lastReceived');
  const timeNotes: Array<[string, string]> = [
    ['lastReceived', 'shown as the time of the report at the top of the page'],
    ['hiTempDate', 'shown as the time of the high'],
    ['loTempDate', 'shown as the time of the low'],
    ['gustAt', 'shown as the time of the strongest gust'],
  ];
  for (const [sourceKey, reason] of timeNotes) ignored.push({ sourceKey, reason });

  for (const key of SETTINGS) {
    used.add(key);
    ignored.push({ sourceKey: key, reason: 'a display setting (units, clock format), used to convert the readings' });
  }
  for (const key of ['forecastOverview', 'highAtStr', 'loAtStr']) {
    used.add(key);
    ignored.push({ sourceKey: key, reason: "WeatherLink's own modeled forecast and display text, not a station reading" });
  }
  used.add('noAccess');
  ignored.push({ sourceKey: 'noAccess', reason: 'whether the page is public' });

  if (typeof doc.systemLocation === 'string' && doc.systemLocation) details.push({ sourceKey: 'systemLocation', label: 'Location named by the owner', value: doc.systemLocation });
  used.add('systemLocation');

  // Whatever else the page sends is kept, as it is.
  for (const [key, raw] of Object.entries(doc)) {
    if (used.has(key)) continue;
    if (raw === null || raw === undefined || raw === '') continue;
    const asNumber = numberOrNull(raw);
    fields.push({
      sourceKey: key,
      label: humanize(key),
      group: 'other',
      value: typeof raw === 'object' ? JSON.stringify(raw) : asNumber !== null ? round1(asNumber) : String(raw),
      unit: null,
    });
  }

  return { observedAt: time(doc.lastReceived), fields, details, ignored };
}
