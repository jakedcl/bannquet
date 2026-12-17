import { allPeaks } from '@/lib/challenges';
import { buildMountains } from '@/lib/mountains';
import { COOPS_NE_TIDE_CATALOG } from '@/lib/fishing/coops-tide-catalog';
import { placeFromCatalog, saltwaterConditionsHref } from '@/lib/fishing/saltwater-place';
import { MOUNTAIN_GAUGES } from '@/lib/fishing/gauges';
import { buildUnifiedPlaceDirectory } from '@/lib/places-directory';
import { mapOpenHref } from '@/lib/maps/map-hub-search';
import { WATER_STATIONS_GEOJSON } from '@/lib/maps/generated/water-stations-geojson';
import { loadWeatherHubSearchItems } from '@/lib/maps/map-hub-weather-index';
import { allMountainPlaces } from '@/lib/mountain-weather/places';
import { mountainWeatherPath } from '@/lib/mountain-weather/slugs';
import { stationDirectory } from '@/lib/mountain-weather/station-directory';
import { stationLocation } from '@/lib/mountain-weather/station-locations';
import { stationKind, stationWhere } from '@/lib/mountain-weather/station-kinds';
import { stationPagePath } from '@/lib/mountain-weather/station-links';
import { mountainSearchItems } from '@/lib/site-search-index';
import { sitePageItems } from '@/lib/site-search';
import type { CatalogItem, CatalogKind, CatalogWhere } from '@/lib/catalog/types';

function haystack(...parts: (string | null | undefined)[]): string {
  return parts
    .filter((part) => part && part.trim())
    .join(' ')
    .toLowerCase();
}

function push(items: CatalogItem[], item: CatalogItem) {
  if (!items.some((row) => row.id === item.id)) items.push(item);
}

function whereFromStation(rowWhere: string): CatalogWhere | null {
  if (rowWhere === 'Land' || rowWhere === 'Water' || rowWhere === 'Both') return rowWhere.toLowerCase() as CatalogWhere;
  return null;
}

