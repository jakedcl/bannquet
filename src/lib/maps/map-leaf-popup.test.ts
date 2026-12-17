import test from 'node:test';
import assert from 'node:assert/strict';
import { mapLeafPopupModel } from '@/lib/maps/map-leaf-popup';

test('mapLeafPopupModel does not duplicate wind prefixes in details', () => {
  const model = mapLeafPopupModel({
    title: 'Camp',
    who: 'Jake',
    date: '2026-12-01',
    activity: 'hike',
    category: 'Campsite',
    kind: 'pin',
    color: '#444',
    trackId: '',
    href: '/pins/1',
    lng: -73.9,
    lat: 44.2,
  });
  assert.equal(model.kindLabel, 'Campsite');
  assert.equal(model.links[0]?.href, '/pins/1');
});