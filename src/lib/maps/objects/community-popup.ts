import { relatedLinks } from '@/lib/maps/related-links';
import type { MapPopupModel } from '@/lib/maps/popup-model';
import {
  formatFeet,
  formatMiles,
  kindLabel,
  thumbSrc,
  type MapItem,
} from '@/lib/maps/map-explore';
import { formatTripDate } from '@/lib/utils';

/** Shared popup for a crew pin on the map (photo popups stay in ExplorePanel). */
export function communityPinPopupModel(item: MapItem): MapPopupModel {
  const handle = item.handle?.trim();
  const subtitle = handle ? `@${handle.replace(/^@/, '')}` : item.who?.trim() || undefined;
  const note = item.note?.trim();
  return {
    title: item.title,
    kindLabel: item.category?.trim() || 'Pin',
    subtitle,
    details: note ? [note] : undefined,
    photoUrl: item.image ? item.image : (item.thumb ? item.thumb : null),
    links: relatedLinks({
      lat: item.lat,
      lng: item.lng,
      self: { label: 'Open pin', href: item.href },
    }),
    at: { lat: item.lat, lng: item.lng },
  };
}

export function communityPhotoPopupModel(item: MapItem): MapPopupModel {
  const meta = [item.who, item.date ? formatTripDate(item.date) : null].filter(Boolean).join(' · ');
  return {
    title: item.title,
    kindLabel: 'Photo',
    subtitle: meta || undefined,
    photoUrl: thumbSrc(item, 640) ?? item.image,
    links: relatedLinks({
      lat: item.lat,
      lng: item.lng,
      self: { label: 'Open photo', href: item.href },
    }),
    at: { lat: item.lat, lng: item.lng },
  };
}

export function communityRoutePopupModel(item: MapItem): MapPopupModel {
  const details = [
    formatMiles(item.distanceM) ? `${formatMiles(item.distanceM)}` : null,
    formatFeet(item.elevGainM) ? `${formatFeet(item.elevGainM)} gain` : null,
  ].filter(Boolean) as string[];
  return {
    title: item.title,
    kindLabel: kindLabel(item),
    subtitle: [item.who, item.date ? formatTripDate(item.date) : null].filter(Boolean).join(' · ') || undefined,
    details: details.length > 0 ? details : undefined,
    links: relatedLinks({
      lat: item.lat,
      lng: item.lng,
      self: { label: 'Open route', href: item.href },
    }),
    at: { lat: item.lat, lng: item.lng },
  };
}

export function communityItemPopupModel(item: MapItem): MapPopupModel {
  if (item.kind === 'photo') return communityPhotoPopupModel(item);
  if (item.kind === 'route') return communityRoutePopupModel(item);
  return communityPinPopupModel(item);
}