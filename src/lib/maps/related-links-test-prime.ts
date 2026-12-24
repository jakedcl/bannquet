import { primePeakPairingCatalog } from '@/lib/catalog/peak-pairing-catalog.server';
import { loadRelatedLinksCatalogSlice } from '@/lib/maps/related-links-catalog.server';
import { setRelatedLinksSlice } from '@/lib/maps/related-links-slice';

/** Node tests load the same catalog slices the runtime uses. */
export async function primeCatalogSlicesForTests(): Promise<void> {
  const [slice] = await Promise.all([loadRelatedLinksCatalogSlice(), primePeakPairingCatalog()]);
  setRelatedLinksSlice(slice);
}
