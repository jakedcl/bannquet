import {
  type ParsedStation,
  type StationDetail,
  type StationField,
  type FieldGroup,
  cToF,
  humanize,
  kmhToMph,
  knotsToMph,
  metersToMiles,
  mmToIn,
  mpsToMph,
  numberOrNull,
  paToInHg,
  round1,
} from './types';
import { parseMetarWind } from '@/lib/mountain-weather/parse/metar-wind';

const LABELS: Record<string, { label: string; group: FieldGroup; primary?: boolean }> = {
  temperature: { label: 'Air temperature', group: 'temperature', primary: true },
  dewpoint: { label: 'Dew point', group: 'moisture' },
  windChill: { label: 'Wind chill', group: 'temperature', primary: true },
  heatIndex: { label: 'Heat index', group: 'temperature' },
  maxTemperatureLast24Hours: { label: 'High, last 24 hours', group: 'temperature' },
  minTemperatureLast24Hours: { label: 'Low, last 24 hours', group: 'temperature' },
  windDirection: { label: 'Wind direction', group: 'wind' },
  windSpeed: { label: 'Wind speed', group: 'wind', primary: true },
  windGust: { label: 'Wind gust', group: 'wind', primary: true },
  relativeHumidity: { label: 'Relative humidity', group: 'moisture' },
  barometricPressure: { label: 'Station pressure', group: 'pressure' },
  seaLevelPressure: { label: 'Sea-level pressure', group: 'pressure' },
  visibility: { label: 'Visibility', group: 'other' },
  precipitationLastHour: { label: 'Precipitation, last hour', group: 'precipitation' },
  precipitationLast3Hours: { label: 'Precipitation, last 3 hours', group: 'precipitation' },
  precipitationLast6Hours: { label: 'Precipitation, last 6 hours', group: 'precipitation' },
};

/** Converts a value by its WMO unit code; an unknown unit is kept exactly as sent. */
function convert(value: number, unitCode: string): { value: number; unit: string | null } {
  switch (unitCode) {
    case 'wmoUnit:degC':
      return { value: cToF(value), unit: '°F' };
    case 'wmoUnit:km_h-1':
      return { value: kmhToMph(value), unit: 'mph' };
    case 'wmoUnit:m_s-1':
      return { value: mpsToMph(value), unit: 'mph' };
    case 'wmoUnit:Pa':
      return { value: paToInHg(value), unit: 'inHg' };
    case 'wmoUnit:m':
      return { value: metersToMiles(value), unit: 'mi' };
    case 'wmoUnit:mm':
      return { value: mmToIn(value), unit: 'in' };
    case 'wmoUnit:percent':
      return { value: round1(value), unit: '%' };
    case 'wmoUnit:degree_(angle)':
      return { value: Math.round(value), unit: '°' };
    default:
      return { value, unit: unitCode.replace(/^wmoUnit:/, '') || null };
  }
}

const QC_FAILED = new Set(['X', 'B']);

/**
 * Parses `api.weather.gov/stations/<id>/observations`: uses the newest report.
 * `stationMetaText` is the optional `api.weather.gov/stations/<id>` response.
 */
