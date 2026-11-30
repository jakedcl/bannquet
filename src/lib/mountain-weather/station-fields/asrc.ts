import { parseAsrcTime } from '@/lib/mountain-weather/readers/asrc-whiteface-summit';
import { type FieldGroup, type ParsedStation, type StationField, humanize, numberOrNull } from './types';

function groupOf(key: string): FieldGroup {
  const k = key.toLowerCase();
  if (k.includes('chill') || k.includes('temp')) return 'temperature';
  if (k.includes('gust') || k.startsWith('ws') || k.includes('wind')) return 'wind';
  if (k.includes('hum')) return 'moisture';
  if (k.includes('press')) return 'pressure';
  return 'other';
}

function unitFromKey(key: string, declared: unknown): string | null {
  if (typeof declared === 'string' && declared.trim() !== '') return declared.replace(/&deg;/g, '°');
  if (/_degF$|_F$/.test(key)) return '°F';
  if (/_degC$|_C$/.test(key)) return '°C';
  if (/_mph$/.test(key)) return 'mph';
  if (/_kph$/.test(key)) return 'km/h';
  if (/_mps$/.test(key)) return 'm/s';
  return null;
}

const PRIMARY = new Set(['Temp_degF', 'WindChill_F', 'WS_mph']);

/**
 * Parses the UAlbany Whiteface summit JSON. Every top-level key is shown: an
 * object with a `value` becomes a reading (with its `units` if it sends them),
 * and a plain value becomes one too. No real response has been seen yet, so
 * this is deliberately generic.
 */
export function parseAsrcStation(jsonText: string): ParsedStation {
  const doc = JSON.parse(jsonText) as Record<string, unknown>;
  const fields: StationField[] = [];
  let observedAt: string | null = null;
  for (const [key, raw] of Object.entries(doc)) {
    const field = raw && typeof raw === 'object' ? (raw as { value?: unknown; units?: unknown }) : { value: raw, units: undefined };
    const value = field.value;
    if (key === 'DateTime') {
      observedAt = parseAsrcTime(value);
      continue;
    }
    if (value === null || value === undefined || value === '' || value === '--') continue;
    const n = numberOrNull(value);
    fields.push({
      sourceKey: key,
      label: humanize(key.replace(/_(degF|degC|F|C|mph|kph|mps)$/, '')) + (/_degC$|_C$/.test(key) ? ' (°C)' : /_kph$/.test(key) ? ' (km/h)' : ''),
      group: groupOf(key),
      value: n !== null ? n : String(value),
      unit: unitFromKey(key, field.units),
      primary: PRIMARY.has(key),
    });
  }
  return { observedAt, fields, details: [], ignored: [{ sourceKey: 'DateTime', reason: "shown as the report time at the top of the page" }] };
}
