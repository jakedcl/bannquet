import { type FieldGroup, type ParsedStation, type StationDetail, type StationField, humanize, numberOrNull, round2 } from './types';

const KNOWN: Record<string, { label: string; group: FieldGroup; unit: string | null; primary?: boolean }> = {
  snow: { label: 'Snowfall, last day', group: 'snow', unit: 'in' },
  snowd: { label: 'Snow depth', group: 'snow', unit: 'in', primary: true },
  snoww: { label: 'Water in the snow on the ground', group: 'snow', unit: 'in' },
  tmpf: { label: 'Temperature at report time', group: 'temperature', unit: '°F' },
  max_tmpf: { label: 'High, observation day', group: 'temperature', unit: '°F' },
  min_tmpf: { label: 'Low, observation day', group: 'temperature', unit: '°F' },
  dwpf: { label: 'Dew point', group: 'moisture', unit: '°F' },
  relh: { label: 'Relative humidity', group: 'moisture', unit: '%' },
  sknt: { label: 'Wind speed', group: 'wind', unit: 'kt' },
  drct: { label: 'Wind direction', group: 'wind', unit: '°' },
  gust: { label: 'Wind gust', group: 'wind', unit: 'kt' },
  vsby: { label: 'Visibility', group: 'other', unit: 'mi' },
  pday: { label: 'Precipitation, observation day', group: 'precipitation', unit: 'in' },
  ob_pday: { label: 'Precipitation, as the observer reported it', group: 'precipitation', unit: 'in' },
  ob_pmonth: { label: 'Precipitation, this month (observer)', group: 'precipitation', unit: 'in' },
  s_pmonth: { label: 'Precipitation, this month', group: 'precipitation', unit: 'in' },
  pres: { label: 'Pressure', group: 'pressure', unit: 'inHg' },
  mslp: { label: 'Sea-level pressure', group: 'pressure', unit: 'mb' },
};

const DETAILS: Record<string, string> = {
  station: 'Station ID',
  name: 'Name in NWS records',
  county: 'County',
  state: 'State',
  network: 'Network',
  local_date: 'Observation date',
  lat: 'Latitude',
  lon: 'Longitude',
  raw: 'Raw report',
};

/**
 * Parses one row of IEM's cooperative-observer feed (an object, not the whole
 * list). Every key with a value becomes a field or a detail; an observer who
 * sent only a few leaves the rest off.
 */
export function parseCoopStation(rowText: string): ParsedStation {
  const row = JSON.parse(rowText) as Record<string, unknown>;
  const fields: StationField[] = [];
  const details: StationDetail[] = [];
  const ignored: ParsedStation['ignored'] = [];

  for (const [key, raw] of Object.entries(row)) {
    if (key === 'utc_valid') {
      ignored.push({ sourceKey: key, reason: 'the report time, shown at the top of the page' });
      continue;
    }
    if (key === 'local_valid') {
      if (typeof raw === 'string' && raw) details.push({ sourceKey: key, label: 'Observer’s local time of the report', value: raw.replace('T', ' ') });
      continue;
    }
    if (raw === null || raw === undefined || raw === '' || (Array.isArray(raw) && raw.every((item) => item === null || item === ''))) continue;
    if (key in DETAILS) {
      details.push({ sourceKey: key, label: DETAILS[key], value: String(raw) });
      continue;
    }
    const known = KNOWN[key];
    const n = numberOrNull(raw);
    if (key === 'ob_pday' && n !== null && n === numberOrNull(row.pday)) {
      ignored.push({ sourceKey: key, reason: 'same daily precipitation as pday' });
      continue;
    }
    fields.push({
      sourceKey: key,
      label: known?.label ?? humanize(key),
      group: known?.group ?? 'other',
      value: n !== null ? round2(n) : typeof raw === 'object' ? JSON.stringify(raw) : String(raw),
      unit: known?.unit ?? null,
      primary: known?.primary,
    });
  }
  details.push({
    sourceKey: 'observer',
    label: 'About observer reports',
    value: 'A person measures and reports once a day, mostly around 7 AM, and some observers report only in winter. The numbers are the day’s report, not a live reading.',
  });
  const utc = typeof row.utc_valid === 'string' ? Date.parse(row.utc_valid) : NaN;
  return { observedAt: Number.isNaN(utc) ? null : new Date(utc).toISOString(), fields, details, ignored };
}
