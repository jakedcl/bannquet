import assert from 'node:assert/strict';
import test from 'node:test';
import { getMountainPlace } from '@/lib/mountain-weather/places';
import { MAP_PRODUCTS } from '@/lib/mountain-weather/official-maps/product-defs';
import {
  placeGeoFlags,
  placeProductPanel,
  placeProductVisible,
} from '@/lib/mountain-weather/official-maps/map-product-coverage';

function ctx(placeId: string, state: string, section: string) {
  const place = getMountainPlace(state, section, placeId);
  assert.ok(place);
  return { lat: place.lat, lng: place.lng, office: place.office, state };
}

test('every catalog product declares coverage', () => {
  for (const p of MAP_PRODUCTS) {
    assert.ok(p.coverage, `${p.id} missing coverage`);
  }
});

test('Mount Marcy: office maps main, CONUS in more', () => {
  const marcy = ctx('mount-marcy', 'ny', 'adirondack-high-peaks');
  const geo = placeGeoFlags(marcy);
  assert.equal(geo.officeErh, true);
  assert.equal(geo.inNerfc, true);
  const eventSnow = MAP_PRODUCTS.find((p) => p.id === 'nws-event-total-snow')!;
  assert.equal(placeProductPanel(eventSnow, marcy), 'main');
  const conus = MAP_PRODUCTS.find((p) => p.id === 'wpc-wssi-conus')!;
  assert.equal(placeProductPanel(conus, marcy), 'more');
});

test('Mount Washington: defaults GYX, NERFC and NDFD NE main', () => {
  const wash = ctx('mount-washington', 'nh', 'presidential-range');
  assert.equal(wash.office, 'GYX');
  const ndfd = MAP_PRODUCTS.find((p) => p.id === 'ndfd-ne-snowamt')!;
  assert.equal(placeProductPanel(ndfd, wash), 'main');
  const nerfc = MAP_PRODUCTS.find((p) => p.id === 'nerfc-nohrsc-sd')!;
  assert.equal(placeProductPanel(nerfc, wash), 'main');
});

test('Mount Mansfield: Vermont BTV hazards main; Maine CAR products hidden', () => {
  const mans = ctx('mount-mansfield', 'vt', 'northern-greens');
  const hazards = MAP_PRODUCTS.find((p) => p.id === 'nws-btv-winter-hazards')!;
  assert.equal(placeProductPanel(hazards, mans), 'main');
  const bangor = MAP_PRODUCTS.find((p) => p.id === 'nws-car-storm-bangor')!;
  assert.equal(placeProductVisible(bangor, mans), false);
});

test('Catskills (Slide Mountain): ALY office tier, NERFC main in NY', () => {
  const slide = ctx('slide-mountain', 'ny', 'catskill-mountains');
  assert.equal(slide.office, 'ALY');
  const gis = MAP_PRODUCTS.find((p) => p.id === 'erh-gis-snow')!;
  assert.equal(placeProductPanel(gis, slide), 'main');
});