import assert from 'node:assert/strict';
import test from 'node:test';
import { placeCount } from '@/lib/mountain-weather/places';
import { placesMapPins } from '@/lib/mountain-weather/places-map-pins';
import type { StatePlacesDirectory } from '@/lib/weather-hub';

const MARCY = '/places/mount-marcy';

const states: StatePlacesDirectory[] = [
  {
    stateCode: 'ny',
    stateName: 'New York',
    stateHref: '/places?state=ny',
    sections: [
      {
        sectionId: 'adirondack-high-peaks',
        title: 'Adirondack High Peaks',
        href: '/places?state=ny&region=adirondack-high-peaks',
        places: [{ title: 'Mount Marcy', href: MARCY, tempF: 24.4, wind: ' NW 12 mph ' }],
      },
    ],
  },
];

test('one pin per catalog place, with coordinates and a link', () => {
  const pins = placesMapPins(states);
  assert.equal(pins.length, placeCount());
  for (const pin of pins) {
    assert.ok(Number.isFinite(pin.lat) && Number.isFinite(pin.lng), pin.title);
    assert.ok(pin.href.startsWith('/places/'), pin.href);
  }
});

test('a place with a directory row shows its own temperature and wind', () => {
  const marcy = placesMapPins(states).find((pin) => pin.href === MARCY);
  assert.equal(marcy?.phrase, 'Now 24°');
  assert.equal(marcy?.wind, 'NW 12 mph');
});

test('a place with no directory row says there is no current reading', () => {
  const other = placesMapPins(states).find((pin) => pin.href !== MARCY);
  assert.equal(other?.phrase, 'No current reading');
  assert.equal(other?.wind, null);
});
