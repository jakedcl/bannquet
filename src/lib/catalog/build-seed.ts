import pairsFile from '../../../config/mountains/list-pairs.json';
import { allPeaksFromFiles } from '@/lib/catalog/import/challenges-from-files';
import { buildMountainsFromFiles } from '@/lib/catalog/import/mountains-from-files';
import { COOPS_NE_TIDE_CATALOG } from '@/lib/fishing/coops-tide-catalog';
import { placeFromCatalog } from '@/lib/fishing/saltwater-place';
import { MOUNTAIN_GAUGES } from '@/lib/fishing/gauges';
import { buildUnifiedPlaceDirectoryFromFiles } from '@/lib/places-directory';
import { mapOpenHref } from '@/lib/maps/map-hub-search';
import { WATER_STATIONS_GEOJSON } from '@/lib/maps/generated/water-stations-geojson';
import { webcamPagePath } from '@/lib/mountain-weather/webcam-links';
import { webcamsFromFiles } from '@/lib/mountain-weather/webcams-from-files';
import { mountainWeatherPath } from '@/lib/mountain-weather/slugs';
import { buildStationDirectoryFromConfigs } from '@/lib/mountain-weather/station-directory-build';
import generated from '../../../config/mountain-weather/station-locations.json';
import hand from '../../../config/mountain-weather/station-locations-hand.json';
import { snowDepthStationConfigs } from '@/lib/mountain-weather/snow-depth-stations';
import { stationKind, stationWhere } from '@/lib/mountain-weather/station-kinds';
import { stationPagePath } from '@/lib/mountain-weather/station-links';
import { sitePageItems } from '@/lib/site-search';
import { loadWaterStationsGeoJson } from '@/lib/maps/static-map-features';
import { freshwaterPlaceDisplayName, riverGaugeGeo } from '@/lib/fishing/freshwater-place';
import { plainWaterName } from '@/lib/fishing/readings';
import { placeStateName, stateCodeForFishingRegion } from '@/lib/places-regions';
import type { CatalogKind, CatalogWhere } from '@/lib/catalog/types';
import type {
  CatalogSeedBundle,
  CatalogSeedEntry,
  CatalogSeedMountainPeak,
  CatalogSeedPlace,
  CatalogSeedPoi,
} from '@/lib/catalog/seed-types';

type PairsFile = { pairs: Array<{ peak: string; place: string }> };

type RawStationLoc = { lat: number; lon: number; elevationFt: number | null; basis: string; approximate?: boolean };

const IMPORT_STATION_LOCATIONS = new Map<string, RawStationLoc>();
for (const [id, raw] of Object.entries({
  ...(generated as { stations: Record<string, RawStationLoc> }).stations,
  ...(hand as { stations: Record<string, RawStationLoc> }).stations,
})) {
  IMPORT_STATION_LOCATIONS.set(id, raw);
}
for (const row of snowDepthStationConfigs()) {
  if (IMPORT_STATION_LOCATIONS.has(row.stationId)) continue;
  IMPORT_STATION_LOCATIONS.set(row.stationId, {
    lat: row.lat,
    lon: row.lon,
    elevationFt: row.elevationFt,
    basis:
      row.source === 'NWS_HYD'
        ? (row.note ?? 'Same pin as MMNV1 (stake coordinates unverified)')
        : 'NOHRSC snow-depth table',
    approximate: row.approximate === true,
  });
}

function importStationLocation(id: string): { lat: number; lon: number; elevationFt: number | null } | null {
  const row = IMPORT_STATION_LOCATIONS.get(id);
  if (!row) return null;
  return { lat: row.lat, lon: row.lon, elevationFt: row.elevationFt };
}

function haystack(...parts: (string | null | undefined)[]): string {
  return parts
    .filter((part) => part && part.trim())
    .join(' ')
    .toLowerCase();
}

function whereFromStation(rowWhere: string): CatalogWhere | null {
  if (rowWhere === 'Land' || rowWhere === 'Water' || rowWhere === 'Both') return rowWhere.toLowerCase() as CatalogWhere;
  return null;
}

