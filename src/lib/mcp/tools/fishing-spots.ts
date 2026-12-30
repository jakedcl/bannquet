import { loadCatalogItemById } from '@/lib/catalog/load-by-id';
import { freshwaterSpotOpenHref } from '@/lib/catalog/freshwater-spot-href';
import { queryCatalog } from '@/lib/catalog/query';
import { catalogSaltwaterSpotMayOpen } from '@/lib/fishing/saltwater-spot-catalog';
import { loadSaltwaterPlaceById } from '@/lib/fishing/saltwater-places-load';
import { saltwaterSpotHref } from '@/lib/fishing/saltwater-spot-href';
import { nearestTideWithinCatalog } from '@/lib/fishing/saltwater-tide-link.server';
import { stationFromParamCatalog } from '@/lib/fishing/saltwater-place.server';
import { addCalendarDays, easternDate } from '@/lib/fishing/clock';
import { formatEastern } from '@/lib/fishing/readings';
import { loadTides, nextExtreme } from '@/lib/fishing/tides';
import { milesBetween } from '@/lib/mountain-weather/geo-miles';
import { loadSlimCatalog } from '@/lib/mcp/catalog-slim';
import { bannquetUrl } from '@/lib/mcp/links';
import {
  envelope,
  errorResult,
  okResult,
  runTool,
  sourceOf,
  unknownPlaceResult,
  type McpToolResult,
} from '@/lib/mcp/result';
import type { FishingSpotsInput } from '@/lib/mcp/schemas';
import { rememberTtl } from '@/lib/ttl-memo';
import type { CatalogItem } from '@/lib/catalog/types';

function asItem(row: Awaited<ReturnType<typeof loadSlimCatalog>>[number]): CatalogItem {
  return {
    id: row.id,
    slug: row.slug,
    kind: row.kind,
    name: row.name,
    region: null,
    state: row.state,
    lat: row.lat,
    lng: row.lng,
    elevationFt: row.elevationFt,
    tags: [],
    href: row.href,
    mapHref: null,
    sourceId: row.sourceId,
    where: null,
    meta: {},
    searchText: row.searchText,
  };
}

function metaText(meta: Record<string, unknown>, key: string): string | null {
  const value = meta[key];
  return typeof value === 'string' && value.trim() ? value : null;
}

function freshwaterSpecies(meta: Record<string, unknown>): string | null {
  const direct = metaText(meta, 'species');
  if (direct) return direct;
  const wire = meta.wire;
  if (wire && typeof wire === 'object' && 'species' in wire) {
    const species = (wire as { species?: unknown }).species;
    return typeof species === 'string' && species.trim() ? species : null;
  }
  return null;
}

async function saltwaterTides(lat: number, lon: number, now: number) {
  const tide = await nearestTideWithinCatalog(lat, lon);
  if (!tide) return { tide: null, note: 'No tide station within 15 mi.' };
  const station = await stationFromParamCatalog(tide.station);
  if (!station) return { tide: null, note: 'No tide station within 15 mi.' };
  const begin = easternDate(now);
  const end = addCalendarDays(easternDate(now), 2);
  try {
    const set = await loadTides(station.id, begin, end);
    const upcoming = [];
    let cursor = now;
    const extremes = [...set.extremes];
    for (let i = 0; i < 4; i += 1) {
      const next = nextExtreme(extremes, cursor);
      if (!next) break;
      upcoming.push({
        kind: next.kind === 'H' ? 'High' : 'Low',
        timeEt: formatEastern(new Date(next.time).toISOString()),
        feet: next.feet,
      });
      cursor = next.time + 60_000;
    }
    return {
      tide: { station: station.label, miles: tide.miles, nextTides: upcoming },
      note: null,
    };
  } catch {
    return { tide: { station: station.label, miles: tide.miles, nextTides: [] }, note: 'Tide predictions are unavailable.' };
  }
}