export function parseNwsStation(observationsText: string, stationMetaText?: string | null): ParsedStation {
  const doc = JSON.parse(observationsText) as { features?: Array<{ properties?: Record<string, unknown> }> };
  const newest = [...(doc.features ?? [])]
    .map((f) => f.properties ?? {})
    .filter((p) => typeof p.timestamp === 'string')
    .sort((a, b) => Date.parse(String(b.timestamp)) - Date.parse(String(a.timestamp)))[0];
  if (!newest) throw new Error('No observations published for this station');

  const fields: StationField[] = [];
  const details: StationDetail[] = [];
  const ignored: ParsedStation['ignored'] = [];

  for (const [key, raw] of Object.entries(newest)) {
    if (key === '@id' || key === '@type' || key === 'station' || key === 'icon') {
      ignored.push({ sourceKey: key, reason: 'a link or icon address, not a reading' });
      continue;
    }
    if (key === 'timestamp') continue; // becomes observedAt
    if (key === 'stationId' || key === 'stationName') {
      if (typeof raw === 'string' && raw) details.push({ sourceKey: key, label: key === 'stationId' ? 'Station ID' : 'Name in NWS records', value: raw });
      continue;
    }
    if (key === 'provider') {
      if (typeof raw === 'string' && raw) details.push({ sourceKey: key, label: 'Data provider code', value: raw });
      continue;
    }
    if (key === 'rawMessage') {
      if (typeof raw === 'string' && raw) details.push({ sourceKey: key, label: 'Raw report', value: raw });
      continue;
    }
    if (key === 'elevation' && raw && typeof raw === 'object') {
      const n = numberOrNull((raw as { value?: unknown }).value);
      if (n !== null) details.push({ sourceKey: key, label: 'Elevation in NWS records', value: `${Math.round(n * 3.28084).toLocaleString('en-US')} ft` });
      continue;
    }
    if (key === 'textDescription') {
      if (typeof raw === 'string' && raw) fields.push({ sourceKey: key, label: 'Conditions', group: 'other', value: raw, unit: null });
      continue;
    }
    if (key === 'presentWeather' || key === 'cloudLayers') {
      if (Array.isArray(raw) && raw.length > 0) {
        const text = raw
          .map((item) => {
            if (!item || typeof item !== 'object') return String(item);
            const o = item as Record<string, unknown>;
            if (key === 'cloudLayers') {
              const base = numberOrNull((o.base as { value?: unknown } | undefined)?.value);
              return `${String(o.amount ?? '')}${base !== null ? ` at ${Math.round(base * 3.28084).toLocaleString('en-US')} ft` : ''}`.trim();
            }
            return [o.intensity, o.modifier, o.weather].filter(Boolean).join(' ').replaceAll('_', ' ');
          })
          .join('; ');
        fields.push({ sourceKey: key, label: humanize(key), group: 'other', value: text, unit: null });
      }
      continue;
    }
    if (raw && typeof raw === 'object' && 'unitCode' in raw) {
      const o = raw as { value?: unknown; unitCode?: string; qualityControl?: string | null };
      const n = numberOrNull(o.value);
      if (n === null) continue; // the station sent nothing for this one
      const known = LABELS[key];
      const converted = convert(n, String(o.unitCode ?? ''));
      const qcCode = o.qualityControl ?? null;
      fields.push({
        sourceKey: key,
        label: known?.label ?? humanize(key),
        group: known?.group ?? 'other',
        value: converted.value,
        unit: converted.unit,
        primary: known?.primary,
        qc: qcCode === null || qcCode === 'Z' ? 'unchecked' : QC_FAILED.has(qcCode) ? 'failed' : 'ok',
      });
      continue;
    }
    // Anything else the source sends is kept as an "other" reading.
    if (raw !== null && raw !== undefined && raw !== '' && !(Array.isArray(raw) && raw.length === 0)) {
      fields.push({ sourceKey: key, label: humanize(key), group: 'other', value: typeof raw === 'object' ? JSON.stringify(raw) : String(raw), unit: null });
    }
  }

  const rawMessage = typeof newest.rawMessage === 'string' ? newest.rawMessage : null;
  const metar = parseMetarWind(rawMessage);
  if (metar) {
    const toMph = (value: number) => (metar.unit === 'MPS' ? mpsToMph(value) : knotsToMph(value));
    const has = (key: string) => fields.some((f) => f.sourceKey === key);
    if (!has('windSpeed')) {
      fields.push({
        sourceKey: 'windSpeed',
        label: 'Wind speed',
        group: 'wind',
        value: toMph(metar.speed),
        unit: 'mph',
        primary: true,
      });
    }
    if (metar.gust != null && !has('windGust')) {
      fields.push({
        sourceKey: 'windGust',
        label: 'Wind gust',
        group: 'wind',
        value: toMph(metar.gust),
        unit: 'mph',
        primary: true,
      });
    }
    if (metar.directionDeg != null && !has('windDirection')) {
      fields.push({
        sourceKey: 'windDirection',
        label: 'Wind direction',
        group: 'wind',
        value: metar.directionDeg,
        unit: '°',
      });
    }
  }

  if (stationMetaText) {
    try {
      const meta = (JSON.parse(stationMetaText) as { properties?: Record<string, unknown> }).properties ?? {};
      for (const [key, raw] of Object.entries(meta)) {
        if (key === 'name' && typeof raw === 'string') details.push({ sourceKey: `meta.${key}`, label: 'Station name', value: raw });
        else if (key === 'timeZone' && typeof raw === 'string') details.push({ sourceKey: `meta.${key}`, label: 'Time zone', value: raw });
        else {
          ignored.push({
            sourceKey: `meta.${key}`,
            reason: key === 'elevation' || key === 'stationIdentifier' ? 'already shown from the report' : 'a link or zone address, not a reading',
          });
        }
      }
    } catch {
      // the station record is optional
    }
  }

  return { observedAt: String(newest.timestamp), fields, details, ignored };
}
