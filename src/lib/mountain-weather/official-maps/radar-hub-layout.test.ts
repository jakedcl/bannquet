import assert from 'node:assert/strict';
import test from 'node:test';
import { MAP_PRODUCTS } from '@/lib/mountain-weather/official-maps/product-defs';
import {
  RADAR_HUB_PRODUCT_IDS,
  RADAR_MORE_SATELLITE_IDS,
  RADAR_MORE_FORECAST_IDS,
  RADAR_PRIMARY_SNOW_IDS,
  isRadarHubCatalogProduct,
  radarHubTier,
} from '@/lib/mountain-weather/official-maps/radar-hub-layout';

test('every radar hub layout id exists in the catalog with mapsHub', () => {
  for (const id of RADAR_HUB_PRODUCT_IDS) {
    const product = MAP_PRODUCTS.find((p) => p.id === id);
    assert.ok(product, `missing catalog product ${id}`);
    assert.equal(product!.mapsHub, true, `${id} must stay on mapsHub`);
  }
});

test('radar hub ids do not include whole-US clutter products', () => {
  for (const id of RADAR_HUB_PRODUCT_IDS) {
    assert.ok(!id.startsWith('nohrsc-sfav2-'), id);
    assert.ok(id !== 'ndfd-office-snowamt', id);
    assert.ok(id !== 'wpc-wssi-conus', id);
    assert.ok(id !== 'goes19-ne-goes-fire', id);
  }
});

test('radarHubTier maps known products', () => {
  assert.equal(radarHubTier('ndfd-ne-qpf'), 'more-forecast');
  assert.equal(radarHubTier('nws-event-total-snow'), 'primary-snow');
  assert.equal(radarHubTier(RADAR_MORE_SATELLITE_IDS[0]!), 'more-satellite');
  assert.equal(radarHubTier('cpc-610-temp'), null);
});

test('primary snow ids stay above the fold; forecast ids live in More maps', () => {
  assert.ok(RADAR_PRIMARY_SNOW_IDS.includes('ndfd-ne-snowamt'));
  assert.ok(RADAR_MORE_FORECAST_IDS.includes('ndfd-ne-qpf'));
  assert.ok(!RADAR_MORE_FORECAST_IDS.includes('nws-event-total-snow'));
});

test('isRadarHubCatalogProduct', () => {
  assert.equal(isRadarHubCatalogProduct(RADAR_MORE_FORECAST_IDS[0]!), true);
  assert.equal(isRadarHubCatalogProduct('usdm-current'), false);
});