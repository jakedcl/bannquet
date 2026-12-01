/** ngTMDD / NTCIP ESS: temperatures are integer tenths of °C. */

export type DecodedQuantity = {
  raw: number | null;
  display: string | null;
  note: string;
};

function tmddTempTenthsC(raw: unknown): DecodedQuantity {
  const n = Number(raw);
  if (!Number.isFinite(n)) return { raw: null, display: null, note: 'Missing' };
  const c = n / 10;
  const f = (c * 9) / 5 + 32;
  return {
    raw: n,
    display: `${f.toFixed(1)}°F (${c.toFixed(1)}°C)`,
    note: 'TMDD tenths °C (ngTMDD / NTCIP 1204 metric)',
  };
}

/** Visibility in XML appears as meters (e.g. 20000 = 20 km). */
function tmddVisibilityMeters(raw: unknown): DecodedQuantity {
  const n = Number(raw);
  if (!Number.isFinite(n)) return { raw: null, display: null, note: 'Missing' };
  const mi = n / 1609.344;
  return {
    raw: n,
    display: `${mi.toFixed(1)} mi (${n} m)`,
    note: 'Meters in C2C ESS',
  };
}

/** Barometric pressure tenths of hPa (e.g. 9987 → 998.7 hPa). */
function tmddPressureTenthsHpa(raw: unknown): DecodedQuantity {
  const n = Number(raw);
  if (!Number.isFinite(n)) return { raw: null, display: null, note: 'Missing' };
  const hpa = n / 10;
  const inHg = hpa * 0.02953;
  return {
    raw: n,
    display: `${hpa.toFixed(1)} hPa (${inHg.toFixed(2)} inHg)`,
    note: 'Tenths of hPa',
  };
}

/**
 * NE Compass essData windSpeed is in tenths of a metre per second, like the temperatures (tenths of °C) and pressure
 * (tenths of hPa) in the same feed: the NTCIP 1204 road-weather standard. An earlier version showed the raw number as
 * mph (Franconia Notch read "109 mph"). Checked 2026-12-01 against the same stations on IEM, which states its units:
 * Compass 112 at Franconia Notch is 11.2 m/s = 21.8 kt, and IEM had 21.0 kt; 17 of 18 NH stations agreed within
 * rounding (IEM sends whole m/s). Converted to mph here; nothing else is done to the number.
 */
const MPH_PER_MPS = 2.2369363;
/** Wind speed as a number of mph (unrounded), or null when the feed sent none. */
export function compassWindMphValue(raw: unknown): number | null {
  const n = Number(raw);
  return raw === null || raw === undefined || raw === '' || !Number.isFinite(n) ? null : n * 0.1 * MPH_PER_MPS;
}

/** Visibility in miles from the feed's metres, or null. */
export function compassVisibilityMiles(raw: unknown): number | null {
  const n = Number(raw);
  return raw === null || raw === undefined || raw === '' || !Number.isFinite(n) ? null : n / 1609.344;
}

function compassWindMph(raw: unknown): DecodedQuantity {
  const n = Number(raw);
  if (!Number.isFinite(n)) return { raw: null, display: null, note: 'Missing' };
  const mph = Math.round(n * 0.1 * MPH_PER_MPS);
  return {
    raw: n,
    display: `${mph} mph`,
    note: 'Tenths of a metre per second in NE Compass essData, converted to mph',
  };
}

function tmddPrecipRate(raw: unknown): DecodedQuantity {
  const n = Number(raw);
  if (!Number.isFinite(n)) return { raw: null, display: null, note: 'Missing' };
  return {
    raw: n,
    display: `${n} (XML precipRate units)`,
    note: 'Raw precipRate; verify against ICD when non-zero',
  };
}

export type CompassEssFields = {
  airTemp: DecodedQuantity;
  pavementTemp: DecodedQuantity;
  dewPoint: DecodedQuantity;
  subsurfaceTemp: DecodedQuantity;
  visibility: DecodedQuantity;
  barometricPressure: DecodedQuantity;
  windSpeed: DecodedQuantity;
  precipRate: DecodedQuantity;
};

export function decodeCompassEssFields(row: Record<string, unknown>): CompassEssFields {
  return {
    airTemp: tmddTempTenthsC(row.airTemp),
    pavementTemp: tmddTempTenthsC(row.pavementTemp),
    dewPoint: tmddTempTenthsC(row.dewPoint),
    subsurfaceTemp: tmddTempTenthsC(row.subsurfaceTemp),
    visibility: tmddVisibilityMeters(row.visibility),
    barometricPressure: tmddPressureTenthsHpa(row.barometricPressure),
    windSpeed: compassWindMph(row.windSpeed),
    precipRate: tmddPrecipRate(row.precipRate),
  };
}

export function tmddAirTempFahrenheit(raw: unknown): number | null {
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  const c = n / 10;
  return Math.round(((c * 9) / 5 + 32) * 10) / 10;
}