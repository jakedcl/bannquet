import extrasJson from '../../../config/mountain-weather/snow-place-extras.json';
import type { MountainPlace } from '@/lib/mountain-weather/places';
import { milesBetween } from '@/lib/mountain-weather/geo-miles';
import type { SnowStakeLink } from '@/lib/mountain-weather/snow-types';
import type { WebcamDef } from '@/lib/mountain-weather/webcam-def';
import { webcamsForPlace } from '@/lib/mountain-weather/webcams.server';

type LinkRow = {
  id: string;
  title: string;
  operator: string;
  href: string;
  placeIds: string[];
  note?: string;
};

const FILE = extrasJson as { links: LinkRow[] };

function webcamToStake(webcam: WebcamDef): SnowStakeLink {
  return {
    id: webcam.id,
    title: webcam.name,
    operator: webcam.operator,
    href: webcam.viewUrl,
    kind: 'camera',
    note: webcam.about || null,
  };
}

export async function snowStakeLinksForPlace(placeId: string): Promise<SnowStakeLink[]> {
  const links: SnowStakeLink[] = FILE.links
    .filter((row) => row.placeIds.includes(placeId))
    .map((row) => ({
      id: row.id,
      title: row.title,
      operator: row.operator,
      href: row.href,
      kind: 'manual-stake',
      note: row.note ?? null,
    }));
  for (const webcam of await webcamsForPlace(placeId)) {
    if (/stake/i.test(webcam.name)) links.push(webcamToStake(webcam));
  }
  return links;
}

export function snowScanStationsNearPlace(place: MountainPlace, scan: import('@/lib/mountain-weather/readers/nrcs-scan').NrcsScanReading[]): typeof scan {
  return scan.filter((row) => {
    const dist = milesBetween(place.lat, place.lng, row.config.lat, row.config.lon);
    return dist <= 40;
  });
}