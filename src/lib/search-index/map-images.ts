import { conditionsTabHref } from '@/lib/conditions/hub-paths';
import { MAP_PRODUCTS } from '@/lib/mountain-weather/official-maps/product-defs';
import type { SearchIndexCard } from '@/lib/search-index/types';

const RADAR_HREF = conditionsTabHref('radar');

/** Curated quick-jump rows for NOAA/NWS radar and snow graphics on the Conditions radar tab. */
export function buildMapImageIndexCards(): SearchIndexCard[] {
  const cards: SearchIndexCard[] = [];
  const seen = new Set<string>();

  for (const product of MAP_PRODUCTS) {
    if (!product.mapsHub) continue;
    if (seen.has(product.id)) continue;
    seen.add(product.id);
    cards.push({
      id: `map_image:${product.id}`,
      type: 'map_image',
      title: product.title,
      subtitle: product.officialProductName,
      domain: 'weather',
      badge: 'MAP',
      href: RADAR_HREF,
      keywords: [product.id, product.operator, product.questionSection, 'radar', 'snow', 'map'],
    });
  }

  return cards;
}