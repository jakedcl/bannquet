import { type FieldGroup, type ParsedStation, type StationDetail, type StationField, humanize, numberOrNull, round2 } from './types';

const KNOWN: Record<string, { label: string; group: FieldGroup; unit: string | null; primary?: boolean }> = {
  tempf: { label: 'Air temperature', group: 'temperature', unit: '°F', primary: true },
  feelsLike: { label: 'Feels like', group: 'temperature', unit: '°F', primary: true },
  humidity: { label: 'Relative humidity', group: 'moisture', unit: '%' },
  windspeedmph: { label: 'Wind speed', group: 'wind', unit: 'mph', primary: true },
  windgustmph: { label: 'Wind gust', group: 'wind', unit: 'mph', primary: true },
  maxdailygust: { label: "Today's strongest gust", group: 'wind', unit: 'mph' },
  winddir: { label: 'Wind direction', group: 'wind', unit: '°' },
  windgustdir: { label: 'Gust direction', group: 'wind', unit: '°' },
  baromrelin: { label: 'Barometer (sea level)', group: 'pressure', unit: 'inHg' },
  baromabsin: { label: 'Station pressure', group: 'pressure', unit: 'inHg' },
  hourlyrainin: { label: 'Rain, this hour', group: 'precipitation', unit: 'in' },
  dailyrainin: { label: 'Rain today', group: 'precipitation', unit: 'in' },
  batt1volts: { label: 'Station battery', group: 'other', unit: 'V' },
};

const TIMES = new Set(['dateutc', 'dateutc5', 'created_at', 'lastRain']);

/** Parses a public Ambient Weather device (`lightning.ambientweather.net/devices?public.slug=`). */
export function parseAmbientStation(jsonText: string): ParsedStation {
  const doc = JSON.parse(jsonText) as { data?: Array<{ info?: Record<string, unknown>; lastData?: Record<string, unknown>; tz?: string }> };
  const device = doc.data?.[0];
  if (!device) throw new Error('Ambient Weather returned no public device');
  const last = device.lastData ?? {};
  const fields: StationField[] = [];
  const details: StationDetail[] = [];
  const ignored: ParsedStation['ignored'] = [];

  for (const [key, raw] of Object.entries(last)) {
    if (TIMES.has(key)) {
      ignored.push({ sourceKey: `lastData.${key}`, reason: key === 'lastRain' ? 'time of the last rain, shown as a detail' : 'a time stamp, shown as the report time at the top of the page' });
      if (key === 'lastRain' && typeof raw === 'string') details.push({ sourceKey: 'lastData.lastRain', label: 'Last rain', value: new Date(raw).toLocaleString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' ET' });
      continue;
    }
    if (raw === null || raw === undefined || raw === '') continue;
    const known = KNOWN[key];
    const n = numberOrNull(raw);
    fields.push({
      sourceKey: `lastData.${key}`,
      label: known?.label ?? humanize(key),
      group: known?.group ?? 'other',
      value: n !== null ? round2(n) : typeof raw === 'object' ? JSON.stringify(raw) : String(raw),
      unit: known?.unit ?? null,
      primary: known?.primary,
    });
  }

  // The owner describes the station; the location they typed is not checked against a map.
  for (const [key, raw] of Object.entries(device.info ?? {})) {
    if (raw === null || raw === undefined || raw === '') continue;
    if (key === 'coords' && raw && typeof raw === 'object') {
      const c = raw as { location?: string; elevation?: number; coords?: { lat?: number; lon?: number } };
      if (c.location) details.push({ sourceKey: 'info.coords.location', label: 'Place named by the owner', value: c.location });
      if (typeof c.elevation === 'number') details.push({ sourceKey: 'info.coords.elevation', label: 'Elevation the owner listed (meters, not checked)', value: `${Math.round(c.elevation)} m (${Math.round(c.elevation * 3.28084).toLocaleString('en-US')} ft)` });
      if (c.coords?.lat !== undefined && c.coords?.lon !== undefined) details.push({ sourceKey: 'info.coords.coords', label: 'Coordinates the owner listed', value: `${c.coords.lat.toFixed(4)}, ${c.coords.lon.toFixed(4)}` });
      continue;
    }
    if (typeof raw === 'object') {
      ignored.push({ sourceKey: `info.${key}`, reason: 'internal settings of the owner’s account' });
      continue;
    }
    details.push({ sourceKey: `info.${key}`, label: key === 'name' ? 'Name the owner gave it' : humanize(key), value: String(raw) });
  }
  ignored.push({ sourceKey: 'device', reason: 'account fields (id, MAC address, display settings) are not shown' });

  const dateutc = numberOrNull(last.dateutc);
  return { observedAt: dateutc === null ? null : new Date(dateutc).toISOString(), fields, details, ignored };
}
