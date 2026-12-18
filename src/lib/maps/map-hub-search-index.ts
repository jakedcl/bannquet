import { unstable_cache } from 'next/cache';
import { isDatabaseConfigured } from '@/db';
import { allPeaks } from '@/lib/challenges';
import { challengePeakHref } from '@/lib/mountains';
import { listCommunityPins, listCommunityRoutes } from '@/lib/community-lists';
import { COOPS_NE_TIDE_CATALOG } from '@/lib/fishing/coops-tide-catalog';
import { loadFishingMapLayerData } from '@/lib/fishing/map-places';
import { placeFromCatalog, saltwaterConditionsHref } from '@/lib/fishing/saltwater-place';
import { hydrateSaltwaterWireRows } from '@/lib/fishing/saltwater-board-query';
import { loadSaltwaterPlacesPayload } from '@/lib/fishing/saltwater-places-load';
import { listApprovedMembers } from '@/lib/members-directory';
import { allMountainPlaces } from '@/lib/mountain-weather/places';
import { mountainWeatherPath } from '@/lib/mountain-weather/slugs';
import { loadBackcountryHubSearchItems } from '@/lib/maps/map-hub-backcountry-index';
import { pinMapHref } from '@/lib/pin-derived-near';
import { loadWeatherHubSearchItems } from '@/lib/maps/map-hub-weather-index';
import { mapOpenHref, type MapHubSearchItem } from '@/lib/maps/map-hub-search';

function haystack(...parts: (string | null | undefined)[]): string {
  return parts
    .filter((part) => part && part.trim())
    .join(' ')
    .toLowerCase();
}

async function buildMapHubSearchIndex(): Promise<MapHubSearchItem[]> {
  const items: MapHubSearchItem[] = [];

  for (const peak of allPeaks()) {
    items.push({
      id: peak.slug,
      group: 'peak',
      title: peak.name,
      subtitle: peak.elevationFt ? `${peak.elevationFt.toLocaleString('en-US')} ft` : null,
      href: challengePeakHref(peak.slug),
      mapHref: mapOpenHref('community', peak.lat, peak.lng),
      search: haystack(peak.name, peak.slug, peak.note, 'peak'),
    });
  }

  for (const place of allMountainPlaces()) {
    const href = mountainWeatherPath(place.state, place.sectionId, place.id);
    items.push({
      id: place.id,
      group: 'weather_place',
      title: place.name,
      subtitle: place.sectionTitle,
      href,
      mapHref: mapOpenHref('weather', place.lat, place.lng),
      search: haystack(place.name, place.id, place.sectionTitle, place.state, 'weather'),
    });
  }

  try {
    const { places } = await loadFishingMapLayerData();
    for (const row of places) {
      items.push({
        id: row.id,
        group: 'freshwater',
        title: row.name,
        subtitle: row.kind,
        href: row.href && row.external !== true ? row.href : null,
        mapHref: mapOpenHref('fishing', row.lat, row.lng),
        search: haystack(row.name, row.kind, row.status, row.site, 'freshwater'),
      });
    }
  } catch (error) {
    console.error('Map hub search freshwater index failed', error);
  }

  try {
    const salt = await loadSaltwaterPlacesPayload('all');
    for (const row of hydrateSaltwaterWireRows(salt.rows)) {
      items.push({
        id: row.id,
        group: 'saltwater',
        title: row.name,
        subtitle: row.kind || row.stateLabel,
        href: row.href && !row.external ? row.href : null,
        mapHref: mapOpenHref('fishing', row.lat, row.lon),
        search: haystack(row.name, row.kind, row.stateLabel, row.town, row.county, 'saltwater'),
      });
    }
  } catch (error) {
    console.error('Map hub search saltwater index failed', error);
  }

  for (const station of COOPS_NE_TIDE_CATALOG) {
    const place = placeFromCatalog(station.id);
    items.push({
      id: `coops-tide-${station.id}`,
      group: 'saltwater',
      title: place?.label ?? station.name,
      subtitle: 'Tide station',
      href: place ? saltwaterConditionsHref(place) : null,
      mapHref: mapOpenHref('fishing', station.lat, station.lon),
      search: haystack(station.name, station.id, station.state, 'tide station', 'saltwater'),
    });
  }

  try {
    const backcountry = await loadBackcountryHubSearchItems();
    items.push(...backcountry);
  } catch (error) {
    console.error('Map hub search backcountry index failed', error);
  }

  try {
    items.push(...loadWeatherHubSearchItems());
  } catch (error) {
    console.error('Map hub search weather stations/webcams failed', error);
  }

  if (isDatabaseConfigured()) {
    try {
      const pins = await listCommunityPins();
      for (const row of pins) {
        if (row.kind !== 'put_in') continue;
        items.push({
          id: row.id,
          group: 'pin',
          title: row.title,
          subtitle: row.near ?? row.who,
          href: `/pins/${row.id}`,
          mapHref: pinMapHref(row),
          search: haystack(row.title, row.who, row.handle, row.near, row.kind, 'put-in'),
        });
      }
    } catch (error) {
      console.error('Map hub search pins index failed', error);
    }

    try {
      const routes = await listCommunityRoutes();
      for (const row of routes) {
        items.push({
          id: row.id,
          group: 'route',
          title: row.name,
          subtitle: row.who,
          href: `/routes/${row.id}`,
          mapHref: `/map/community?track=${encodeURIComponent(row.id)}`,
          search: haystack(row.name, row.who, row.handle, row.activity, 'route'),
        });
      }
    } catch (error) {
      console.error('Map hub search routes index failed', error);
    }

    try {
      const members = await listApprovedMembers();
      for (const row of members) {
        if (!row.handle) continue;
        items.push({
          id: row.id,
          group: 'member',
          title: row.name,
          subtitle: row.region,
          href: `/user/${row.handle}`,
          mapHref: null,
          search: haystack(row.name, row.handle, row.region, 'member'),
        });
      }
    } catch (error) {
      console.error('Map hub search members index failed', error);
    }
  }

  return items;
}

export const loadMapHubSearchIndex = unstable_cache(
  buildMapHubSearchIndex,
  ['map-hub-search-index-v3'],
  { revalidate: 600, tags: ['map-hub-search'] },
);