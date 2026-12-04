import { XMLParser } from 'fast-xml-parser';
import { parseNwsStation } from './nws';
import { type ParsedStation, type StationDetail, type StationField, cToF, humanize, metersToMiles, numberOrNull, round1 } from './types';
import { omitImplausibleWindFields } from '@/lib/mountain-weather/wind-plausibility';

/**
 * One state road weather station (RWIS) from the New England Compass feed: a single `<ess>` element.
 * Compass is the one feed for the station; NWS, for stations we also read through it, supplies only what Compass
 * does not send (the gust, the humidity and the wind direction in degrees), and only from a report taken within
 * 30 minutes of Compass's. Every other NWS key is listed under "left out on purpose".
 *
 * Units, in the feed's own convention (NTCIP 1204): temperatures in tenths of °C, wind in tenths of a metre per
 * second (checked against the same stations on IEM, 2026-12-01), visibility in metres.
 */

/** The measurements NWS may fill in. A test checks that Compass never sends any of them. */
export const NWS_GAP_FILL_KEYS = ['windGust', 'relativeHumidity', 'windDirection'] as const;

/** Every measurement the Compass feed itself carries (keys of the `<ess>` element). */
export const COMPASS_MEASUREMENT_KEYS = [
  'airTemp',
  'dewPoint',
  'pavementTemp',
  'subsurfaceTemp',
  'windSpeed',
  'windDir',
  'visibility',
  'roadSurfaceCond',
  'precipType',
  'precipRate',
  'waterDepth',
  'surfaceFriction',
  'barometricPressure',
] as const;

const tenthsCToF = (raw: unknown): number | null => {
  const n = numberOrNull(raw);
  return n === null ? null : cToF(n / 10);
};

