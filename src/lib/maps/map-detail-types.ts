import type { MapPopupModel } from '@/lib/maps/popup-model';
import type { MapDetailSelection } from '@/lib/maps/map-detail-selection';

/** Payload the drawer renders: popup fields plus navigation metadata. */
export type MapDetailPayload = {
  selection: MapDetailSelection | null;
  model: MapPopupModel;
  /** Main shareable page for "Open full page". */
  pageHref: string | null;
};

export type MapDetailDrawerState =
  | { open: false }
  | {
      open: true;
      at: { lat: number; lng: number };
      payloads: readonly MapDetailPayload[];
      pickedIndex: number;
    };

export function primaryPageHref(model: MapPopupModel): string | null {
  const page = model.links.find((link) => link.kind === 'page');
  return page?.href ?? null;
}

export function popupModelToDetail(
  model: MapPopupModel,
  selection: MapDetailSelection | null = null,
): MapDetailPayload {
  return {
    selection,
    model,
    pageHref: primaryPageHref(model),
  };
}