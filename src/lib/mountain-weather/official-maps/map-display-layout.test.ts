import assert from 'node:assert/strict';
import test from 'node:test';
import {
  isSnowHubSectionProduct,
  officialMapGroupsBySource,
  SNOW_SECTION_TITLE,
} from '@/lib/mountain-weather/official-maps/map-display-layout';
import { MAP_PRODUCTS } from '@/lib/mountain-weather/official-maps/product-defs';
import type { OfficialMapCard, OfficialMapsBundle } from '@/lib/mountain-weather/official-maps/types';

function emptyBundle(): OfficialMapsBundle {
  return {
    mainBySection: { falling: [], coming: [], ground: [], sky: [], 'long-range': [] },
    moreBySection: { falling: [], coming: [], ground: [], sky: [], 'long-range': [] },
    failedProductIds: [],
    resolvedAt: new Date().toISOString(),
  };
}

function stubCard(id: string): OfficialMapCard {
  const product = MAP_PRODUCTS.find((p) => p.id === id);
  assert.ok(product, id);
  return {
    product,
    pickerOptions: [],
    selectedVariant: 'BTV',
    resolved: {
      imageUrl: 'https://example.com/x.png',
      pageUrl: product.pageUrl,
      operator: product.operator,
      officialProductName: product.officialProductName,
      description: product.description,
      kindLabel: 'Official forecast graphic',
      lastModified: null,
      lastModifiedEt: null,
      stale: false,
      veryOld: false,
      httpOk: true,
    },
  };
}

test('ice and liquid precip products are not in the snow hub section', () => {
  assert.equal(isSnowHubSectionProduct(MAP_PRODUCTS.find((p) => p.id === 'nws-event-total-ice')!), false);
  assert.equal(isSnowHubSectionProduct(MAP_PRODUCTS.find((p) => p.id === 'erh-gis-ice')!), false);
  assert.equal(isSnowHubSectionProduct(MAP_PRODUCTS.find((p) => p.id === 'wpc-wso-ice')!), false);
  assert.equal(isSnowHubSectionProduct(MAP_PRODUCTS.find((p) => p.id === 'erh-gis-qpf')!), false);
  assert.equal(isSnowHubSectionProduct(MAP_PRODUCTS.find((p) => p.id === 'nerfc-ice-thickness')!), false);
});

test('winter storm impact maps are grouped under snow on the radar hub', () => {
  assert.equal(isSnowHubSectionProduct(MAP_PRODUCTS.find((p) => p.id === 'wpc-wssi-ne')!), true);
});

test('officialMapGroupsBySource puts snow first and does not duplicate cards', () => {
  const bundle = emptyBundle();
  bundle.mainBySection.falling.push(stubCard('nws-event-total-snow'));
  bundle.moreBySection.coming.push(stubCard('nws-event-total-ice'));
  bundle.mainBySection.sky.push(stubCard('goes19-ne-goes-sandwich'));

  const groups = officialMapGroupsBySource(bundle);
  assert.equal(groups[0]?.title, SNOW_SECTION_TITLE);
  assert.equal(groups[0]?.cards.length, 1);
  assert.equal(groups[0]?.cards[0]?.product.id, 'nws-event-total-snow');
  const allIds = groups.flatMap((g) => g.cards.map((c) => c.product.id));
  assert.equal(new Set(allIds).size, allIds.length);
  assert.ok(allIds.includes('nws-event-total-ice'));
  assert.ok(groups.some((g) => g.title === 'NOAA STAR (GOES-19)' && g.cards[0]?.product.id === 'goes19-ne-goes-sandwich'));
});