export function parseCompassStation(essXml: string, options: { observedAt: string | null; nwsText?: string | null }): ParsedStation {
  const doc = new XMLParser({ ignoreAttributes: false, removeNSPrefix: true, parseTagValue: false }).parse(essXml) as { ess?: Record<string, unknown> };
  const ess = doc.ess;
  if (!ess) throw new Error('The Compass record has no station in it.');

  const fields: StationField[] = [];
  const details: StationDetail[] = [];
  const ignored: ParsedStation['ignored'] = [];
  const field = (f: Omit<StationField, 'sourceKey'> & { sourceKey: string }) => fields.push(f);

  for (const [key, raw] of Object.entries(ess)) {
    const text = typeof raw === 'string' ? raw.trim() : raw;
    if (key === '@_xmlns') {
      ignored.push({ sourceKey: key, reason: 'the XML namespace, not a reading' });
      continue;
    }
    if (raw === '' || raw === null || raw === undefined) continue;
    switch (key) {
      case '@_id':
        details.push({ sourceKey: key, label: 'New England Compass record', value: String(text) });
        break;
      case '@_netId':
        details.push({ sourceKey: key, label: 'Network', value: String(text) });
        break;
      case 'name':
        details.push({ sourceKey: key, label: 'Name in New England Compass', value: String(text) });
        break;
      case 'lat':
      case 'lon': {
        const n = numberOrNull(text);
        if (n !== null) details.push({ sourceKey: key, label: key === 'lat' ? 'Latitude' : 'Longitude', value: String(n / 1_000_000) });
        break;
      }
      case 'status':
        details.push({ sourceKey: key, label: 'Device status', value: String(text) });
        break;
      case 'type':
        details.push({ sourceKey: key, label: 'Sensor type', value: String(text) });
        break;
      case 'timestamp':
        details.push({ sourceKey: key, label: 'Time as the feed writes it', value: String(text) });
        break;
      case 'equipLoc': {
        const loc = raw as Record<string, unknown>;
        const labels: Record<string, string> = { roadway: 'Road', direction: 'Direction of travel', locationDescription: 'Where on the road' };
        for (const [k, v] of Object.entries(loc)) {
          if (typeof v === 'string' && v.trim()) details.push({ sourceKey: `equipLoc.${k}`, label: labels[k] ?? humanize(k), value: v.trim() });
        }
        break;
      }
      case 'airTemp': {
        const f = tenthsCToF(text);
        if (f !== null) field({ sourceKey: key, label: 'Air temperature', group: 'temperature', value: f, unit: '°F', primary: true });
        break;
      }
      case 'dewPoint': {
        const f = tenthsCToF(text);
        if (f !== null) field({ sourceKey: key, label: 'Dew point', group: 'moisture', value: f, unit: '°F' });
        break;
      }
      case 'pavementTemp': {
        const f = tenthsCToF(text);
        if (f !== null) field({ sourceKey: key, label: 'Pavement temperature', group: 'road', value: f, unit: '°F', primary: true });
        break;
      }
      case 'subsurfaceTemp': {
        const f = tenthsCToF(text);
        if (f !== null) field({ sourceKey: key, label: 'Temperature under the pavement', group: 'road', value: f, unit: '°F' });
        break;
      }
      case 'roadSurfaceCond':
        field({ sourceKey: key, label: 'Road surface', group: 'road', value: String(text), unit: null, primary: true });
        break;
      case 'windSpeed': {
        const n = numberOrNull(text);
        if (n !== null) field({ sourceKey: key, label: 'Wind speed', group: 'wind', value: round1(n * 0.1 * 2.2369363), unit: 'mph', primary: true });
        break;
      }
      case 'windDir':
        field({ sourceKey: key, label: 'Wind direction (compass point)', group: 'wind', value: String(text), unit: null });
        break;
      case 'visibility': {
        const n = numberOrNull(text);
        if (n !== null) field({ sourceKey: key, label: 'Visibility', group: 'other', value: metersToMiles(n), unit: 'mi' });
        break;
      }
      case 'precipType':
        field({ sourceKey: key, label: 'Precipitation type', group: 'precipitation', value: String(text), unit: null });
        break;
      case 'precipRate':
        ignored.push({ sourceKey: key, reason: 'the feed does not state its unit' });
        break;
      case 'waterDepth':
        ignored.push({ sourceKey: key, reason: 'the feed does not state its unit' });
        break;
      case 'surfaceFriction':
        ignored.push({ sourceKey: key, reason: 'the feed does not say what the figure is or how it is measured' });
        break;
      case 'barometricPressure':
        ignored.push({ sourceKey: key, reason: 'the feed does not say whether it is adjusted to sea level, so it cannot be compared' });
        break;
      default:
        // A key nobody planned for still shows, as the source named it.
        field({ sourceKey: key, label: humanize(key), group: 'other', value: typeof raw === 'object' ? JSON.stringify(raw) : String(text), unit: null });
    }
  }

  // NWS fills only the gaps, and only from a report within 30 minutes of the Compass one.
  if (options.nwsText) {
    let nws: ParsedStation | null = null;
    try {
      nws = parseNwsStation(options.nwsText);
    } catch {
      nws = null;
    }
    const apart = nws?.observedAt && options.observedAt ? Math.abs(Date.parse(nws.observedAt) - Date.parse(options.observedAt)) : Infinity;
    for (const nwsField of nws?.fields ?? []) {
      const isGap = (NWS_GAP_FILL_KEYS as readonly string[]).includes(nwsField.sourceKey);
      if (isGap && apart <= 30 * 60_000) {
        field({ ...nwsField, sourceKey: `nws.${nwsField.sourceKey}`, sensor: 'from NWS (Compass does not send it)', observedAt: nws!.observedAt, primary: false });
      } else if (isGap) {
        ignored.push({ sourceKey: `nws.${nwsField.sourceKey}`, reason: 'the NWS report is not within 30 minutes of the Compass report' });
      } else if (!ignored.some((i) => i.sourceKey === `nws.${nwsField.sourceKey}`)) {
        ignored.push({ sourceKey: `nws.${nwsField.sourceKey}`, reason: 'NWS relays this measurement too; New England Compass is the one feed used for it' });
      }
    }
  }

  // One wind direction on the page: NWS's degrees when it supplied them, else Compass's compass point.
  if (fields.some((f) => f.sourceKey === 'nws.windDirection')) {
    const i = fields.findIndex((f) => f.sourceKey === 'windDir');
    if (i >= 0) {
      fields.splice(i, 1);
      ignored.push({ sourceKey: 'windDir', reason: 'NWS gives the same direction in degrees, which is shown instead' });
    }
  }

  const wind = omitImplausibleWindFields(fields);
  return { observedAt: options.observedAt, fields: wind.fields, details, ignored: [...ignored, ...wind.rejected] };
}

