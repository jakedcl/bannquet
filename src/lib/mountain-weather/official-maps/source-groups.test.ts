import assert from 'node:assert/strict';
import test from 'node:test';
import { MAP_PRODUCTS } from '@/lib/mountain-weather/official-maps/product-defs';
import {
  SNOW_MAPS_SECTION_HEADING,
  flattenOfficialMapCards,
  groupOfficialMapsBundle,
  isSnowMapsSectionProduct,
  outlookOrgToSourceKey,
  sourceGroupKey,
} from '@/lib/mountain-weather/official-maps/source-groups';
import type { OfficialMapCard, OfficialMapsBundle } from '@/lib/mountain-weather/official-maps/types';

function cardFor(id: string): OfficialMapCard {
  const product = MAP_PRODUCTS.find((p) => p.id === id);
  assert.ok(product, id);
  return {
    product,
    picker: product.picker,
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

function bundleWithIds(...ids: string[]): OfficialMapsBundle {
  const mainBySection = {
    falling: [],
    coming: [],
    ground: [],
    sky: [],
    'long-range': [],
  } as OfficialMapsBundle['mainBySection'];
  for (const id of ids) {
    const c = cardFor(id);
    mainBySection[c.product.questionSection].push(c);
  }
  return {
    mainBySection,
    moreBySection: { falling: [], coming: [], ground: [], sky: [], 'long-range': [] },
    failedProductIds: [],
    resolvedAt: new Date().toISOString(),
  };
}

test('snowHub snow products land in snow section', () => {
  assert.equal(isSnowMapsSectionProduct(MAP_PRODUCTS.find((p) => p.id === 'nws-event-total-snow')!), true);
  assert.equal(isSnowMapsSectionProduct(MAP_PRODUCTS.find((p) => p.id === 'wpc-wssi-ne')!), true);
  assert.equal(isSnowMapsSectionProduct(MAP_PRODUCTS.find((p) => p.id === 'wpc-wso-snow')!), true);
});

test('ice and non-snow winter graphics stay in source groups', () => {
  assert.equal(isSnowMapsSectionProduct(MAP_PRODUCTS.find((p) => p.id === 'nws-event-total-ice')!), false);
  assert.equal(isSnowMapsSectionProduct(MAP_PRODUCTS.find((p) => p.id === 'erh-gis-ice')!), false);
  assert.equal(isSnowMapsSectionProduct(MAP_PRODUCTS.find((p) => p.id === 'wpc-wso-ice')!), false);
  assert.equal(isSnowMapsSectionProduct(MAP_PRODUCTS.find((p) => p.id === 'nws-btv-winter-hazards')!), false);
  assert.equal(isSnowMapsSectionProduct(MAP_PRODUCTS.find((p) => p.id === 'nws-car-min-wind-chill')!), false);
});

test('groupOfficialMapsBundle keeps snow together and splits other products by source', () => {
  const bundle = bundleWithIds(
    'nws-event-total-snow',
    'nws-event-total-ice',
    'erh-gis-snow',
    'erh-gis-ice',
    'cpc-610-temp',
  );
  const grouped = groupOfficialMapsBundle(bundle);
  assert.equal(grouped.snow.length, 2);
  assert.ok(grouped.snow.some((c) => c.product.id === 'nws-event-total-snow'));
  assert.ok(grouped.snow.some((c) => c.product.id === 'erh-gis-snow'));
  const headings = grouped.sources.map((s) => s.heading);
  assert.ok(headings.includes('National Weather Service'));
  assert.ok(headings.includes('NWS Eastern Region'));
  assert.ok(headings.includes('Climate Prediction Center'));
  assert.ok(!grouped.sources.some((s) => s.cards.some((c) => c.product.id === 'nws-event-total-snow')));
});

test('snowOnly mode returns only the snow section', () => {
  const bundle = bundleWithIds('nws-event-total-snow', 'cpc-610-temp');
  const grouped = groupOfficialMapsBundle(bundle, { snowOnly: true });
  assert.equal(grouped.snow.length, 1);
  assert.equal(grouped.sources.length, 0);
});

test('flattenOfficialMapCards includes main and more tiers', () => {
  const bundle: OfficialMapsBundle = {
    mainBySection: { falling: [cardFor('nws-event-total-snow')], coming: [], ground: [], sky: [], 'long-range': [] },
    moreBySection: { falling: [], coming: [], ground: [], sky: [], 'long-range': [cardFor('cpc-610-temp')] },
    failedProductIds: [],
    resolvedAt: new Date().toISOString(),
  };
  assert.equal(flattenOfficialMapCards(bundle).length, 2);
});

test('snow section heading constant', () => {
  assert.equal(SNOW_MAPS_SECTION_HEADING, 'Snow');
});

test('sourceGroupKey normalizes GOES operator', () => {
  assert.equal(sourceGroupKey('NOAA STAR (GOES-19)', 'goes19-ne-goes-ir13'), 'noaa-star');
});

test('outlookOrgToSourceKey maps CPC and SPC outlook links', () => {
  assert.equal(outlookOrgToSourceKey('CPC'), 'cpc');
  assert.equal(outlookOrgToSourceKey('SPC'), 'spc');
});