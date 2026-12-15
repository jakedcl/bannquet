import { relatedLinks } from '@/lib/maps/related-links';
import type { MapPopupModel } from '@/lib/maps/popup-model';
import type { MapItem } from '@/lib/maps/map-explore';

/** Shared popup for a crew pin on the map (photo popups stay in ExplorePanel). */
export function communityPinPopupModel(item: MapItem): MapPopupModel {
  return {
    title: item.title,
    kindLabel: item.category?.trim() || 'Pin',
    subtitle: item.who?.trim() || undefined,
    photoUrl: item.image ? item.image : null,
    links: relatedLinks({
      lat: item.lat,
      lng: item.lng,
      self: { label: 'Open pin', href: item.href },
    }),
    at: { lat: item.lat, lng: item.lng },
  };
}