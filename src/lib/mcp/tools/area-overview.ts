import { webcamCatalog } from '@/lib/catalog/load-webcams.server';
import { easternMonthDay, loadDailyMedians } from '@/lib/fishing/daily-stats';
import { withVerdicts } from '@/lib/fishing/flow-verdict';
import { parseGaugeNumber, usgsReadingStatus } from '@/lib/fishing/readings';
import { loadMountainGauges } from '@/lib/fishing/usgs';
import { loadMountainConditionsReport, type MeasuredStation } from '@/lib/mountain-weather/measured-conditions';
import { stationsForPlace, type PlaceStationLink } from '@/lib/mountain-weather/place-stations';
import { webcamPosition } from '@/lib/mountain-weather/place-webcams';
import { loadMountainStates } from '@/lib/mountain-weather/places';
import { readNwsGridBaseline } from '@/lib/mountain-weather/readers/nws-grid-baseline';
import { placeHref } from '@/lib/mountain-weather/slugs';
import { stationDirectory } from '@/lib/mountain-weather/station-directory';
import { stationLocation } from '@/lib/mountain-weather/station-locations';
import { webcamPagePath } from '@/lib/mountain-weather/webcam-links';
import {
  inCircle,
  knownAreaNames,
  milesFromCenter,
  resolveArea,
  stationWhere,
  windNumber,
  type AreaPoint,
  type AreaSection,
  type ResolvedArea,
} from '@/lib/mcp/area';
import { loadSlimCatalog } from '@/lib/mcp/catalog-slim';
import { bannquetUrl } from '@/lib/mcp/links';
import { mapLimit, rememberUnlessPartial, withDeadline } from '@/lib/mcp/memo';
import { envelope, errorResult, okResult, runTool, sourceOf, updatedAgo, type McpSource, type McpToolResult } from '@/lib/mcp/result';
import type { AreaOverviewInput } from '@/lib/mcp/schemas';

/** Most mountains one area call reads. The biggest Bannquet range (Adirondacks) has 27. */
export const AREA_MAX_MOUNTAINS = 40;
export const AREA_DEFAULT_LIMIT = 15;
const NWS_DEADLINE_MS = 9_000;
const STATIONS_DEADLINE_MS = 15_000;
const NWS_CONCURRENCY = 6;

async function areaSections(): Promise<AreaSection[]> {
  const states = await loadMountainStates();
  return states.flatMap((state) =>
    state.sections.map((section) => ({
      state: state.code,
      stateName: state.name,
      id: section.id,
      title: section.title,
      places: section.places.map((p) => ({ id: p.id, name: p.name, lat: p.lat, lng: p.lng, elevationFt: p.elevationFt, isBase: p.isBase })),
    })),
  );
}

/** Named points for "near Lake Placid" style areas: Bannquet places, catalog rows and weather stations. */
async function areaPoints(sections: AreaSection[]): Promise<AreaPoint[]> {
  const points: AreaPoint[] = sections.flatMap((s) => s.places.map((p) => ({ name: p.name, lat: p.lat, lng: p.lng })));
  try {
    for (const row of await loadSlimCatalog()) {
      if (row.lat != null && row.lng != null) points.push({ name: row.name, lat: row.lat, lng: row.lng });
    }
  } catch {
    // Catalog down: places alone still resolve.
  }
  try {
    for (const station of await stationDirectory()) {
      const loc = await stationLocation(station.id);
      if (loc) points.push({ name: station.name, lat: loc.lat, lng: loc.lon });
    }
  } catch {
    // Station directory down.
  }
  return points;
}

function round(value: number | null | undefined, step = 1): number | null {
  if (value == null || !Number.isFinite(value)) return null;
  return Math.round(value / step) * step;
}

type MountainRow = {
  id: string;
  name: string;
  ft: number | null;
  base?: true;
  summitStation: boolean;
  station: {
    name: string;
    by: string;
    where: string;
    tF: number | null;
    windMph: number | null;
    gustMph: number | null;
    snowIn: number | null;
    ago: string | null;
    stale?: true;
  } | null;
  nws: { tF: number | null; wind: string | null; gustMph: number | null; sky: string | null } | null;
  url: string;
};

