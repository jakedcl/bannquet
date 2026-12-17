import { allPeaks } from '@/lib/challenges';
import { allMountainPlaces } from '@/lib/mountain-weather/places';
import { mountainWeatherPath } from '@/lib/mountain-weather/slugs';
import { placeFromCatalog, saltwaterConditionsHref } from '@/lib/fishing/saltwater-place';
import { COOPS_NE_TIDE_CATALOG } from '@/lib/fishing/coops-tide-catalog';
import { mapOpenHref } from '@/lib/maps/map-hub-search';
import { WATER_STATIONS_GEOJSON } from '@/lib/maps/generated/water-stations-geojson';
import { loadWeatherHubSearchItems } from '@/lib/maps/map-hub-weather-index';
import type { MapHubSearchItem } from '@/lib/maps/map-hub-search';
import { hubGroupToCommandCategory, type CommandSearchItem } from '@/lib/command-search';
import { findWebcam } from '@/lib/mountain-weather/webcam-registry';

const GAUGE_HREF = /^\/fishing\/\d+$/;

export function hubRowToCommand(row: MapHubSearchItem): CommandSearchItem | null {
  const category = hubGroupToCommandCategory(row.group);
  if (!category) return null;
  if (row.group === 'freshwater' && row.href && !GAUGE_HREF.test(row.href)) return null;
  const href = row.href?.startsWith('/') ? row.href : null;
  if (!href && category !== 'community') return null;

  let imageUrl: string | null = null;
  if (row.group === 'weather_webcam') {
    imageUrl = findWebcam(row.id)?.stillUrl ?? null;
  }

  return {
    id: `hub:${row.group}:${row.id}`,
    title: row.title,
    subtitle: row.subtitle,
    category,
    href: href ?? row.mapHref ?? '/map',
    mapHref: row.mapHref,
    imageUrl,
  };
}
import { mountainSearchItems } from '@/lib/site-search-index';
import { sitePageItems, type SiteSearchItem } from '@/lib/site-search';

function haystack(...parts: (string | null | undefined)[]): string {
  return parts
    .filter((part) => part && part.trim())
    .join(' ')
    .toLowerCase();
}

function hubItem(row: MapHubSearchItem): CommandSearchItem | null {
  return hubRowToCommand(row);
}

function mountainRow(row: SiteSearchItem): CommandSearchItem {
  return {
    id: `mountain:${row.h}`,
    title: row.t,
    subtitle: row.p,
    category: 'mountains',
    href: row.h,
    mapHref: null,
  };
}

function pageRow(row: SiteSearchItem): CommandSearchItem {
  const mapHref = row.h === '/map' || row.h.startsWith('/map/') ? row.h : null;
  return {
    id: `page:${row.h}`,
    title: row.t,
    subtitle: row.p,
    category: 'pages',
    href: row.h,
    mapHref,
  };
}

function staticPeakAndPlaceItems(): CommandSearchItem[] {
  const items: CommandSearchItem[] = [];
  for (const peak of allPeaks()) {
    const row = hubItem({
      id: peak.slug,
      group: 'peak',
      title: peak.name,
      subtitle: peak.elevationFt ? `${peak.elevationFt.toLocaleString('en-US')} ft` : null,
      href: `/peaks/${peak.slug}`,
      mapHref: mapOpenHref('community', peak.lat, peak.lng),
      search: haystack(peak.name, peak.slug, peak.note, 'peak'),
    });
    if (row) items.push(row);
  }
  for (const place of allMountainPlaces()) {
    const href = mountainWeatherPath(place.state, place.sectionId, place.id);
    const row = hubItem({
      id: place.id,
      group: 'weather_place',
      title: place.name,
      subtitle: place.sectionTitle,
      href,
      mapHref: mapOpenHref('weather', place.lat, place.lng),
      search: haystack(place.name, place.id, place.sectionTitle, place.state, 'weather'),
    });
    if (row) items.push(row);
  }
  return items;
}

function staticWaterStationItems(): CommandSearchItem[] {
  const items: CommandSearchItem[] = [];
  const seen = new Set<string>();
  for (const feature of WATER_STATIONS_GEOJSON.features) {
    const props = feature.properties;
    const href = props.href;
    if (!href?.startsWith('/')) continue;
    const coords = feature.geometry.coordinates;
    const lng = coords[0];
    const lat = coords[1];
    if (typeof lat !== 'number' || typeof lng !== 'number') continue;
    const key = `${props.kind}:${props.id}`;
    if (seen.has(key)) continue;
    seen.add(key);

    if (props.kind === 'river') {
      const row = hubItem({
        id: props.id,
        group: 'freshwater',
        title: props.name,
        subtitle: 'River gauge',
        href,
        mapHref: mapOpenHref('fishing', lat, lng),
        search: haystack(props.name, props.id, 'river', 'freshwater'),
      });
      if (row) items.push(row);
      continue;
    }

    if (props.kind === 'tide' || href.includes('/fishing/saltwater/')) {
      const row = hubItem({
        id: props.id,
        group: 'saltwater',
        title: props.name,
        subtitle: 'Tide station',
        href,
        mapHref: mapOpenHref('fishing', lat, lng),
        search: haystack(props.name, props.id, 'tide', 'saltwater'),
      });
      if (row) items.push(row);
    }
  }

  for (const station of COOPS_NE_TIDE_CATALOG) {
    const place = placeFromCatalog(station.id);
    const href = place ? saltwaterConditionsHref(place) : null;
    if (!href?.startsWith('/')) continue;
    const row = hubItem({
      id: `coops-tide-${station.id}`,
      group: 'saltwater',
      title: place?.label ?? station.name,
      subtitle: 'Tide station',
      href,
      mapHref: mapOpenHref('fishing', station.lat, station.lon),
      search: haystack(station.name, station.id, station.state, 'tide station', 'saltwater'),
    });
    if (row) items.push(row);
  }

  return items;
}

function staticWeatherItems(): CommandSearchItem[] {
  const items: CommandSearchItem[] = [];
  for (const hub of loadWeatherHubSearchItems()) {
    const row = hubItem(hub);
    if (row) items.push(row);
  }
  return items;
}

/** Local catalogs only — no network, database, or live USGS/NWS geometry work. */
export function buildCommandSearchStaticCatalog(): CommandSearchItem[] {
  const byKey = new Map<string, CommandSearchItem>();
  const add = (item: CommandSearchItem) => {
    const key = `${item.category}:${item.href}`;
    if (!byKey.has(key)) byKey.set(key, item);
  };

  for (const row of sitePageItems()) add(pageRow(row));
  for (const row of mountainSearchItems()) add(mountainRow(row));
  for (const row of staticPeakAndPlaceItems()) add(row);
  for (const row of staticWaterStationItems()) add(row);
  for (const row of staticWeatherItems()) add(row);

  return [...byKey.values()];
}
