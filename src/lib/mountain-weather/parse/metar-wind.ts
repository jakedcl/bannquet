/**
 * Wind from a METAR raw message (the `28054G63KT` group). The NWS observation API often leaves
 * windSpeed, windGust and windDirection empty (QC Z) even when this group is present, as it does
 * for Mount Washington (KMWN). Stations with no raw message, such as MMNV1, are unchanged.
 */

export type MetarWind = {
  /** Degrees the wind blows from; null when the METAR says VRB. */
  directionDeg: number | null;
  variable: boolean;
  speed: number;
  gust: number | null;
  unit: 'KT' | 'MPS';
};

/** The body of the METAR, before remarks, which can contain number groups that are not wind. */
function metarBody(rawMessage: string): string {
  return rawMessage.split(/\bRMK\b/)[0] ?? rawMessage;
}

/**
 * The first wind group in the METAR body: `28054G63KT`, `28056KT`, `VRB05KT`, `00000KT`,
 * or the 3-digit form used at 100 kt and above (`280110G125KT`), including MPS.
 */
export function parseMetarWind(rawMessage: string | null | undefined): MetarWind | null {
  if (!rawMessage) return null;
  const match = metarBody(rawMessage).match(/\s(?:(\d{3})|VRB)(\d{2,3})(?:G(\d{2,3}))?(KT|MPS)\b/i);
  if (!match) return null;
  const directionToken = match[1];
  const speed = Number(match[2]);
  const gust = match[3] != null ? Number(match[3]) : null;
  const unit = match[4].toUpperCase() === 'MPS' ? 'MPS' : 'KT';
  if (!Number.isFinite(speed)) return null;
  return {
    directionDeg: directionToken != null ? Number(directionToken) % 360 : null,
    variable: directionToken == null,
    speed,
    gust: gust != null && Number.isFinite(gust) ? gust : null,
    unit,
  };
}

/** Knots or metres per second → km/h, the unit NWS uses on structured wind fields. */
export function metarSpeedToKmh(value: number, unit: 'KT' | 'MPS'): number {
  return unit === 'MPS' ? value * 3.6 : value * 1.852;
}

type FillableWindField = {
  key: string;
  label: string;
  value: number | string | null;
  unit: string | null;
  qualityControl: string | null;
  qcFailed: boolean;
  observedAt?: string | null;
};

function fieldHasValue(field: FillableWindField | undefined): boolean {
  return Boolean(field) && field!.value !== null && field!.value !== '' && !field!.qcFailed;
}

/**
 * Fills windSpeed, windGust and windDirection when the structured observation left them blank,
 * using the same report's METAR. Existing non-failed values are left alone.
 */
export function fillMissingWindFromMetar<T extends FillableWindField>(
  fields: T[],
  rawMessage: string | null | undefined,
  observedAt?: string | null,
): T[] {
  const wind = parseMetarWind(rawMessage);
  if (!wind) return fields;

  const upsert = (key: string, label: string, value: number, unit: string) => {
    const existing = fields.find((f) => f.key === key);
    if (fieldHasValue(existing)) return;
    const next = {
      key,
      label,
      value,
      unit,
      qualityControl: null,
      qcFailed: false,
      ...(observedAt ? { observedAt } : {}),
    } as T;
    if (existing) Object.assign(existing, next);
    else fields.push(next);
  };

  upsert('windSpeed', 'Wind speed', metarSpeedToKmh(wind.speed, wind.unit), 'km/h');
  if (wind.gust != null) upsert('windGust', 'Wind gust', metarSpeedToKmh(wind.gust, wind.unit), 'km/h');
  if (wind.directionDeg != null) upsert('windDirection', 'Wind direction', wind.directionDeg, '°');
  return fields;
}
