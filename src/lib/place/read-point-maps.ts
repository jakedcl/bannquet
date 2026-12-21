import { readNwsOfficeAt } from '@/lib/mountain-weather/nws-point-meta';
import type { PlaceMapPoint } from '@/lib/place/map-point';
import type { PlaceMapsData } from '@/lib/mountain-weather/map-types';
import { defaultOfficeForPlace } from '@/lib/mountain-weather/official-maps/wfo';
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
import { MAP_OUTLOOK_LINKS } from '@/lib/mountain-weather/read-place-maps';
import { radarSiteForOffice } from '@/lib/mountain-weather/radar-sites';
import type { MountainWfo } from '@/lib/mountain-weather/nws-office';

function assetFromResult(result: Awaited<ReturnType<typeof readNwsRidgeNeMosaic>>) {
  return result.status === 'ok' && result.data ? result.data : null;
}

/** Radar tab data for fishing places and other non-mountain points. */
export async function readPointMaps(point: PlaceMapPoint): Promise<PlaceMapsData> {
  const office: MountainWfo | null = point.office ?? (await readNwsOfficeAt(point.lat, point.lng));
  const siteId = office ? radarSiteForOffice(office) : null;
  const [mosaic, site, goes, glm, nohrscDepth, alerts, spc, officialMaps] = await Promise.all([
    readNwsRidgeNeMosaic(),
    siteId ? readNwsRidgeSiteLoop(siteId) : Promise.resolve(null),
    readGoes19NeGeocolor(),
    readGoes19NeGlm(),
    readNohrscNortheastImages().then((r) =>
      r.status === 'ok' && r.data ? (r.data.find((row) => row.id === 'nohrsc-depth') ?? null) : null,
    ),
    readNwsAlertsActiveNe(),
    readSpcConvectiveOutlookImages(),
    readOfficialMaps({
      mapsHub: true,
      place: office
        ? {
            lat: point.lat,
            lng: point.lng,
            office,
            state: (point.state ?? 'ny').toLowerCase(),
          }
        : undefined,
      defaultOffice: office ? defaultOfficeForPlace(office) : undefined,
      showMaineRegional: !point.state || point.state.toLowerCase() === 'me',
    }),
  ]);

  return {
    radarMosaic: assetFromResult(mosaic),
    radarSite: site && site.status === 'ok' && site.data ? site.data : null,
    radarSiteId: siteId,
    goesColor: assetFromResult(goes),
    goesGeocolorLoop: {
      id: 'goes19-ne-geocolor-loop',
      label: 'Satellite: clouds in true color (GOES-19 GeoColor loop)',
      url: GOES19_NE_GEOCOLOR_LOOP_URL,
      org: 'NOAA STAR',
      validTimeLabel: 'Animated Northeast loop · frames about every 5 minutes',
    },
    goesGlm: assetFromResult(glm),
    nohrscSnowDepth: nohrscDepth,
    alerts,
    outlooks: MAP_OUTLOOK_LINKS.filter((link) => link.org === 'SPC'),
    spcImages: (spc.status === 'ok' && spc.data ? spc.data : []).filter((row) => row.id === 'spc-day1'),
    officialMaps,
  };
}