function stationRow(link: PlaceStationLink, reading: MeasuredStation | undefined): NonNullable<MountainRow['station']> {
  const stale = !reading || reading.stale || Boolean(reading.fromStore);
  return {
    name: reading?.name ?? link.station.name,
    by: reading?.source ?? link.station.source,
    where: stationWhere(link, link.station.tag),
    tF: reading?.temperature ?? null,
    windMph: reading?.windSpeed ?? null,
    gustMph: reading?.windGust ?? null,
    snowIn: reading?.snowDepthIn ?? null,
    ago: updatedAgo(reading?.observedAt),
    ...(stale ? { stale: true as const } : {}),
  };
}

function sortMountains(rows: MountainRow[], sortBy: string): MountainRow[] {
  const last = (v: number | null, dir: 1 | -1) => (v == null ? Infinity : dir * v);
  const by: Record<string, (row: MountainRow) => number> = {
    wind: (r) => last(windNumber(r.nws?.wind) ?? r.nws?.gustMph ?? null, -1),
    gust: (r) => last(r.nws?.gustMph ?? null, -1),
    cold: (r) => last(r.nws?.tF ?? null, 1),
    warm: (r) => last(r.nws?.tF ?? null, -1),
    snow: (r) => last(r.station && !r.station.stale ? r.station.snowIn : null, -1),
    elevation: (r) => last(r.ft, -1),
  };
  const key = by[sortBy];
  return [...rows].sort((a, b) => (key ? key(a) - key(b) : 0) || a.name.localeCompare(b.name));
}

async function mountainsOverview(area: ResolvedArea, sections: AreaSection[], input: AreaOverviewInput) {
  const notes: string[] = [];
  const sources: McpSource[] = [];
  const pool = area.sections.length > 0 ? area.sections : sections;
  const seen = new Set<string>();
  let places = pool
    .flatMap((s) => s.places)
    .filter((p) => (area.sections.length > 0 ? true : inCircle(area, p.lat, p.lng)))
    .filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)));
  if (places.length > AREA_MAX_MOUNTAINS) {
    notes.push(`Area has ${places.length} mountains; read the ${AREA_MAX_MOUNTAINS} highest. Use a smaller area for the rest.`);
    places = [...places].sort((a, b) => (b.elevationFt ?? 0) - (a.elevationFt ?? 0)).slice(0, AREA_MAX_MOUNTAINS);
  }

  const layouts = await Promise.all(
    places.map(async (p) => {
      const layout = await stationsForPlace({ lat: p.lat, lng: p.lng, elevationFt: p.elevationFt, isBase: p.isBase });
      const candidates = [...layout.atPlace, layout.closestInElevation, layout.nearest].filter(
        (link): link is PlaceStationLink => link != null,
      );
      return { place: p, layout, candidates };
    }),
  );
  const only = new Set(layouts.flatMap((l) => l.candidates.map((link) => link.station.id)));
  const report = await withDeadline(
    loadMountainConditionsReport({ only, storedFallback: true }).then((r) => r, () => null),
    STATIONS_DEADLINE_MS,
    null,
  );
  const byId = new Map((report?.stations ?? []).map((row) => [row.stationId, row]));
  sources.push(sourceOf('Weather stations', report?.stations[0]?.observedAt ?? null, report ? 'ok' : 'error'));

  const nws = await mapLimit(places, NWS_CONCURRENCY, (p) =>
    withDeadline(readNwsGridBaseline({ id: p.id, lat: p.lat, lng: p.lng }, { alerts: false }), NWS_DEADLINE_MS, null),
  );
  const nwsMissing = nws.filter((r) => !r?.data).length;
  const newestNws = nws.map((r) => r?.issuedAt).filter((v): v is string => Boolean(v)).sort().at(-1) ?? null;
  sources.push(sourceOf('National Weather Service', newestNws, nwsMissing === places.length ? 'error' : 'ok'));
  if (nwsMissing > 0) notes.push(`NWS forecast did not load for ${nwsMissing} of ${places.length} mountains.`);

  let rows: MountainRow[] = layouts.map(({ place, layout, candidates }, i) => {
    const f = nws[i]?.data;
    // A summit station that is reporting beats one that is not; then the summit, then the best nearby pick.
    const fresh = (link: PlaceStationLink) => {
      const reading = byId.get(link.station.id);
      return Boolean(reading && !reading.stale && !reading.fromStore);
    };
    const pick = layout.atPlace.find(fresh) ?? layout.atPlace[0] ?? candidates.find(fresh) ?? candidates[0] ?? null;
    return {
      id: place.id,
      name: place.name,
      ft: place.elevationFt,
      ...(place.isBase ? { base: true as const } : {}),
      summitStation: layout.atPlace.length > 0,
      station: pick ? stationRow(pick, byId.get(pick.station.id)) : null,
      nws: f
        ? {
            tF: f.temperature ?? null,
            wind: [f.windDirection, f.windSpeed].filter(Boolean).join(' ') || null,
            gustMph: round(f.windGust),
            sky: f.conditions[0] ?? null,
          }
        : null,
      url: bannquetUrl(placeHref(place.id)),
    };
  });

  const summitStations = rows
    .filter((r) => r.summitStation && r.station)
    .map((r) => `${r.name} (${r.station!.name})`);
  if (input.onlySummitStations) rows = rows.filter((r) => r.summitStation);
  const sortBy = input.sortBy ?? 'elevation';
  const sorted = sortMountains(rows, sortBy);
  const limit = input.limit ?? AREA_DEFAULT_LIMIT;
  const shown = sorted.slice(0, limit);
  if (sorted.length > shown.length) notes.push(`Showing ${shown.length} of ${sorted.length}; raise limit (max 20) or narrow the area for more.`);
  notes.push('nws = NWS forecast for this hour at the summit point. station = measured; "where" says if it is on the summit or how far away and how much lower.');
  const partial = !report || nwsMissing > places.length / 3;

  const summary = [
    `${area.label}: ${places.length} Bannquet mountains.`,
    summitStations.length
      ? `On-summit stations: ${summitStations.join(', ')}.`
      : 'None of them has a weather station on the summit; station readings are from nearby, lower stations.',
    `Sorted by ${sortBy}${['wind', 'gust', 'cold', 'warm'].includes(sortBy) ? ' (NWS forecast now)' : sortBy === 'snow' ? ' (measured snow depth)' : ''}.`,
  ].join(' ');
  return {
    summary,
    partial,
    path: '/places',
    sources,
    notes,
    data: { area: area.label, kind: 'mountains', sortedBy: sortBy, total: sorted.length, summitStations, rows: shown },
  };
}

