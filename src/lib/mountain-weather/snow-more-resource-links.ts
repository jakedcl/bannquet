import { NOHRSC_STATION_SNOWDEPTH_DEF } from '@/lib/mountain-weather/readers/nohrsc-station-snowdepth';
import { NOHRSC_NE_INDEX_DEF } from '@/lib/mountain-weather/readers/nohrsc-northeast-images';
import { NERFC_SNOW_OPS_DEF } from '@/lib/mountain-weather/readers/nerfc-snow-ops';
import { WPC_SNOW_PAGE_URL } from '@/lib/mountain-weather/readers/wpc-pwpf-snow';
import type { PlaceSnowData } from '@/lib/mountain-weather/snow-types';

const COCORAHS_MAPS_URL = 'https://maps.cocorahs.org/';

/** Snow/winter reference links listed under Snow in the place page's More links. */
export function placeSnowMoreResourceLinks(
  data: PlaceSnowData,
): { href: string; label: string; org: string }[] {
  const links: { href: string; label: string; org: string }[] = [];

  for (const stake of data.stakes) {
    links.push({ href: stake.href, label: stake.title, org: stake.operator });
  }
  links.push(
    { href: data.winterPageUrl, label: `NWS winter weather (${data.office})`, org: 'National Weather Service' },
    { href: data.wssiUrl, label: 'Winter Storm Severity Index', org: 'National Weather Service' },
    {
      href: data.nohrscTableUrl ?? NOHRSC_STATION_SNOWDEPTH_DEF.url,
      label: 'Snow depth table',
      org: NOHRSC_STATION_SNOWDEPTH_DEF.org,
    },
    { href: COCORAHS_MAPS_URL, label: 'CoCoRaHS', org: 'CoCoRaHS' },
    { href: NOHRSC_NE_INDEX_DEF.url, label: 'Snow analysis maps (NOHRSC)', org: NOHRSC_NE_INDEX_DEF.org },
    { href: NERFC_SNOW_OPS_DEF.url, label: 'Modeled snow depth and melt (NERFC)', org: NERFC_SNOW_OPS_DEF.org },
    { href: WPC_SNOW_PAGE_URL, label: 'Snowfall forecast ranges (WPC)', org: 'National Weather Service' },
  );

  return links;
}