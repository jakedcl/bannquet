import { derivedNearestPeak, derivedNearestWeatherPlace, DERIVED_CROSS_LINK_MAX_M } from '@/lib/pin-derived-near';
import { mapSpotHref, type SpotMap } from '@/lib/maps/map-spot';
import { MAP_TYPE_BY_ID } from '@/lib/maps/map-types';
import type { PopupLink, RelatedLinkOptions } from '@/lib/maps/popup-model';
import { joinPopupLinkNotes, mtnForecastPopupLinkNote, placeIdFromPlaceHref } from '@/lib/mountain-weather/mtn-point-catalog';

const MILES_PER_METER = 0.000621371;

function away(distanceM: number): string {
  if (distanceM < 160) return 'right here';
  const miles = distanceM * MILES_PER_METER;
  return `${miles < 10 ? miles.toFixed(1) : Math.round(miles)} mi away`;
}

/**
 * The links a popup offers beyond the thing's own page: its mountain's forecast, the nearest list peak, and the
 * other maps the point is on. Everything comes from config already in the app; there are no database reads, so a
 * popup never costs Neon transfer. Crew posts, pins and photos near a point need the cached `loadMapDataNear` read
 * and are added by the caller.
 */
export function relatedLinks(options: RelatedLinkOptions): PopupLink[] {
  const { lat, lng, self, alsoOn = [], exclude = [], radiusM = DERIVED_CROSS_LINK_MAX_M } = options;
  const skipDerived = new Set(exclude);
  const shown = new Set<string>();
  const links: PopupLink[] = [];
  const add = (link: PopupLink) => {
    if (shown.has(link.href)) return;
    shown.add(link.href);
    links.push(link);
  };

  if (self) add({ kind: 'page', label: self.label, href: self.href });

  const place = derivedNearestWeatherPlace(lat, lng, radiusM);
  if (place && !skipDerived.has(place.href)) {
    const mtnNote = mtnForecastPopupLinkNote(placeIdFromPlaceHref(place.href));
    add({
      kind: 'mountain',
      label: `Forecast · ${place.name}`,
      href: place.href,
      note: joinPopupLinkNotes(away(place.distanceM), mtnNote),
    });
  }

  const peak = derivedNearestPeak(lat, lng, radiusM);
  if (peak && !skipDerived.has(peak.href)) {
    add({ kind: 'peak', label: `Peak · ${peak.name}`, href: peak.href, note: away(peak.distanceM) });
  }

  for (const map of alsoOn as SpotMap[]) {
    const href = mapSpotHref(map, lat, lng);
    if (href) add({ kind: 'map', label: `Open on the ${MAP_TYPE_BY_ID[map].label} map`, href });
  }
  return links;
}
