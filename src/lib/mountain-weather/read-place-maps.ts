import { cache } from 'react';
import type { MountainPlace } from '@/lib/mountain-weather/places';
import { readNwsRidgeNeMosaic, readNwsRidgeSiteLoop } from '@/lib/mountain-weather/readers/nws-ridge-radar';
import {
  GOES19_NE_GEOCOLOR_LOOP_URL,
  readGoes19NeGeocolor,
  readGoes19NeGlm,
} from '@/lib/mountain-weather/readers/goes-19-ne';
import { readNohrscNortheastImages } from '@/lib/mountain-weather/readers/nohrsc-northeast-images';
import { readSpcConvectiveOutlookImages } from '@/lib/mountain-weather/readers/spc-convective-outlook';
import { readOfficialMaps } from '@/lib/mountain-weather/official-maps/read-official-maps';
import { defaultOfficeForPlace } from '@/lib/mountain-weather/official-maps/wfo';
import type {
  MapImageAsset,
  OutlookLink,
  PlaceMapsData,
  SpcOutlookImage,
} from '@/lib/mountain-weather/map-types';
import type { MountainStateCode } from '@/lib/mountain-weather/slugs';
import { radarSiteForOffice } from '@/lib/mountain-weather/radar-sites';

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

async function loadSharedLayers(
  place?: MountainPlace | null,
  stateCode?: string,
): Promise<PlaceMapsData> {
  const siteId = place ? radarSiteForOffice(place.office) : null;
  const [mosaic, site, goes, glm, nohrscDepth, spc, officialMaps] = await Promise.all([
    readNwsRidgeNeMosaic(),
    siteId ? readNwsRidgeSiteLoop(siteId) : Promise.resolve(null),
    readGoes19NeGeocolor(),
    readGoes19NeGlm(),
    loadNohrscSnowDepth(),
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
    outlooks: MAP_OUTLOOK_LINKS.filter((link) => link.org === 'SPC'),
    spcImages: spcDay1Only(spc.status === 'ok' && spc.data ? spc.data : []),
    officialMaps,
  };
}

export const readPlaceMaps = cache(async function readPlaceMaps(
  place: MountainPlace,
  meta?: { state: MountainStateCode; sectionId: string },
): Promise<PlaceMapsData> {
  return loadSharedLayers(place, meta?.state);
});

export async function readMapsHub(): Promise<PlaceMapsData> {
  return loadSharedLayers(null);
}
