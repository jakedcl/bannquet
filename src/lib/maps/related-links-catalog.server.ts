import { allPeaks } from '@/lib/challenges';
import { CatalogUnavailableError } from '@/lib/catalog/load';
import { wrapCatalogRequestCache } from '@/lib/catalog/wrap-request-cache';
import { allMountainPlaces } from '@/lib/mountain-weather/places';
import {
  setRelatedLinksSlice,
  type RelatedLinksSlice,
} from '@/lib/maps/related-links-slice';

async function readRelatedLinksCatalogSlice(): Promise<RelatedLinksSlice> {
  const [places, peaks] = await Promise.all([allMountainPlaces(), allPeaks()]);
  if (places.length === 0) {
    throw new CatalogUnavailableError('mountain_weather_places catalog is empty. Run catalog:import once.');
  }
  if (peaks.length === 0) {
    throw new CatalogUnavailableError('Challenge peak catalog is empty. Run catalog:import once.');
  }
  return {
    places: places.map((place) => ({
      id: place.id,
      name: place.name,
      lat: place.lat,
      lng: place.lng,
      state: place.state,
      sectionId: place.sectionId,
    })),
    peaks: peaks.map((peak) => ({
      slug: peak.slug,
      name: peak.name,
      lat: peak.lat,
      lng: peak.lng,
    })),
  };
}

const loadRelatedLinksCatalogSliceCached = wrapCatalogRequestCache(
  'catalog-related-links-v1',
  readRelatedLinksCatalogSlice,
  { revalidate: 3600, tags: ['catalog'] },
);

/** Places blob plus challenge-list peaks. */
export async function loadRelatedLinksCatalogSlice(): Promise<RelatedLinksSlice> {
  return loadRelatedLinksCatalogSliceCached();
}

/** Load the slice into the in-process store used by `relatedLinks`. Failure leaves the store empty. */
export async function primeRelatedLinksSlice(): Promise<void> {
  try {
    setRelatedLinksSlice(await loadRelatedLinksCatalogSlice());
  } catch (error) {
    console.error('Related-links catalog slice failed', error);
    setRelatedLinksSlice(null);
  }
}
