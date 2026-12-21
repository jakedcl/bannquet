import type { RecPlaceSlice } from '@/lib/mountain-weather/rec-types';
import type { SourceResult } from '@/lib/mountain-weather/source-types';

export type RecBandElevation =
  | { kind: 'above'; minFt: number }
  | { kind: 'between'; minFt: number; maxFt: number }
  | { kind: 'unknown'; preferSummit: boolean };

/** Parse elevation thresholds from an REC section title or binding label. */
export function parseRecBandElevation(title: string | null | undefined): RecBandElevation {
  const t = (title ?? '').toLowerCase();
  const above = t.match(/above\s+([\d,]+)\s*(?:feet|ft)\b/);
  if (above) {
    return { kind: 'above', minFt: Number.parseInt(above[1].replace(/,/g, ''), 10) };
  }
  const between =
    t.match(/between\s+([\d,]+)\s+and\s+([\d,]+)\s*(?:feet|ft)\b/) ??
    t.match(/([\d,]+)\s*(?:feet|ft)\s+to\s+([\d,]+)\s*(?:feet|ft)\b/);
  if (between) {
    const a = Number.parseInt(between[1].replace(/,/g, ''), 10);
    const b = Number.parseInt(between[2].replace(/,/g, ''), 10);
    return { kind: 'between', minFt: Math.min(a, b), maxFt: Math.max(a, b) };
  }
  return { kind: 'unknown', preferSummit: /\bsummit/.test(t) };
}

function recSliceTitle(result: SourceResult<RecPlaceSlice>): string {
  const data = result.data!;
  return (
    data.matchedSectionTitle ??
    data.section.theTitle ??
    data.section.ellipsisTitle ??
    data.section.zoneHeader ??
    data.sectionMatch ??
    ''
  );
}

function placeMatchesBand(elevationFt: number, band: RecBandElevation): boolean {
  if (band.kind === 'above') return elevationFt >= band.minFt;
  if (band.kind === 'between') return elevationFt >= band.minFt && elevationFt <= band.maxFt;
  return false;
}

function bandMinFt(band: RecBandElevation): number {
  if (band.kind === 'above' || band.kind === 'between') return band.minFt;
  return -1;
}

function recSliceHasContent(result: SourceResult<RecPlaceSlice>): boolean {
  return (
    result.status !== 'error' &&
    Boolean(result.data) &&
    (result.data!.section.periods.length > 0 || result.data!.section.bands.length > 0)
  );
}

function pickFallbackBand(ok: SourceResult<RecPlaceSlice>[]): SourceResult<RecPlaceSlice> {
  const summit = ok.find((r) => parseRecBandElevation(recSliceTitle(r)).kind === 'unknown' && /\bsummit/i.test(recSliceTitle(r)));
  return summit ?? ok[0];
}

/**
 * When a place binds multiple REC elevation bands, keep the single band that best
 * matches the place elevation (highest qualifying threshold).
 */
export function pickRecBandForPlace(
  results: SourceResult<RecPlaceSlice>[] | null | undefined,
  placeElevationFt: number | null | undefined,
): SourceResult<RecPlaceSlice>[] {
  if (!results?.length) return [];
  const ok = results.filter(recSliceHasContent);
  if (ok.length <= 1) return ok;

  const elev = placeElevationFt != null && Number.isFinite(placeElevationFt) ? placeElevationFt : null;

  if (elev === null) {
    return [pickFallbackBand(ok)];
  }

  const matching = ok.filter((r) => {
    const band = parseRecBandElevation(recSliceTitle(r));
    if (band.kind === 'unknown') return band.preferSummit;
    return placeMatchesBand(elev, band);
  });

  const pool = matching.length > 0 ? matching : ok;
  pool.sort((a, b) => bandMinFt(parseRecBandElevation(recSliceTitle(b))) - bandMinFt(parseRecBandElevation(recSliceTitle(a))));
  return [pool[0]];
}