export async function getFishingSpots(input: FishingSpotsInput): Promise<McpToolResult> {
  return runTool(async () => {
    const water = input.water ?? 'both';
    const limit = input.limit ?? 3;
    const cacheKey = `mcp:fish:${water}:${input.query ?? ''}:${input.id ?? ''}:${input.lat ?? ''}:${input.lng ?? ''}:${limit}`;
    return rememberTtl(cacheKey, 10 * 60 * 1000, async () => {
      const notes: string[] = ['Live river flow is on get_river_gauge.'];
      const now = Date.now();
      const freshwater: Record<string, unknown>[] = [];
      const saltwater: Record<string, unknown>[] = [];

      if (input.id) {
        const id = input.id.includes(':') ? input.id : input.id;
        if (water !== 'saltwater') {
          const row = await loadCatalogItemById(id.startsWith('freshwater_spot:') ? id : `freshwater_spot:${id}`);
          const item = row ?? (await loadCatalogItemById(id));
          if (item?.kind === 'freshwater_spot') {
            freshwater.push({
              id: item.id,
              name: item.name,
              state: item.state,
              kind: metaText(item.meta, 'kind') ?? item.kind,
              town: metaText(item.meta, 'town') ?? metaText(item.meta, 'county'),
              species: freshwaterSpecies(item.meta),
              status: metaText(item.meta, 'status'),
              lat: item.lat,
              lng: item.lng,
              bannquetUrl: bannquetUrl(
                freshwaterSpotOpenHref({
                  id: item.id,
                  href: item.href,
                  mapHref: item.mapHref,
                  lat: item.lat,
                  lng: item.lng,
                }),
              ),
            });
          }
        }
        if (water !== 'freshwater') {
          const saltId = id.replace(/^saltwater_spot:/, '');
          const item = await loadCatalogItemById(id.startsWith('saltwater_spot:') ? id : `saltwater_spot:${saltId}`);
          if (item && !catalogSaltwaterSpotMayOpen(saltId, item.meta)) {
            if (freshwater.length === 0) return unknownPlaceResult('fishing spot');
          } else {
            const spot = await loadSaltwaterPlaceById(saltId);
            if (spot) {
              const tides = await saltwaterTides(spot.lat, spot.lon, now);
              if (tides.note) notes.push(tides.note);
              saltwater.push({
                id: spot.id,
                name: spot.name,
                state: spot.stateLabel,
                kind: spot.kind,
                town: spot.town ?? spot.county,
                status: spot.status,
                lat: spot.lat,
                lng: spot.lon,
                bannquetUrl: bannquetUrl(saltwaterSpotHref(spot.id)),
                tide: tides.tide,
              });
            }
          }
        }
        if (freshwater.length === 0 && saltwater.length === 0) return unknownPlaceResult('fishing spot');
      } else {
        const slim = await loadSlimCatalog();
        const kinds = [
          ...(water !== 'saltwater' ? (['freshwater_spot'] as const) : []),
          ...(water !== 'freshwater' ? (['saltwater_spot'] as const) : []),
        ];
        let rows = slim.filter((row) => kinds.includes(row.kind as 'freshwater_spot' | 'saltwater_spot'));
        if (input.query) {
          rows = queryCatalog(rows.map(asItem), { q: input.query, kinds: [...kinds] }).map(
            (item) => rows.find((row) => row.id === item.id)!,
          );
        } else if (input.lat != null && input.lng != null) {
          rows = rows
            .filter((row) => row.lat != null && row.lng != null)
            .map((row) => ({ row, miles: milesBetween(input.lat!, input.lng!, row.lat!, row.lng!) }))
            .sort((a, b) => a.miles - b.miles)
            .map((hit) => hit.row);
        }
        const freshRows = rows.filter((row) => row.kind === 'freshwater_spot').slice(0, limit);
        const saltRows = rows.filter((row) => row.kind === 'saltwater_spot').slice(0, limit);
        for (const row of freshRows) {
          freshwater.push({
            id: row.id,
            name: row.name,
            state: row.state,
            kind: row.kind,
            town: null,
            species: null,
            status: null,
            lat: row.lat,
            lng: row.lng,
            bannquetUrl: bannquetUrl(row.href),
          });
        }
        for (const row of saltRows) {
          const saltId = row.sourceId ?? row.id.replace(/^saltwater_spot:/, '');
          const item = await loadCatalogItemById(row.id);
          if (item && !catalogSaltwaterSpotMayOpen(saltId, item.meta)) continue;
          const tides =
            row.lat != null && row.lng != null ? await saltwaterTides(row.lat, row.lng, now) : { tide: null, note: null };
          if (tides.note) notes.push(tides.note);
          saltwater.push({
            id: saltId,
            name: row.name,
            state: row.state,
            kind: row.kind,
            town: null,
            status: null,
            lat: row.lat,
            lng: row.lng,
            bannquetUrl: bannquetUrl(saltwaterSpotHref(saltId)),
            tide: tides.tide,
          });
        }
      }

      if (freshwater.length === 0 && saltwater.length === 0) {
        return errorResult('No Bannquet fishing spot matched. Try search_places.');
      }

      const path =
        (freshwater[0]?.bannquetUrl as string | undefined)?.replace('https://www.bannquet.com', '') ??
        (saltwater[0]?.bannquetUrl as string | undefined)?.replace('https://www.bannquet.com', '') ??
        '/fishing/freshwater';
      const structured = envelope({
        path,
        sources: [
          sourceOf('Bannquet catalog', new Date().toISOString(), 'ok'),
          ...(saltwater.length ? [sourceOf('NOAA tides', new Date().toISOString(), 'ok')] : []),
        ],
        notes: [...new Set(notes)].slice(0, 6),
        data: { freshwater, saltwater },
      });
      const names = [...freshwater, ...saltwater].map((row) => String(row.name)).slice(0, 4);
      return okResult(`${names.join(', ')}. ${structured.bannquetUrl}`, structured);
    });
  });
}
