import { resolveMountainPageCatalog } from '@/lib/mountains/mountain-page-catalog';
import { milesBetween } from '@/lib/mountain-weather/geo-miles';
import { readIemLsrSnow } from '@/lib/mountain-weather/readers/iem-lsr-snow';
import { readNohrscStationSnowdepth } from '@/lib/mountain-weather/readers/nohrsc-station-snowdepth';
import { canonicalPlaceId, placeHref, RETIRED_PLACE_IDS } from '@/lib/mountain-weather/slugs';
import { envelope, errorResult, okResult, runTool, sourceOf, unknownPlaceResult, updatedAgo, type McpToolResult } from '@/lib/mcp/result';
import type { SnowReportsInput } from '@/lib/mcp/schemas';
import { rememberTtl } from '@/lib/ttl-memo';

function stripPrefix(place: string): string {
  return place.replace(/^(mountain|peak):/i, '').trim();
}

function tenth(miles: number): number {
  return Math.round(miles * 10) / 10;
}

export async function getSnowReports(input: SnowReportsInput): Promise<McpToolResult> {
  return runTool(async () => {
    const radiusMi = input.radiusMi ?? 15;
    const limit = input.limit ?? 20;
    let lat = input.lat;
    let lng = input.lng;
    let path = '/';

    if (input.place) {
      const raw = stripPrefix(input.place);
      if (raw in RETIRED_PLACE_IDS) {
        return errorResult(`${raw} was retired. Try ${RETIRED_PLACE_IDS[raw]} or search_places.`);
      }
      const catalog = await resolveMountainPageCatalog(canonicalPlaceId(raw));
      if (!catalog) return unknownPlaceResult('mountain or peak');
      lat = catalog.lat;
      lng = catalog.lng;
      path = placeHref(catalog.id);
    }

    if (lat == null || lng == null) return errorResult('Provide place, or lat and lng.');

    const cacheKey = `mcp:snow:${lat.toFixed(3)}:${lng.toFixed(3)}:${radiusMi}:${limit}`;
    return rememberTtl(cacheKey, 60 * 60 * 1000, async () => {
      const notes: string[] = [];
      const [table, lsr] = await Promise.allSettled([
        readNohrscStationSnowdepth(),
        readIemLsrSnow(),
      ]);
      const reports: Array<{
        station: string;
        source: string;
        observedAt: string | null;
        updatedAgo: string | null;
        distanceMi: number;
        newSnowIn: number | null;
        snowDepthIn: number | null;
        kind: 'manual' | 'measured';
      }> = [];

      if (table.status === 'fulfilled' && table.value.data) {
        const byStation = new Map<string, { name: string; lat: number; lon: number; observedAt: string | null; depth: number | null; snow: number | null; source: string }>();
        for (const row of table.value.data) {
          if (row.source !== 'COCORAHS') continue;
          const miles = milesBetween(lat!, lng!, row.lat, row.lon);
          if (miles > radiusMi) continue;
          const current = byStation.get(row.stationId) ?? {
            name: row.name,
            lat: row.lat,
            lon: row.lon,
            observedAt: row.reportTimeUtc,
            depth: null,
            snow: null,
            source: 'CoCoRaHS',
          };
          if (row.element === 'snowdepth') current.depth = row.amountIn;
          if (row.element === 'snowfall') current.snow = row.amountIn;
          current.observedAt = row.reportTimeUtc ?? current.observedAt;
          byStation.set(row.stationId, current);
        }
        for (const [id, row] of byStation) {
          reports.push({
            station: row.name || id,
            source: 'CoCoRaHS volunteer via NOHRSC',
            observedAt: row.observedAt,
            updatedAgo: updatedAgo(row.observedAt),
            distanceMi: tenth(milesBetween(lat!, lng!, row.lat, row.lon)),
            newSnowIn: row.snow,
            snowDepthIn: row.depth,
            kind: 'manual',
          });
        }
      } else {
        notes.push('The NOHRSC snow table, which carries CoCoRaHS depths, is unavailable.');
      }

      if (lsr.status === 'fulfilled' && lsr.value.data) {
        for (const event of lsr.value.data) {
          if (!/cocorahs/i.test(event.source ?? '')) continue;
          const miles = milesBetween(lat!, lng!, event.lat, event.lon);
          if (miles > radiusMi) continue;
          reports.push({
            station: event.city ?? event.county ?? 'CoCoRaHS report',
            source: 'CoCoRaHS via IEM storm reports',
            observedAt: event.valid,
            updatedAgo: updatedAgo(event.valid),
            distanceMi: tenth(miles),
            newSnowIn: event.magnitude,
            snowDepthIn: null,
            kind: 'manual',
          });
        }
      }

      reports.sort((a, b) => a.distanceMi - b.distanceMi || (b.observedAt ?? '').localeCompare(a.observedAt ?? ''));
      const trimmed = reports.slice(0, limit);
      if (trimmed.length === 0) notes.push('No CoCoRaHS snow reports in that radius.');

      const sources = [];
      if (table.status === 'fulfilled') sources.push(sourceOf('NOHRSC / CoCoRaHS', table.value.issuedAt, table.value.status));
      else sources.push(sourceOf('NOHRSC / CoCoRaHS', null, 'error'));
      if (lsr.status === 'fulfilled') {
        sources.push(sourceOf('IEM storm reports', lsr.value.issuedAt, lsr.value.status));
      } else {
        sources.push(sourceOf('IEM storm reports', null, 'error'));
      }

      const structured = envelope({
        path,
        sources,
        notes,
        data: { reports: trimmed },
      });
      const summary =
        trimmed.length === 0
          ? `No CoCoRaHS snow reports within ${radiusMi} mi. ${structured.bannquetUrl}`
          : `${trimmed.length} CoCoRaHS snow report${trimmed.length === 1 ? '' : 's'} within ${radiusMi} mi. Observer reports, not automated sensors. ${structured.bannquetUrl}`;
      return okResult(summary, structured);
    });
  });
}