async function riversOverview(area: ResolvedArea, input: AreaOverviewInput) {
  const now = Date.now();
  const all = await loadMountainGauges();
  const wanted = all.filter((g) =>
    area.gaugeRegions.length > 0 ? area.gaugeRegions.includes(g.region) : inCircle(area, g.lat, g.lon),
  );
  let medians: Record<string, number> = {};
  try {
    const { month, day } = easternMonthDay(now);
    // Same site list as the freshwater board, so both share one cached USGS read.
    medians = wanted.length ? await withDeadline(loadDailyMedians(all.map((g) => g.site), month, day), 16_000, {}) : {};
  } catch {
    medians = {};
  }
  const notes: string[] = [];
  if (wanted.length > 0 && Object.keys(medians).length === 0) notes.push('USGS daily medians did not load, so flow verdicts are missing.');
  const rows = withVerdicts(wanted, medians).map((g) => {
    const flow = g.flowState === 'value' ? parseGaugeNumber(g.flow) : null;
    const median = medians[g.site] ?? null;
    return {
      site: g.site,
      name: g.name,
      region: g.region,
      mi: milesFromCenter(area, g.lat, g.lon),
      flowCfs: flow,
      vsMedian: flow != null && median ? Math.round((flow / median) * 100) / 100 : null,
      verdict: g.verdict ?? null,
      heightFt: g.heightState === 'value' ? parseGaugeNumber(g.height) : null,
      waterF: parseGaugeNumber(g.temp),
      ago: updatedAgo(g.updatedAt, now),
      url: bannquetUrl(`/fishing/${g.site}`),
    };
  });
  const sortBy = input.sortBy ?? 'flow';
  const last = (v: number | null, dir: 1 | -1) => (v == null ? Infinity : dir * v);
  rows.sort((a, b) => {
    const diff =
      sortBy === 'flow' ? last(a.vsMedian, -1) - last(b.vsMedian, -1)
        : sortBy === 'low' ? last(a.vsMedian, 1) - last(b.vsMedian, 1)
          : sortBy === 'cold' ? last(a.waterF, 1) - last(b.waterF, 1)
            : sortBy === 'warm' ? last(a.waterF, -1) - last(b.waterF, -1)
              : 0;
    return diff || (a.mi ?? 0) - (b.mi ?? 0) || a.name.localeCompare(b.name);
  });
  const limit = input.limit ?? AREA_DEFAULT_LIMIT;
  const shown = rows.slice(0, limit);
  if (rows.length > shown.length) notes.push(`Showing ${shown.length} of ${rows.length} gauges.`);
  notes.push('vsMedian = flow divided by the USGS daily median for today (1.5+ is High, 0.67 or less is Low). Calculated by Bannquet.');
  const newest = wanted.map((g) => g.updatedAt).filter((v): v is string => Boolean(v)).sort().at(-1) ?? null;
  const high = rows.filter((r) => r.verdict?.startsWith('High')).map((r) => r.name);
  const summary =
    rows.length === 0
      ? `No Bannquet river gauges in ${area.label}.`
      : `${area.label}: ${rows.length} river gauges. ${high.length ? `Running high: ${high.join(', ')}.` : 'None is running high versus its daily median.'}`;
  return {
    summary,
    partial: false,
    path: '/fishing',
    sources: [sourceOf('USGS Water Data', newest, usgsReadingStatus(newest, now))],
    notes,
    data: { area: area.label, kind: 'rivers', sortedBy: sortBy, total: rows.length, rows: shown },
  };
}

