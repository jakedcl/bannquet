import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { USA_TOPO_TILES } from '@/lib/maps/map';
import type { MapData } from '@/lib/posts';
import {
  defaultPreviewZoom,
  fishingPreviewPins,
  isPreviewLatLng,
  isSamePreviewPoint,
  marksFromMapData,
  pagePreviewHref,
  pointsNear,
  previewTileZoom,
  projectToPreview,
  tilesForPreview,
  weatherPreviewPins,
  webMercatorPx,
  PAGE_PREVIEW_HEIGHT,
  PAGE_PREVIEW_NEAR_CAP,
  PAGE_PREVIEW_WIDTH,
} from './page-preview';

test('isPreviewLatLng rejects missing or out-of-range values', () => {
  assert.equal(isPreviewLatLng(44.11, -73.92), true);
  assert.equal(isPreviewLatLng(Number.NaN, -73.92), false);
  assert.equal(isPreviewLatLng(44.11, Infinity), false);
  assert.equal(isPreviewLatLng(91, -73.92), false);
  assert.equal(isPreviewLatLng(44.11, -181), false);
});

test('pagePreviewHref builds the locked deep links and skips bad coords', () => {
  assert.equal(
    pagePreviewHref({ mapId: 'community', lat: 44.112857, lng: -73.923784 }),
    '/map/community?lng=-73.923784&lat=44.112857&zoom=11.5',
  );
  assert.equal(
    pagePreviewHref({ mapId: 'weather', lat: 44.26, lng: -73.98 }),
    '/map/weather?lng=-73.98&lat=44.26&zoom=11.5',
  );
  assert.equal(
    pagePreviewHref({ mapId: 'fishing', lat: 40.5436508, lng: -74.1261469 }),
    '/map/fishing?lng=-74.1261469&lat=40.5436508&zoom=11.5',
  );
  assert.equal(
    pagePreviewHref({
      mapId: 'community',
      lat: 44.1,
      lng: -73.9,
      selection: { kind: 'photo', id: 'abc' },
    }),
    '/map/community?lng=-73.9&lat=44.1&zoom=11.5&photo=abc',
  );
  assert.equal(
    pagePreviewHref({
      mapId: 'community',
      lat: 44.1,
      lng: -73.9,
      selection: { kind: 'pin', id: 'pin-1' },
    }),
    '/map/community?lng=-73.9&lat=44.1&zoom=11.5&pin=pin-1',
  );
  assert.equal(
    pagePreviewHref({
      mapId: 'community',
      lat: 44.1,
      lng: -73.9,
      selection: { kind: 'track', id: 'route-1' },
    }),
    '/map/community?lng=-73.9&lat=44.1&zoom=11.5&track=route-1',
  );
  assert.equal(pagePreviewHref({ mapId: 'weather', lat: Number.NaN, lng: -73.98 }), null);
  assert.equal(defaultPreviewZoom('community'), 11.5);
  assert.equal(defaultPreviewZoom('fishing'), 11.5);
  assert.equal(defaultPreviewZoom('weather'), 11.5);
});

test('pagePreviewHref never points at the backcountry map', () => {
  const href = pagePreviewHref({ mapId: 'community', lat: 44, lng: -74 });
  assert.ok(href && !href.startsWith('/map/backcountry'));
  const fishing = pagePreviewHref({ mapId: 'fishing', lat: 44, lng: -74 });
  assert.ok(fishing && !fishing.includes('backcountry'));
  const weather = pagePreviewHref({ mapId: 'weather', lat: 44, lng: -74 });
  assert.ok(weather && !weather.includes('backcountry'));
});

test('webMercatorPx puts 0,0 at the center of the zoom-0 tile', () => {
  assert.deepEqual(webMercatorPx(0, 0, 0), { x: 128, y: 128 });
});

test('tilesForPreview covers a 176×128 window with USA Topo z/y/x URLs', () => {
  const view = tilesForPreview(-73.923784, 44.112857, 12);
  assert.equal(view.zoom, 12);
  assert.equal(view.width, PAGE_PREVIEW_WIDTH);
  assert.equal(view.height, PAGE_PREVIEW_HEIGHT);
  assert.ok(view.tiles.length >= 1);
  assert.ok(view.tiles.length <= 9);
  const [first] = view.tiles;
  assert.ok(first);
  assert.equal(first.z, 12);
  const expected = USA_TOPO_TILES.replace('{z}', '12').replace('{x}', String(first.x)).replace('{y}', String(first.y));
  assert.equal(first.url, expected);
  const focus = projectToPreview(-73.923784, 44.112857, view);
  assert.equal(focus.visible, true);
  assert.ok(Math.abs(focus.x - PAGE_PREVIEW_WIDTH / 2) < 0.5);
  assert.ok(Math.abs(focus.y - PAGE_PREVIEW_HEIGHT / 2) < 0.5);
  assert.equal(previewTileZoom(12.4), 12);
  assert.equal(previewTileZoom(20), 15);
});

