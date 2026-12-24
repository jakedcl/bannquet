import type { MountainStateCode } from '@/lib/mountain-weather/slugs';

export type RelatedLinkPlace = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  state: MountainStateCode;
  sectionId: string;
};

export type RelatedLinkPeak = {
  slug: string;
  name: string;
  lat: number;
  lng: number;
};

export type RelatedLinksSlice = {
  places: RelatedLinkPlace[];
  peaks: RelatedLinkPeak[];
};

let slice: RelatedLinksSlice | null = null;
let pending: Promise<RelatedLinksSlice | null> | null = null;

export function setRelatedLinksSlice(next: RelatedLinksSlice | null): void {
  slice = next;
}

export function getRelatedLinksSlice(): RelatedLinksSlice | null {
  return slice;
}

function isSlice(value: unknown): value is RelatedLinksSlice {
  if (!value || typeof value !== 'object') return false;
  const row = value as RelatedLinksSlice;
  return Array.isArray(row.places) && Array.isArray(row.peaks);
}

/** Browser maps fetch the cached catalog slice once. A failed read leaves derived links off. */
export async function ensureRelatedLinksSlice(): Promise<RelatedLinksSlice | null> {
  if (slice) return slice;
  if (typeof window === 'undefined') return slice;
  if (!pending) {
    pending = fetch('/api/catalog/related-links')
      .then(async (response) => {
        if (!response.ok) return null;
        const data: unknown = await response.json();
        if (!isSlice(data)) return null;
        slice = data;
        return slice;
      })
      .catch(() => null)
      .finally(() => {
        pending = null;
      });
  }
  return pending;
}
