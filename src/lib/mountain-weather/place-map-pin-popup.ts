import {
  placeMapPopupDetailLines,
  popupWindLine,
} from '@/lib/mountain-weather/popup-condition-lines';
import type { MapPopupModel } from '@/lib/maps/popup-model';
import type { PlaceMapPin } from '@/lib/mountain-weather/map-types';

export function placeMapPinPopupModel(pin: PlaceMapPin): MapPopupModel {
  const details = placeMapPopupDetailLines({
    phrase: pin.phrase?.trim() || null,
    tempF: null,
    wind: popupWindLine(pin.wind),
    alert: pin.alert,
  });
  if (pin.high != null && pin.low != null) {
    details.push(`High ${pin.high}° · Low ${pin.low}°`);
  }
  if (pin.precip != null) {
    details.push(`Precip up to ${pin.precip} in`);
  }

  return {
    title: pin.title,
    kindLabel: 'Mountain',
    details: details.length ? details : undefined,
    links: [{ kind: 'mountain', label: 'Mountain forecast', href: pin.href }],
    at: { lat: pin.lat, lng: pin.lng },
    hideGridForecastChip: true,
  };
}