test('pointsNear keeps the closest points and caps the list', () => {
  const origin = { lat: 44.1, lng: -73.9 };
  const near = { id: 'near', lat: 44.11, lng: -73.91 };
  const mid = { id: 'mid', lat: 44.2, lng: -73.8 };
  const far = { id: 'far', lat: 40.5, lng: -74.1 };
  assert.deepEqual(
    pointsNear(origin, [far, mid, near]).map((p) => p.id),
    ['near', 'mid'],
  );
  const many = Array.from({ length: 60 }, (_, i) => ({
    id: `p${String(i).padStart(2, '0')}`,
    lat: 44.1 + i * 0.0001,
    lng: -73.9,
  }));
  assert.equal(pointsNear(origin, many).length, PAGE_PREVIEW_NEAR_CAP);
  assert.deepEqual(
    pointsNear(origin, many).map((p) => p.id),
    many.slice(0, PAGE_PREVIEW_NEAR_CAP).map((p) => p.id),
  );
});

test('weatherPreviewPins returns in-memory pins around a High Peaks point', () => {
  const pins = weatherPreviewPins(44.112857, -73.923784);
  assert.ok(pins.length >= 1, 'expected at least the nearby weather places or stations');
  assert.ok(pins.length <= PAGE_PREVIEW_NEAR_CAP);
  assert.ok(pins.every((pin) => isPreviewLatLng(pin.lat, pin.lng)));
});

test('fishingPreviewPins uses curated shore spots and is empty in the High Peaks', () => {
  const shore = fishingPreviewPins(40.5436508, -74.1261469);
  assert.ok(shore.some((pin) => pin.id === 'great-kills'));
  assert.ok(shore.length >= 2, 'other Staten Island spots should appear nearby');
  assert.deepEqual(fishingPreviewPins(44.112857, -73.923784), []);
});

test('marksFromMapData reads community points and simplifies route lines', () => {
  const longLine: [number, number][] = Array.from({ length: 80 }, (_, i) => [-73.9 - i * 0.001, 44.1 + i * 0.001]);
  const data: MapData = {
    points: {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [-73.92, 44.11] },
          properties: { href: '/photos/photo-1' },
        },
      ],
    },
    lines: {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'LineString', coordinates: longLine },
          properties: { trackId: 'route-1' },
        },
      ],
    },
  };
  const marks = marksFromMapData(data);
  assert.deepEqual(marks.pins, [{ id: '/photos/photo-1', lat: 44.11, lng: -73.92 }]);
  assert.equal(marks.lines.length, 1);
  assert.equal(marks.lines[0]?.id, 'route-1');
  assert.ok((marks.lines[0]?.coordinates.length ?? 0) <= 32);
  assert.deepEqual(marks.lines[0]?.coordinates[0], longLine[0]);
  assert.deepEqual(marks.lines[0]?.coordinates.at(-1), longLine.at(-1));
});

test('isSamePreviewPoint treats a tiny offset as the same pin', () => {
  assert.equal(isSamePreviewPoint({ lat: 44.1, lng: -73.9 }, { lat: 44.1, lng: -73.9 }), true);
  assert.equal(isSamePreviewPoint({ lat: 44.1, lng: -73.9 }, { lat: 44.1000001, lng: -73.9 }), true);
  assert.equal(isSamePreviewPoint({ lat: 44.1, lng: -73.9 }, { lat: 44.2, lng: -73.9 }), false);
});

test('overlay CSS reserves a preview slot and a content-page class', () => {
  const css = readFileSync(resolve(import.meta.dirname, '../../app/styles/map-overlay.css'), 'utf8');
  assert.ok(css.includes('--map-z-preview'), 'missing --map-z-preview');
  assert.ok(css.includes('.page-map-preview'), 'missing .page-map-preview');
  assert.ok(css.includes('.map-overlay__preview') || css.includes('data-slot="preview"') || css.includes('preview slot'), 'document the preview slot');
});
