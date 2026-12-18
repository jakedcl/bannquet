import { allMtnPointRefs, mtnPointRefForPlace } from '@/lib/mountain-weather/mtn-point-map';
import { canonicalPlaceId } from '@/lib/mountain-weather/slugs';

/** NWS mountain point forecast tier for a curated place, when mapped in `mtn-points.json`. */
export type MtnPointProduct = 'enhanced' | 'standard';

export function mtnPointProductForPlace(placeId: string | null | undefined): MtnPointProduct | null {
  if (!placeId) return null;
  const ref = mtnPointRefForPlace(canonicalPlaceId(placeId));
  if (!ref) return null;
  return ref.product === 'standard' ? 'standard' : 'enhanced';
}

/** Short line shown under forecast dashboard links in browse lists. */
export function mtnForecastListNote(product: MtnPointProduct): string {
  return product === 'enhanced'
    ? 'NWS mountain point forecast (hourly)'
    : 'NWS mountain point forecast (standard)';
}

export function mtnForecastListNoteForPlace(placeId: string | null | undefined): string | null {
  const product = mtnPointProductForPlace(placeId);
  return product ? mtnForecastListNote(product) : null;
}

/** Linked-data column on the Points of Interest list (mountains only). */
export function mtnForecastPoiLinkedData(product: MtnPointProduct): string {
  const lead =
    product === 'enhanced'
      ? 'NWS mountain forecast (hourly)'
      : 'NWS mountain forecast (standard)';
  return `${lead} · stations · webcams`;
}

/** One line for map popup link subtitles (optionally joined with distance). */
export function mtnForecastPopupLinkNote(placeId: string | null | undefined): string | null {
  return mtnForecastListNoteForPlace(placeId);
}

export function joinPopupLinkNotes(...parts: Array<string | null | undefined>): string | undefined {
  const joined = parts.map((p) => p?.trim()).filter(Boolean).join(' · ');
  return joined || undefined;
}

export function placeIdFromPlaceHref(href: string): string | null {
  const match = href.match(/^\/places\/([^/?#]+)/);
  return match ? canonicalPlaceId(match[1]) : null;
}

export function allMtnPointPlaceIds(): string[] {
  return allMtnPointRefs().map((entry) => entry.placeId);
}