export function buildCatalogSeed(): CatalogSeedBundle {
  const places = new Map<string, CatalogSeedPlace>();
  const entries: CatalogSeedEntry[] = [];
  const peakToMountain = new Map(
    ((pairsFile as PairsFile).pairs ?? []).map((p) => [p.peak, p.place] as const),
  );

  const touchPlace = (id: string, patch: Partial<CatalogSeedPlace> & { name: string }) => {
    const current = places.get(id);
    const next: CatalogSeedPlace = {
      id,
      name: patch.name,
      lat: patch.lat ?? current?.lat ?? null,
      lng: patch.lng ?? current?.lng ?? null,
      elevationFt: patch.elevationFt ?? current?.elevationFt ?? null,
      state: patch.state ?? current?.state ?? null,
      region: patch.region ?? current?.region ?? null,
      terrain: patch.terrain ?? current?.terrain ?? null,
    };
    places.set(id, next);
  };

  const pushEntry = (item: CatalogSeedEntry) => {
    if (!entries.some((row) => row.id === item.id)) entries.push(item);
  };

  for (const mountain of buildMountainsFromFiles()) {
    const href = mountain.place
      ? mountainWeatherPath(mountain.place.state, mountain.place.sectionId, mountain.place.id)
      : mountain.peaks[0]
        ? `/peaks/${mountain.peaks[0].slug}`
        : null;
    if (!href) continue;
    touchPlace(mountain.id, {
      name: mountain.name,
      lat: mountain.lat,
      lng: mountain.lng,
      elevationFt: mountain.elevationFt,
      state: mountain.state?.toLowerCase() ?? null,
      region: mountain.sectionTitle,
      terrain: 'land',
    });
    pushEntry({
      id: `mountain:${mountain.id}`,
      placeId: mountain.id,
      slug: mountain.place?.id ?? null,
      kind: 'mountain',
      name: mountain.name,
      region: mountain.sectionTitle,
      state: mountain.state?.toLowerCase() ?? null,
      lat: mountain.lat,
      lng: mountain.lng,
      elevationFt: mountain.elevationFt,
      tags: mountain.peaks.map((p) => p.listId),
      href,
      mapHref: mapOpenHref('backcountry', mountain.lat, mountain.lng, `mountain:${mountain.id}`),
      sourceId: mountain.place?.id ?? null,
      where: 'land',
      meta: { peakSlugs: mountain.peaks.map((p) => p.slug), isBase: mountain.isBase },
      searchText: haystack(
        mountain.name,
        mountain.sectionTitle,
        mountain.state,
        ...mountain.peaks.map((p) => p.listShort),
        'mountain',
      ),
    });
  }

  for (const peak of allPeaksFromFiles()) {
    const mountainPlaceId = peakToMountain.get(peak.slug) ?? peak.slug;
    touchPlace(mountainPlaceId, {
      name: peak.name,
      lat: peak.lat,
      lng: peak.lng,
      elevationFt: peak.elevationFt,
      region: peak.note ?? null,
      terrain: 'land',
    });
    const placeId = peakToMountain.get(peak.slug) ?? peak.slug;
    pushEntry({
      id: `peak:${peak.slug}`,
      placeId,
      slug: peak.slug,
      kind: 'peak',
      name: peak.name,
      region: peak.note ?? null,
      state: null,
      lat: peak.lat,
      lng: peak.lng,
      elevationFt: peak.elevationFt,
      tags: peak.listId ? [peak.listId] : [],
      href: `/peaks/${peak.slug}`,
      mapHref: mapOpenHref('community', peak.lat, peak.lng, `peak:${peak.slug}`),
      sourceId: peak.slug,
      where: 'land',
      meta: {},
      searchText: haystack(peak.name, peak.slug, peak.note, peak.listId, 'peak'),
    });
  }

  for (const entry of buildStationDirectoryFromConfigs()) {
    const loc = importStationLocation(entry.id);
    if (!loc) continue;
    const kindRow = { tag: entry.tag, observer: Boolean(entry.coop), source: entry.source };
    const terrain = whereFromStation(stationWhere(kindRow));
    touchPlace(entry.id, {
      name: entry.name,
      lat: loc.lat,
      lng: loc.lon,
      elevationFt: loc.elevationFt ?? entry.elevationFt,
      state: entry.state?.toLowerCase() ?? null,
      region: entry.tag,
      terrain,
    });
    pushEntry({
      id: `weather_station:${entry.id}`,
      placeId: entry.id,
      slug: entry.id,
      kind: 'weather_station',
      name: entry.name,
      region: entry.tag,
      state: entry.state?.toLowerCase() ?? null,
      lat: loc.lat,
      lng: loc.lon,
      elevationFt: loc.elevationFt ?? entry.elevationFt,
      tags: [stationKind(kindRow)],
      href: stationPagePath(entry.id),
      mapHref: mapOpenHref('weather', loc.lat, loc.lon, `weather_station:${entry.id}`),
      sourceId: entry.id,
      where: terrain,
      meta: { source: entry.source, snowDepthOnly: entry.snowDepthOnly === true },
      searchText: haystack(entry.name, entry.id, entry.tag, entry.source, entry.state, 'station', 'weather'),
    });
  }

  for (const cam of webcamsFromFiles()) {
    const href = webcamPagePath(cam.id);
    const lat = cam.lat;
    const lng = cam.lon;
    touchPlace(`webcam:${cam.id}`, {
      name: cam.name,
      lat: typeof lat === 'number' && Number.isFinite(lat) ? lat : null,
      lng: typeof lng === 'number' && Number.isFinite(lng) ? lng : null,
      elevationFt: cam.elevationFt,
      region: cam.state || cam.operator,
      terrain: 'land',
    });
    const mapHref =
      typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)
        ? mapOpenHref('weather', lat, lng, `webcam:${cam.id}`)
        : null;
    pushEntry({
      id: `webcam:${cam.id}`,
      placeId: `webcam:${cam.id}`,
      slug: cam.id,
      kind: 'webcam',
      name: cam.name,
      region: cam.state || cam.operator,
      state: cam.state?.toLowerCase() ?? null,
      lat: typeof lat === 'number' && Number.isFinite(lat) ? lat : null,
      lng: typeof lng === 'number' && Number.isFinite(lng) ? lng : null,
      elevationFt: cam.elevationFt,
      tags: [],
      href,
      mapHref,
      sourceId: cam.id,
      where: 'land',
      meta: {
        catalogOnly: cam.catalogOnly === true,
        stillUrl: cam.stillUrl,
      },
      searchText: haystack(cam.name, cam.id, cam.state, cam.operator, 'webcam', 'weather'),
    });
  }

  for (const feature of WATER_STATIONS_GEOJSON.features) {
    const props = feature.properties;
    const href = props.href;
    if (!href?.startsWith('/')) continue;
    const [lng, lat] = feature.geometry.coordinates;
    if (typeof lat !== 'number' || typeof lng !== 'number') continue;
    if (props.kind === 'river') {
      touchPlace(props.id, {
        name: props.name,
        lat,
        lng,
        elevationFt: null,
        region: 'River gauge',
        terrain: 'water',
      });
      pushEntry({
        id: `river_gauge:${props.id}`,
        placeId: props.id,
        slug: props.id,
        kind: 'river_gauge',
        name: props.name,
        region: 'River gauge',
        state: null,
        lat,
        lng,
        elevationFt: null,
        tags: [],
        href,
        mapHref: mapOpenHref('fishing', lat, lng, `river_gauge:${props.id}`),
        sourceId: props.id,
        where: 'water',
        meta: {},
        searchText: haystack(props.name, props.id, 'river', 'gauge', 'freshwater'),
      });
    }
  }

  for (const gauge of MOUNTAIN_GAUGES) {
    const placeId = `fw-${gauge.site}`;
    const label = freshwaterPlaceDisplayName(gauge.site);
    const geo = riverGaugeGeo(gauge.site);
    const state = stateCodeForFishingRegion(gauge.region);
    touchPlace(placeId, {
      name: label,
      lat: geo?.lat ?? null,
      lng: geo?.lon ?? null,
      elevationFt: null,
      region: gauge.region,
      state,
      terrain: 'water',
    });
    pushEntry({
      id: `freshwater_spot:${gauge.site}`,
      placeId,
      slug: gauge.site,
      kind: 'freshwater_spot',
      name: label,
      region: gauge.region,
      state,
      lat: geo?.lat ?? null,
      lng: geo?.lon ?? null,
      elevationFt: null,
      tags: [],
      href: `/fishing/${gauge.site}`,
      mapHref:
        geo != null ? mapOpenHref('fishing', geo.lat, geo.lon, `freshwater_spot:${gauge.site}`) : null,
      sourceId: gauge.site,
      where: 'water',
      meta: {},
      searchText: haystack(label, gauge.site, gauge.region, state, 'freshwater', 'river'),
    });
  }

  for (const station of COOPS_NE_TIDE_CATALOG) {
    const place = placeFromCatalog(station.id);
    const href = `/fishing/saltwater/station/${station.id}`;
    const placeId = `sw-${station.id}`;
    const predictionOnly = station.live.length === 0;
    touchPlace(placeId, {
      name: place?.label ?? station.name,
      lat: station.lat,
      lng: station.lon,
      elevationFt: null,
      state: station.state?.toLowerCase() ?? null,
      region: station.state,
      terrain: 'water',
    });
    pushEntry({
      id: `tide_station:coops-${station.id}`,
      placeId,
      slug: station.id,
      kind: 'tide_station',
      name: place?.label ?? station.name,
      region: predictionOnly ? 'NOAA tide prediction point' : 'NOAA tide station (live)',
      state: station.state?.toLowerCase() ?? null,
      lat: station.lat,
      lng: station.lon,
      elevationFt: null,
      tags: [],
      href,
      mapHref: mapOpenHref('fishing', station.lat, station.lon, `tide_station:coops-${station.id}`),
      sourceId: station.id,
      where: 'water',
      meta: { predictionOnly, live: station.live },
      searchText: haystack(station.name, station.id, station.state, 'tide', 'noaa', 'saltwater'),
    });
  }

  for (const row of buildUnifiedPlaceDirectoryFromFiles()) {
    if (row.kind === 'mountain') continue;
    if (row.kind === 'saltwater' && row.href.includes('/fishing/saltwater/station/')) continue;
    const kind: CatalogKind = row.kind === 'freshwater' ? 'freshwater_spot' : 'saltwater_spot';
    touchPlace(row.id, {
      name: row.name,
      lat: row.lat,
      lng: row.lng,
      elevationFt: row.elevationFt,
      state: row.state,
      region: row.sectionTitle,
      terrain: 'water',
    });
    pushEntry({
      id: `place:${row.id}`,
      placeId: row.id,
      slug: row.id,
      kind,
      name: row.name,
      region: row.sectionTitle,
      state: row.state,
      lat: row.lat,
      lng: row.lng,
      elevationFt: row.elevationFt,
      tags: 'lists' in row && Array.isArray(row.lists) ? row.lists : [],
      href: row.href,
      mapHref:
        row.lat != null && row.lng != null
          ? mapOpenHref('fishing', row.lat, row.lng, `place:${row.id}`)
          : null,
      sourceId: row.id,
      where: 'water',
      meta: { placeKind: row.kind },
      searchText: haystack(row.name, row.sectionTitle, row.state, row.kind, 'place'),
    });
  }

  for (const row of sitePageItems()) {
    const mapHref = row.h === '/map' || row.h.startsWith('/map/') ? row.h : null;
    pushEntry({
      id: `menu_page:${row.h}`,
      placeId: null,
      slug: null,
      kind: 'menu_page',
      name: row.t,
      region: row.p,
      state: null,
      lat: null,
      lng: null,
      elevationFt: null,
      tags: ['page'],
      href: row.h,
      mapHref,
      sourceId: null,
      where: null,
      meta: {},
      searchText: haystack(row.t, row.p, row.h, 'page'),
    });
  }

  const mountainPeaks: CatalogSeedMountainPeak[] = [];
  for (const mountain of buildMountainsFromFiles()) {
    for (const peak of mountain.peaks) {
      mountainPeaks.push({
        mountainPlaceId: mountain.id,
        peakSlug: peak.slug,
        listId: peak.listId,
        listShort: peak.listShort,
        listName: peak.listName,
      });
    }
  }

  const gaugeCoords = new Map<string, { lat: number; lng: number; name: string }>();
  for (const feature of loadWaterStationsGeoJson().features) {
    const href = feature.properties?.href ?? '';
    const match = href.match(/^\/fishing\/(\d+)$/);
    if (!match || feature.properties?.kind !== 'river') continue;
    const [lon, lat] = feature.geometry.coordinates;
    gaugeCoords.set(match[1], {
      lat,
      lng: lon,
      name: plainWaterName(feature.properties.name ?? `USGS ${match[1]}`),
    });
  }

  const poi: CatalogSeedPoi[] = buildUnifiedPlaceDirectoryFromFiles().map((row) => {
    let displayName: string | null = null;
    let lat = row.lat;
    let lng = row.lng;
    let name = row.name;
    if (row.kind === 'freshwater') {
      const site = row.href.replace('/fishing/', '');
      displayName = freshwaterPlaceDisplayName(site);
      name = displayName;
      const gauge = gaugeCoords.get(site);
      if (gauge) {
        lat = gauge.lat;
        lng = gauge.lng;
      } else {
        const geo = riverGaugeGeo(site);
        if (geo) {
          lat = geo.lat;
          lng = geo.lon;
        }
      }
    }
    touchPlace(row.id, {
      name,
      lat,
      lng,
      elevationFt: row.elevationFt,
      state: row.state,
      region: row.sectionTitle,
      terrain: row.kind === 'mountain' ? 'land' : 'water',
    });
    return {
      placeId: row.id,
      kind: row.kind,
      sectionId: row.sectionId,
      sectionTitle: row.sectionTitle,
      href: row.href,
      state: row.state,
      stateName: placeStateName(row.state),
      lists: row.lists,
      peakHref: row.peakHref,
      hasForecast: row.hasForecast,
      isBase: row.isBase,
      displayName,
    };
  });

  return {
    places: [...places.values()],
    entries,
    poi,
    mountainPeaks,
  };
}