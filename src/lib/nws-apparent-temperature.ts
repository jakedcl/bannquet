/**
 * Official NWS apparent temperature helpers for forecast matrix fallback when
 * gridpoint time series omit wind chill, heat index, or apparent temperature.
 *
 * Wind chill: NWS/WG formula (2001), valid for T <= 50°F and sustained wind > 3 mph.
 *   https://www.weather.gov/safety/cold-wind-chill
 * Heat index: Rothfusz regression (NWS SR 90-23) with low-RH and high-RH adjustments;
 *   Steadman simple formula when the Rothfusz average is below 80°F.
 *   https://www.wpc.ncep.noaa.gov/html/heatindex_equation.shtml
 * When neither wind chill nor heat index applies, apparent temperature is air temperature.
 */

/** NWS wind chill in °F; null when inputs are missing or conditions do not apply. */
export function nwsWindChillF(temperatureF: number, windMph: number): number | null {
  if (!Number.isFinite(temperatureF) || !Number.isFinite(windMph)) return null;
  if (temperatureF > 50 || windMph <= 3) return null;
  const v16 = windMph ** 0.16;
  const wc = 35.74 + 0.6215 * temperatureF - 35.75 * v16 + 0.4275 * temperatureF * v16;
  return Math.round(wc);
}

/** NWS heat index in °F; null when RH is unknown or T < 80°F or RH < 40%. */
export function nwsHeatIndexF(temperatureF: number, relativeHumidityPct: number | null): number | null {
  if (!Number.isFinite(temperatureF) || temperatureF < 80) return null;
  if (relativeHumidityPct == null || !Number.isFinite(relativeHumidityPct) || relativeHumidityPct < 40) {
    return null;
  }
  const T = temperatureF;
  const RH = relativeHumidityPct;
  const simple = 0.5 * (T + 61.0 + (T - 68.0) * 1.2 + RH * 0.094);
  const avg = (simple + T) / 2;
  if (avg < 80) return Math.round(avg);

  let hi =
    -42.379 +
    2.04901523 * T +
    10.14333127 * RH -
    0.22475541 * T * RH -
    0.00683783 * T * T -
    0.05481717 * RH * RH +
    0.00122874 * T * T * RH +
    0.00085282 * T * RH * RH -
    0.00000199 * T * T * RH * RH;

  if (RH < 13 && T >= 80 && T <= 112) {
    hi -= ((13 - RH) / 4) * Math.sqrt((17 - Math.abs(T - 95)) / 17);
  } else if (RH > 85 && T >= 80 && T <= 87) {
    hi += ((RH - 85) / 10) * ((87 - T) / 5);
  }
  return Math.round(hi);
}

/**
 * NWS-style apparent temperature for one forecast hour: grid wind chill / heat index
 * when the pipeline already has them; otherwise the official formulas above, else T.
 */
export function nwsApparentTemperatureF(
  temperatureF: number | null,
  windMph: number | null,
  relativeHumidityPct: number | null,
): number | null {
  if (temperatureF == null || !Number.isFinite(temperatureF)) return null;
  const wc =
    windMph != null && Number.isFinite(windMph) ? nwsWindChillF(temperatureF, windMph) : null;
  if (wc != null) return wc;
  const hi = nwsHeatIndexF(temperatureF, relativeHumidityPct);
  if (hi != null) return hi;
  return Math.round(temperatureF);
}