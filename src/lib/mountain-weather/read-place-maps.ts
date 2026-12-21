import { cache } from 'react';
import { allMountainPlaces } from '@/lib/mountain-weather/places';
import type { MountainPlace } from '@/lib/mountain-weather/places';
import { hubGlanceFromBaseline } from '@/lib/mountain-weather/hub-glance';
import { readNwsGridBaseline } from '@/lib/mountain-weather/readers/nws-grid-baseline';
import { readNwsRidgeNeMosaic, readNwsRidgeSiteLoop } from '@/lib/mountain-weather/readers/nws-ridge-radar';
import {
  GOES19_NE_GEOCOLOR_LOOP_URL,
  readGoes19NeGeocolor,
  readGoes19NeGlm,
} from '@/lib/mountain-weather/readers/goes-19-ne';
import { readNohrscNortheastImages } from '@/lib/mountain-weather/readers/nohrsc-northeast-images';
import { readNwsAlertsActiveNe } from '@/lib/mountain-weather/readers/nws-alerts-active-ne';
import { readSpcConvectiveOutlookImages } from '@/lib/mountain-weather/readers/spc-convective-outlook';
import { readOfficialMaps } from '@/lib/mountain-weather/official-maps/read-official-maps';
import { defaultOfficeForPlace } from '@/lib/mountain-weather/official-maps/wfo';
import type {
  MapImageAsset,
  MapsHubData,
  OutlookLink,
  PlaceMapPin,
  PlaceMapsData,
  SpcOutlookImage,
} from '@/lib/mountain-weather/map-types';
import { mountainWeatherPath, type MountainStateCode } from '@/lib/mountain-weather/slugs';
import { radarSiteForOffice } from '@/lib/mountain-weather/radar-sites';

const POOL = 4;

async function mapPool<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await fn(items[index]);
    }
  }
  const workers = Math.min(limit, items.length);
  if (workers === 0) return results;
  await Promise.all(Array.from({ length: workers }, () => worker()));
  return results;
}

export const MAP_OUTLOOK_LINKS: OutlookLink[] = [
  {
    id: 'spc-outlook',
    label: 'Thunderstorm outlooks, days 1–8',
    href: 'https://www.spc.noaa.gov/products/outlook/',
    org: 'SPC',
  },
  {
    id: 'cpc-610',
    label: 'Warmer or colder, wetter or drier: 6–10 days (CPC)',
    href: 'https://www.cpc.ncep.noaa.gov/products/predictions/610day/',
    org: 'CPC',
  },
  {
    id: 'cpc-814',
    label: 'Warmer or colder, wetter or drier: 8–14 days (CPC)',
    href: 'https://www.cpc.ncep.noaa.gov/products/predictions/814day/',
    org: 'CPC',
  },
];

export const NWS_ALERTS_MAP_URL = 'https://www.weather.gov/';

function assetFromResult(result: Awaited<ReturnType<typeof readNwsRidgeNeMosaic>>) {
  return result.status === 'ok' && result.data ? result.data : null;
}

function geocolorLoopAsset(): MapImageAsset {
  return {
    id: 'goes19-ne-geocolor-loop',
    label: 'Satellite: clouds in true color (GOES-19 GeoColor loop)',
    url: GOES19_NE_GEOCOLOR_LOOP_URL,
    org: 'NOAA STAR',
    validTimeLabel: 'Animated Northeast loop · frames about every 5 minutes',
  };
}

async function loadNohrscSnowDepth(): Promise<MapImageAsset | null> {
  const result = await readNohrscNortheastImages();
  if (result.status !== 'ok' || !result.data?.length) return null;
  return result.data.find((row) => row.id === 'nohrsc-depth') ?? null;
}

function spcDay1Only(images: SpcOutlookImage[]): SpcOutlookImage[] {
  return images.filter((row) => row.id === 'spc-day1');
}

async function loadPlacePin(
  place: MountainPlace & { state: Awaited<ReturnType<typeof allMountainPlaces>>[number]['state']; sectionId: string },
  now: Date,
): Promise<PlaceMapPin> {
  const href = mountainWeatherPath(place.state, place.sectionId, place.id);
  const baseline = await readNwsGridBaseline(place);
  const glance = hubGlanceFromBaseline(baseline, { title: place.name, href }, now);
  return {
    ...glance,
    placeId: place.id,
    lat: place.lat,
    lng: place.lng,
  };
}

async function loadSharedLayers(
  place?: MountainPlace | null,
  stateCode?: string,
): Promise<Omit<PlaceMapsData, 'pins'>> {
  const siteId = place ? radarSiteForOffice(place.office) : null;
  const [mosaic, site, goes, glm, nohrscDepth, alerts, spc, officialMaps] = await Promise.all([
    readNwsRidgeNeMosaic(),
    siteId ? readNwsRidgeSiteLoop(siteId) : Promise.resolve(null),
    readGoes19NeGeocolor(),
    readGoes19NeGlm(),
    loadNohrscSnowDepth(),
    readNwsAlertsActiveNe(),
    readSpcConvectiveOutlookImages(),
    readOfficialMaps(
      place && stateCode
        ? {
            mapsHub: true,
            place: {
              lat: place.lat,
              lng: place.lng,
              office: place.office,
              state: stateCode,
            },
          }
        : {
            mapsHub: true,
            defaultOffice: place ? defaultOfficeForPlace(place.office) : undefined,
            showMaineRegional: !place || stateCode?.toLowerCase() === 'me',
          },
    ),
  ]);

  return {
    radarMosaic: assetFromResult(mosaic),
    radarSite: site && site.status === 'ok' && site.data ? site.data : null,
    radarSiteId: siteId,
    goesColor: assetFromResult(goes),
    goesGeocolorLoop: geocolorLoopAsset(),
    goesGlm: assetFromResult(glm),
    nohrscSnowDepth: nohrscDepth,
    alerts,
    outlooks: MAP_OUTLOOK_LINKS.filter((link) => link.org === 'SPC'),
    spcImages: spcDay1Only(spc.status === 'ok' && spc.data ? spc.data : []),
    officialMaps,
  };
}

export const readPlaceMaps = cache(async function readPlaceMaps(
  place: MountainPlace,
  meta?: { state: MountainStateCode; sectionId: string },
): Promise<PlaceMapsData> {
  const shared = await loadSharedLayers(place, meta?.state);
  if (!meta) return { ...shared };
  const pin = await loadPlacePin({ ...place, state: meta.state, sectionId: meta.sectionId }, new Date());
  return { ...shared, pins: [pin] };
});

export async function readMapsHub(now = new Date()): Promise<MapsHubData> {
  const places = await allMountainPlaces();
  const [shared, pins] = await Promise.all([
    loadSharedLayers(null),
    mapPool(places, POOL, (place) => loadPlacePin(place, now)),
  ]);
  return { ...shared, pins };
}