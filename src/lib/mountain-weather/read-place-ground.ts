import type { MountainPlace } from '@/lib/mountain-weather/places';
import type { MountainStateCode } from '@/lib/mountain-weather/slugs';
import { groundLinksForPlace } from '@/lib/mountain-weather/ground-access-links';
import type { PlaceGroundData } from '@/lib/mountain-weather/ground-access-types';
import { countyFipsForPlace } from '@/lib/mountain-weather/place-county-fips';
import { readUsdmCountyDrought } from '@/lib/mountain-weather/readers/usdm-county-drought';
import { readAirNowCurrent } from '@/lib/mountain-weather/readers/airnow-aqi';

/** Shown in the place page's "About these sources" panel. Plain words. */
export const GROUND_ACCESS_NOTES = {
  fire: 'Fire danger: New York places link to the DEC fire-danger map and other states to the national WFAS maps. Bannquet does not estimate fire danger for a single point.',
  baxter: 'Baxter State Park posts trail conditions as a Google Doc, so it is a link only.',
  dec: 'New York DEC trail pages cannot be read automatically, so they are links only.',
  compassCameras:
    'Road cameras are not matched to places by distance because the camera feed has no locations. Use the state 511 links instead.',
  airnow:
    'Air quality comes from the nearest AirNow monitors over the last two hours. Without an AirNow key the page links to airnow.gov instead.',
} as const;

export async function readPlaceGround(
  place: MountainPlace,
  state: MountainStateCode,
  sectionId: string,
): Promise<PlaceGroundData> {
  const landLinks = groundLinksForPlace(state, sectionId, place);
  const fips = countyFipsForPlace(place.id);
  const drought = fips ? await readUsdmCountyDrought(fips) : {
    status: 'ok' as const,
    data: null,
    issuedAt: null,
    validFrom: null,
    validTo: null,
    sourceUrl: 'https://usdmdataservices.unl.edu/',
  };
  const airNow = await readAirNowCurrent(place.lat, place.lon);

  const airNowKeyConfigured = Boolean(process.env.AIRNOW_API_KEY?.trim());
  const airQualityNote = airNowKeyConfigured
    ? 'AirNow PM2.5 and ozone from the nearest regional monitors (distant when over 25 mi).'
    : GROUND_ACCESS_NOTES.airnow;

  return {
    landLinks,
    drought,
    airNow,
    airQualityNote,
    airNowLink: 'https://www.airnow.gov/',
    airNowKeyConfigured,
  };
}