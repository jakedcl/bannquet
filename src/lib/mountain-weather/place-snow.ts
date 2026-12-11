import { milesBetween } from '@/lib/mountain-weather/geo-miles';
import type { NohrscStationRow } from '@/lib/mountain-weather/parse/nohrsc-stations';

/**
 * The snow-depth chip on a Places row. A measured depth from the nearest snow sensor, shown only when the sensor
 * is close and at a similar height (snow depth changes fast with elevation); otherwise the row shows nothing.
 * Nothing is calculated: the number is the sensor's own report.
 */
export const SNOW_CHIP_RULES = {
  maxMiles: 10,
  maxElevationGapFt: 1500,
  /** A report older than this is not shown. */
  maxAgeHours: 72,
  /** Bare ground is not worth a chip. */
  minInches: 1,
} as const;

export type SnowChip = { inches: number; label: string; distanceMi: number; stationName: string };

export function snowChipAt(
  rows: readonly NohrscStationRow[],
  at: { lat: number; lng: number; elevationFt: number | null },
  now: number = Date.now(),
): SnowChip | null {
  let best: { row: NohrscStationRow; mi: number } | null = null;
  for (const row of rows) {
    if (row.element !== 'snowdepth' || row.amountIn == null) continue;
    const reported = row.reportTimeUtc ? Date.parse(row.reportTimeUtc) : NaN;
    if (!Number.isFinite(reported) || now - reported > SNOW_CHIP_RULES.maxAgeHours * 3_600_000) continue;
    if (at.elevationFt != null && row.elevationFt != null && Math.abs(at.elevationFt - row.elevationFt) > SNOW_CHIP_RULES.maxElevationGapFt) continue;
    const mi = milesBetween(at.lat, at.lng, row.lat, row.lon);
    if (mi > SNOW_CHIP_RULES.maxMiles) continue;
    if (!best || mi < best.mi) best = { row, mi };
  }
  if (!best || (best.row.amountIn ?? 0) < SNOW_CHIP_RULES.minInches) return null;
  const inches = Math.round(best.row.amountIn ?? 0);
  return { inches, label: `${inches} in snow`, distanceMi: Math.round(best.mi), stationName: best.row.name };
}
