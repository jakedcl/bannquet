/**
 * What a station page shows. Every parser turns every key of its source's
 * response into a field or a detail, or names the key in `ignored` with a
 * reason. Nothing is dropped silently (a test per source checks this).
 */
export type FieldGroup =
  | 'temperature'
  | 'wind'
  | 'moisture'
  | 'pressure'
  | 'precipitation'
  | 'snow'
  | 'soil'
  | 'road'
  | 'sun'
  | 'other';

export const FIELD_GROUPS: Array<{ id: FieldGroup; title: string }> = [
  { id: 'temperature', title: 'Temperature' },
  { id: 'wind', title: 'Wind' },
  { id: 'moisture', title: 'Humidity and dew point' },
  { id: 'pressure', title: 'Pressure' },
  { id: 'precipitation', title: 'Precipitation' },
  { id: 'snow', title: 'Snow' },
  { id: 'soil', title: 'Soil' },
  { id: 'road', title: 'Road surface' },
  { id: 'sun', title: 'Sun' },
  { id: 'other', title: 'Other readings' },
];

export type StationField = {
  /** The key in the source's response this came from. */
  sourceKey: string;
  label: string;
  group: FieldGroup;
  value: number | string;
  /** Shown after the value: "°F", "mph", "in". */
  unit: string | null;
  /** Which sensor, when a station has several for one measurement. */
  sensor?: string | null;
  /** The sensor the stations table uses. */
  primary?: boolean;
  /** When this value was taken, if it differs from the station's newest report. */
  observedAt?: string | null;
  qc?: 'ok' | 'failed' | 'unchecked';
};

export type StationDetail = { sourceKey: string; label: string; value: string };

export type ParsedStation = {
  observedAt: string | null;
  fields: StationField[];
  details: StationDetail[];
  /** Keys deliberately not shown, with why. */
  ignored: Array<{ sourceKey: string; reason: string }>;
};

/** "wind_speed_peak" and "windSpeedPeak" both become "Wind speed peak". */
export function humanize(key: string): string {
  const words = key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim()
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export const round1 = (n: number) => Math.round(n * 10) / 10;
export const round2 = (n: number) => Math.round(n * 100) / 100;

export const cToF = (c: number) => round1(c * 1.8 + 32);
export const mpsToMph = (v: number) => round1(v * 2.236936);
export const knotsToMph = (v: number) => round1(v * 1.150779);
export const kmhToMph = (v: number) => round1(v * 0.621371);
export const mmToIn = (v: number) => round2(v / 25.4);
export const paToInHg = (v: number) => round2(v / 3386.389);
export const metersToMiles = (v: number) => round1(v / 1609.344);

/** A value from a source that may send blanks, "--" or a non-number. */
export function numberOrNull(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string') {
    const t = value.trim();
    if (t === '' || t === '--' || t.toLowerCase() === 'nan') return null;
    const n = Number(t);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

/** Date text for the details list: "Aug 7, 2024". */
export function dateText(value: string | number | null | undefined): string | null {
  if (value === null || value === undefined || value === '') return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-US', { timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric' });
}
