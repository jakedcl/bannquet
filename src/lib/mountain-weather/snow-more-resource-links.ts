import { NOHRSC_STATION_SNOWDEPTH_DEF } from '@/lib/mountain-weather/readers/nohrsc-station-snowdepth';
import { NOHRSC_NE_INDEX_DEF } from '@/lib/mountain-weather/readers/nohrsc-northeast-images';
import { NERFC_SNOW_OPS_DEF } from '@/lib/mountain-weather/readers/nerfc-snow-ops';
import { WPC_SNOW_PAGE_URL } from '@/lib/mountain-weather/readers/wpc-pwpf-snow';
import type { PlaceSnowData } from '@/lib/mountain-weather/snow-types';

const COCORAHS_MAPS_URL = 'https://maps.cocorahs.org/';

/** Useful snow/winter links for More resources (not shown on the snow card). */
export function placeSnowMoreResourceLinks(
  data: PlaceSnowData,
): { href: string; label: string; org: string }[] {
  const links: { href: string; label: string; org: string }[] = [];

  for (const stake of data.stakes) {
    links.push({ href: stake.href, label: stake.title, org: stake.operator });
  }
  links.push(
    { href: data.winterPageUrl, label: `Winter (${data.office})`, org: 'National Weather Service' },
    { href: data.wssiUrl, label: 'Storm impact', org: 'National Weather Service' },
    {
      href: data.nohrscTableUrl ?? NOHRSC_STATION_SNOWDEPTH_DEF.url,
      label: 'Snow depth table',
      org: NOHRSC_STATION_SNOWDEPTH_DEF.org,
    },
    { href: COCORAHS_MAPS_URL, label: 'CoCoRaHS', org: 'CoCoRaHS' },
    { href: NOHRSC_NE_INDEX_DEF.url, label: 'NOHRSC maps', org: NOHRSC_NE_INDEX_DEF.org },
    { href: NERFC_SNOW_OPS_DEF.url, label: 'NERFC snow', org: NERFC_SNOW_OPS_DEF.org },
    { href: WPC_SNOW_PAGE_URL, label: 'WPC snow', org: 'National Weather Service' },
  );

  return links;
}