import assert from 'node:assert/strict';
import test from 'node:test';
import type { QuestionSection } from '@/lib/mountain-weather/official-maps/product-defs';
import type { OfficialMapCard } from '@/lib/mountain-weather/official-maps/types';
import { placeRadarSnowStripTiles } from '@/lib/mountain-weather/place-radar-snow-strip-tiles';
import type { PlaceMapsData } from '@/lib/mountain-weather/map-types';

function emptyMapSections(): Record<QuestionSection, OfficialMapCard[]> {
  return { falling: [], coming: [], ground: [], sky: [], 'long-range': [] };
}

function emptyMaps(): PlaceMapsData {
  return {
    radarMosaic: {
      id: 'mosaic',
      label: 'Northeast mosaic',
      url: 'https://example/mosaic.gif',
      org: 'NWS',
      validTimeLabel: null,
    },
    radarSite: null,
    radarSiteId: null,
    goesColor: null,
    goesGeocolorLoop: null,
    goesGlm: null,
    nohrscSnowDepth: null,
    alerts: {
      status: 'ok',
      data: { alerts: [], mapGeoJson: { type: 'FeatureCollection', features: [] }, legend: [] },
      issuedAt: null,
      validFrom: null,
      validTo: null,
      sourceUrl: 'https://example/alerts',
    },
    outlooks: [],
    spcImages: [],
    officialMaps: {
      mainBySection: emptyMapSections(),
      moreBySection: emptyMapSections(),
      failedProductIds: [],
      resolvedAt: '2026-01-01T00:00:00.000Z',
    },
  };
}

test('placeRadarSnowStripTiles leads with radar loops', () => {
  const tiles = placeRadarSnowStripTiles(emptyMaps(), null);
  assert.equal(tiles.length, 1);
  assert.equal(tiles[0]?.kind, 'radar-loop');
  assert.match(tiles[0]?.title ?? '', /mosaic/i);
});