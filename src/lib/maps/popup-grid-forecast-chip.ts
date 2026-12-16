import type { MapPopupModel } from '@/lib/maps/popup-model';

export type PopupAt = { lat: number; lng: number };

/** Pin location for the small NWS grid forecast chip. */
export function withPopupAt(model: MapPopupModel, at: PopupAt): MapPopupModel {
  return { ...model, at };
}

/** Where the popup arrow should point after the user picks one stacked feature. */
export function popupAnchorLngLat(
  model: MapPopupModel,
  fallback: PopupAt,
): PopupAt {
  return model.at ?? fallback;
}

/** One chip on a stacked tap: the first feature's pin coordinates. */
export function stackPopupForecastAt(models: readonly MapPopupModel[]): PopupAt | undefined {
  for (const model of models) {
    if (model.at) return model.at;
  }
  return undefined;
}

/** Weather forecast pins already show the same NWS glance in the card body. */
export function shouldShowGridForecastChip(model: MapPopupModel): boolean {
  if (!model.at) return false;
  if (model.hideGridForecastChip) return false;
  if (model.kindLabel === 'Forecast point' && model.reading?.tag === 'Forecast') return false;
  return true;
}