async function webcamsOverview(area: ResolvedArea, input: AreaOverviewInput) {
  const rows: Array<{ id: string; name: string; mi: number | null; url: string }> = [];
  for (const cam of await webcamCatalog()) {
    const pos = await webcamPosition(cam);
    if (!pos || !inCircle(area, pos.lat, pos.lon)) continue;
    rows.push({ id: cam.id, name: cam.name, mi: milesFromCenter(area, pos.lat, pos.lon), url: bannquetUrl(webcamPagePath(cam.id)) });
  }
  rows.sort((a, b) => (a.mi ?? 0) - (b.mi ?? 0) || a.name.localeCompare(b.name));
  const limit = input.limit ?? AREA_DEFAULT_LIMIT;
  const shown = rows.slice(0, limit);
  return {
    summary: rows.length === 0 ? `No Bannquet webcams in ${area.label}.` : `${area.label}: ${rows.length} webcams.`,
    partial: false,
    path: '/webcams',
    sources: [sourceOf('Bannquet catalog', new Date().toISOString(), 'ok')],
    notes: rows.length > shown.length ? [`Showing ${shown.length} of ${rows.length} webcams, nearest the area centre first.`] : [],
    data: { area: area.label, kind: 'webcams', total: rows.length, rows: shown },
  };
}

export async function getAreaOverview(input: AreaOverviewInput): Promise<McpToolResult> {
  return runTool(async () => {
    const kind = input.kind ?? 'mountains';
    const key = `mcp:area:v1:${JSON.stringify({ ...input, kind })}`;
    return rememberUnlessPartial(key, 5 * 60 * 1000, async () => {
      const sections = await areaSections();
      const needsPoints = input.area != null && input.lat == null && resolveArea({ area: input.area }, sections) == null;
      const area = resolveArea(input, sections, needsPoints ? await areaPoints(sections) : []);
      if (!area) {
        return {
          partial: false,
          value: errorResult(
            `No Bannquet area matched "${input.area}". Try one of: ${knownAreaNames(sections).slice(0, 30).join(', ')}; or pass lat and lng.`,
          ),
        };
      }
      const built =
        kind === 'rivers' ? await riversOverview(area, input)
          : kind === 'webcams' ? await webcamsOverview(area, input)
            : await mountainsOverview(area, sections, input);
      const structured = envelope({ path: built.path, sources: built.sources, notes: built.notes, data: built.data });
      return { partial: built.partial, value: okResult(`${built.summary} ${structured.bannquetUrl}`, structured) };
    });
  });
}
