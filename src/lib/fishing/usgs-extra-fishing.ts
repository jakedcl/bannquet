import { MOUNTAIN_GAUGES } from '@/lib/fishing/gauges';
import { emptyFishingGisLoad, pushFishingGisFeature } from '@/lib/fishing/fishing-load-result';
import type { FishingGisLoadResult, FishingGisProperties, FishingState } from '@/lib/fishing/fishing-gis-types';
import { fishingUsgsExtraActiveForBbox } from '@/lib/fishing/fishing-coastal-bbox';
import { USGS_STALE_AFTER_MS } from '@/lib/fishing/readings';
import { outsideFetch } from '@/lib/outside-fetch';
import { parseBackcountryBbox } from '@/lib/backcountry/parse-bbox';

export type UsgsExtraLoadOptions = { bbox: string; zoom: number };

const BASE = 'https://api.waterdata.usgs.gov/ogcapi/v0/collections';
const USER_AGENT = 'Bannquet (admin@bannquet.com)';
const STREAM_TYPES = new Set(['ST', 'ST-TS', 'ST-CA', 'ST-DK']);

const CURATED_SITES = new Set(MOUNTAIN_GAUGES.map((g) => g.site));

type UsgsFeature = {
  properties?: Record<string, unknown>;
  geometry?: { type?: string; coordinates?: [number, number] };
};

const STATE_CODES: Record<string, FishingState> = {
  'New York': 'NY',
  Vermont: 'VT',
  'New Hampshire': 'NH',
  Massachusetts: 'MA',
  Pennsylvania: 'PA',
  Connecticut: 'CT',
  'Rhode Island': 'RI',
  Maine: 'ME',
  'New Jersey': 'NJ',
};

function siteFromMonitoringId(id: string | undefined): string | null {
  if (!id) return null;
  const match = /^USGS-(.+)$/.exec(id);
  return match?.[1] ?? null;
}

function parseTime(iso: string): number | null {
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
}

function formatFlow(value: string, unit: string | null): string {
  const n = Number(value);
  if (!Number.isFinite(n)) return value;
  if (unit === 'ft^3/s') return `${n} cfs`;
  return unit ? `${value} ${unit}` : value;
}

async function usgsItems(collection: string, params: Record<string, string>): Promise<UsgsFeature[]> {
  const url = new URL(`${BASE}/${collection}/items`);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  url.searchParams.set('f', 'json');
  url.searchParams.set('limit', '200');
  const response = await outsideFetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
    cache: 'no-store',
  }, 8_000);
  if (!response.ok) throw new Error(`USGS ${collection} returned ${response.status}`);
  const body = (await response.json()) as { features?: UsgsFeature[] };
  return body.features ?? [];
}

export async function loadUsgsExtraFishing(options: UsgsExtraLoadOptions): Promise<FishingGisLoadResult> {
  if (options.zoom < 10 || !fishingUsgsExtraActiveForBbox(options.bbox)) return emptyFishingGisLoad();
  const parsed = parseBackcountryBbox(options.bbox);
  if (!parsed) return emptyFishingGisLoad();
  const bboxParam = parsed.join(',');

  const latest = await usgsItems('latest-continuous', {
    bbox: bboxParam,
    parameter_code: '00060',
    statistic_id: '00011',
  });

  const candidates = latest.flatMap((feature) => {
    const props = feature.properties ?? {};
    const monitoringId = typeof props.monitoring_location_id === 'string' ? props.monitoring_location_id : '';
    const site = siteFromMonitoringId(monitoringId);
    if (!site || CURATED_SITES.has(site)) return [];
    const coords = feature.geometry?.type === 'Point' ? feature.geometry.coordinates : null;
    if (!coords) return [];
    const time = typeof props.time === 'string' ? props.time : '';
    const value = typeof props.value === 'string' || typeof props.value === 'number' ? String(props.value) : '';
    if (!time || !value) return [];
    return [{ site, monitoringId, lon: coords[0], lat: coords[1], time, value, unit: typeof props.unit_of_measure === 'string' ? props.unit_of_measure : null }];
  });

  if (candidates.length === 0) return emptyFishingGisLoad();

  const siteList = candidates.map((c) => c.site).slice(0, 120);
  const quoted = siteList.map((s) => `'${s.replaceAll("'", "''")}'`).join(',');
  const locations = await usgsItems('monitoring-locations', {
    filter: `monitoring_location_number IN (${quoted})`,
  });
  const locationBySite = new Map<string, { name: string; state: FishingState; siteType: string }>();
  for (const feature of locations) {
    const props = feature.properties ?? {};
    const site = typeof props.monitoring_location_number === 'string' ? props.monitoring_location_number : '';
    const name = typeof props.monitoring_location_name === 'string' ? props.monitoring_location_name : site;
    const stateName = typeof props.state_name === 'string' ? props.state_name : '';
    const siteType = typeof props.site_type_code === 'string' ? props.site_type_code : '';
    if (!site) continue;
    locationBySite.set(site, {
      name,
      state: STATE_CODES[stateName] ?? 'MA',
      siteType,
    });
  }

  const now = Date.now();
  const result = emptyFishingGisLoad();
  let added = 0;

  for (const row of candidates) {
    if (added >= 80) break;
    const meta = locationBySite.get(row.site);
    if (!meta || !STREAM_TYPES.has(meta.siteType)) continue;

    const readMs = parseTime(row.time);
    const stale = readMs == null || now - readMs > USGS_STALE_AFTER_MS;
    const detail = stale
      ? 'No current flow reading — USGS may be ice-affected or the gage is offline.'
      : `Flow ${formatFlow(row.value, row.unit)} · USGS, read ${row.time.replace('T', ' ').replace('+00:00', ' UTC')}`;

    const properties: FishingGisProperties = {
      kind: 'usgs_flow',
      name: meta.name,
      source: 'usgs-extra',
      href: `https://waterdata.usgs.gov/monitoring-location/USGS-${row.site}/`,
      objectId: row.site,
      detail,
      sourceNote: stale ? 'USGS Water Data — reading missing or stale' : `USGS Water Data, read ${row.time}`,
      state: meta.state,
    };

    pushFishingGisFeature(result, {
      type: 'Feature',
      id: `usgs-extra-${row.site}`,
      geometry: { type: 'Point', coordinates: [row.lon, row.lat] },
      properties,
    });
    added += 1;
  }

  return result;
}