export function buildCatalogMemory(): CatalogItem[] {
  const items: CatalogItem[] = [];

  for (const mountain of buildMountains()) {
    const href = mountain.place
      ? mountainWeatherPath(mountain.place.state, mountain.place.sectionId, mountain.place.id)
      : mountain.peaks[0]
        ? `/peaks/${mountain.peaks[0].slug}`
        : null;
    if (!href) continue;
    push(items, {
      id: `mountain:${mountain.id}`,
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
      meta: { peakSlugs: mountain.peaks.map((p) => p.slug) },
      searchText: haystack(
        mountain.name,
        mountain.sectionTitle,
        mountain.state,
        ...mountain.peaks.map((p) => p.listShort),
        'mountain',
      ),
    });
  }

  for (const peak of allPeaks()) {
    push(items, {
      id: `peak:${peak.slug}`,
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

  for (const place of allMountainPlaces()) {
    const href = mountainWeatherPath(place.state, place.sectionId, place.id);
    push(items, {
      id: `weather_place:${place.id}`,
      slug: place.id,
      kind: 'weather_place',
      name: place.name,
      region: place.sectionTitle,
      state: place.state?.toLowerCase() ?? null,
      lat: place.lat,
      lng: place.lng,
      elevationFt: place.elevationFt,
      tags: [],
      href,
      mapHref: mapOpenHref('weather', place.lat, place.lng, `weather_place:${place.id}`),
      sourceId: place.id,
      where: 'land',
      meta: { isBase: place.isBase ?? false },
      searchText: haystack(place.name, place.id, place.sectionTitle, place.state, 'weather', 'place'),
    });
  }

  for (const entry of stationDirectory()) {
    const loc = stationLocation(entry.id);
    if (!loc) continue;
    const kindRow = { tag: entry.tag, observer: Boolean(entry.coop), source: entry.source };
    push(items, {
      id: `weather_station:${entry.id}`,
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
      where: whereFromStation(stationWhere(kindRow)),
      meta: { source: entry.source },
      searchText: haystack(entry.name, entry.id, entry.tag, entry.source, entry.state, 'station', 'weather'),
    });
  }

  for (const hub of loadWeatherHubSearchItems()) {
    if (hub.group !== 'weather_webcam') continue;
    const href = hub.href;
    if (!href) continue;
    push(items, {
      id: `webcam:${hub.id}`,
      slug: hub.id,
      kind: 'webcam',
      name: hub.title,
      region: hub.subtitle,
      state: null,
      lat: null,
      lng: null,
      elevationFt: null,
      tags: [],
      href,
      mapHref: hub.mapHref,
      sourceId: hub.id,
      where: 'land',
      meta: {},
      searchText: hub.search,
    });
  }

  for (const feature of WATER_STATIONS_GEOJSON.features) {
    const props = feature.properties;
    const href = props.href;
    if (!href?.startsWith('/')) continue;
    const [lng, lat] = feature.geometry.coordinates;
    if (typeof lat !== 'number' || typeof lng !== 'number') continue;
    if (props.kind === 'river') {
      push(items, {
        id: `river_gauge:${props.id}`,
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
    } else if (props.kind === 'tide' || href.includes('/fishing/saltwater/')) {
      push(items, {
        id: `tide_station:${props.id}`,
        slug: props.id,
        kind: 'tide_station',
        name: props.name,
        region: 'Tide station',
        state: null,
        lat,
        lng,
        elevationFt: null,
        tags: [],
        href,
        mapHref: mapOpenHref('fishing', lat, lng, `tide_station:${props.id}`),
        sourceId: props.id,
        where: 'water',
        meta: {},
        searchText: haystack(props.name, props.id, 'tide', 'saltwater'),
      });
    }
  }

  for (const gauge of MOUNTAIN_GAUGES) {
    push(items, {
      id: `freshwater_spot:${gauge.site}`,
      slug: gauge.site,
      kind: 'freshwater_spot',
      name: `USGS ${gauge.site}`,
      region: gauge.region,
      state: null,
      lat: null,
      lng: null,
      elevationFt: null,
      tags: [],
      href: `/fishing/${gauge.site}`,
      mapHref: null,
      sourceId: gauge.site,
      where: 'water',
      meta: {},
      searchText: haystack(gauge.site, gauge.region, 'freshwater', 'usgs', 'river'),
    });
  }

  for (const station of COOPS_NE_TIDE_CATALOG) {
    const place = placeFromCatalog(station.id);
    const href = place ? saltwaterConditionsHref(place) : null;
    if (!href?.startsWith('/')) continue;
    push(items, {
      id: `tide_station:coops-${station.id}`,
      slug: station.id,
      kind: 'tide_station',
      name: place?.label ?? station.name,
      region: station.state,
      state: station.state?.toLowerCase() ?? null,
      lat: station.lat,
      lng: station.lon,
      elevationFt: null,
      tags: [],
      href,
      mapHref: mapOpenHref('fishing', station.lat, station.lon, `tide_station:coops-${station.id}`),
      sourceId: station.id,
      where: 'water',
      meta: {},
      searchText: haystack(station.name, station.id, station.state, 'tide', 'noaa', 'saltwater'),
    });
  }

  for (const row of buildUnifiedPlaceDirectory()) {
    const kind: CatalogKind =
      row.kind === 'mountain' ? 'place' : row.kind === 'freshwater' ? 'freshwater_spot' : 'saltwater_spot';
    push(items, {
      id: `place:${row.id}`,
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
      mapHref: row.lat != null && row.lng != null
        ? mapOpenHref(row.kind === 'mountain' ? 'weather' : 'fishing', row.lat, row.lng, `place:${row.id}`)
        : null,
      sourceId: row.id,
      where: row.kind === 'mountain' ? 'land' : 'water',
      meta: { placeKind: row.kind },
      searchText: haystack(row.name, row.sectionTitle, row.state, row.kind, 'place'),
    });
  }

  for (const row of mountainSearchItems()) {
    push(items, {
      id: `menu_page:mountain:${row.h}`,
      slug: null,
      kind: 'menu_page',
      name: row.t,
      region: row.p,
      state: null,
      lat: null,
      lng: null,
      elevationFt: null,
      tags: ['mountain'],
      href: row.h,
      mapHref: null,
      sourceId: null,
      where: null,
      meta: {},
      searchText: haystack(row.t, row.p, row.h),
    });
  }

  for (const row of sitePageItems()) {
    const mapHref = row.h === '/map' || row.h.startsWith('/map/') ? row.h : null;
    push(items, {
      id: `menu_page:${row.h}`,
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

  return items;
}