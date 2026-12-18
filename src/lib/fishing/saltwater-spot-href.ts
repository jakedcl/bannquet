import { flagshipBySlug, placeFromCatalog, saltwaterConditionsHref } from '@/lib/fishing/saltwater-place';
import { shoreSpot, STATEN_ISLAND_SHORE_REDIRECTS } from '@/lib/fishing/shore-spots';

/** Canonical detail URL for a saltwater fishing spot (GIS id or `shore-{slug}`). */
export function saltwaterSpotHref(spotId: string): string {
  return `/fishing/saltwater/place/${encodeURIComponent(spotId)}`;
}

/**
 * Legacy `/fishing/saltwater/[slug]` → canonical spot or tide-station page.
 * Returns null when the slug is unknown (caller should send users to the directory).
 */
export function resolveSaltwaterSlugRedirect(slug: string): string | null {
  const key = slug.trim().toLowerCase();
  if (!key) return null;

  const statenTarget = STATEN_ISLAND_SHORE_REDIRECTS[key];
  if (statenTarget) return saltwaterSpotHref(`shore-${statenTarget}`);

  const shore = shoreSpot(key);
  if (shore) return saltwaterSpotHref(`shore-${shore.slug}`);

  const legacy = flagshipBySlug(key);
  if (legacy) {
    const place = placeFromCatalog(legacy.id);
    if (place) return saltwaterConditionsHref(place);
  }

  return null;
}