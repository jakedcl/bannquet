/**
 * Helpers for reading NWS gridpoint time series (forecast numbers only).
 * Bannquet never calculates a feels-like: forecast UIs use NWS `apparentTemperature`;
 * station UIs show only what an instrument reports.
 */
type GridEntry = { validTime?: string; value?: number | null };

export function hoursIn(duration: string): number {
  const match = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$/.exec(duration);
  if (!match) return 0;
  return Number(match[1] ?? 0) * 24 + Number(match[2] ?? 0) + Number(match[3] ?? 0) / 60;
}

/**
 * NWS gridpoint series are ISO intervals ("2026-11-04T00:00:00+00:00/PT2H").
 * Pick the value valid right now, not the first one in the series, which can
 * be hours old. Falls back to the first value that has a number.
 */
export function gridValueAt(values: readonly GridEntry[] | undefined, now = Date.now()): number | null {
  if (!values?.length) return null;
  const current = values.find((entry) => {
    const [start, duration] = (entry.validTime ?? '').split('/');
    const startMs = Date.parse(start ?? '');
    const spanMs = hoursIn(duration ?? '') * 3_600_000;
    return Number.isFinite(startMs) && now >= startMs && now < startMs + spanMs;
  });
  const entry = current && typeof current.value === 'number' ? current : values.find((item) => typeof item.value === 'number');
  return entry && typeof entry.value === 'number' && Number.isFinite(entry.value) ? entry.value : null;
}

/** NWS grid `apparentTemperature` for the current hour (°F after unit conversion). */
export function forecastFeelsLikeF(apparentTemperatureF: number | null | undefined): number | null {
  if (apparentTemperatureF == null || !Number.isFinite(apparentTemperatureF)) return null;
  return Math.round(apparentTemperatureF);
}