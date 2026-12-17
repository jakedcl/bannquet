import { readNwsOfficeAt } from '@/lib/mountain-weather/nws-point-meta';
import type { PlaceMapPoint } from '@/lib/place/map-point';
import type { PlaceMapsData } from '@/lib/mountain-weather/map-types';
import { defaultOfficeForPlace } from '@/lib/mountain-weather/official-maps/wfo';
import { readNwsRidgeNeMosaic, readNwsRidgeSiteLoop } from '@/lib/mountain-weather/readers/nws-ridge-radar';
import { readGoes19NeGeocolor, readGoes19NeGlm } from '@/lib/mountain-weather/readers/goes-19-ne';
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
  const [mosaic, site, goes, glm, alerts, spc, officialMaps] = await Promise.all([
    readNwsRidgeNeMosaic(),
    siteId ? readNwsRidgeSiteLoop(siteId) : Promise.resolve(null),
    readGoes19NeGeocolor(),
    readGoes19NeGlm(),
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
    goesGlm: assetFromResult(glm),
    alerts,
    outlooks: MAP_OUTLOOK_LINKS,
    spcImages: spc.status === 'ok' && spc.data ? spc.data : [],
    officialMaps,
  };
}