import assert from 'node:assert/strict';
import test from 'node:test';
import { communityMapObjectsFromGeoJson } from './community';
import { communityLegendGroupsFromFilters, communityLegendId } from './legend';
import { toggleCommunityLegendFilter } from './legend-filters';
import { hasMapLocation, NO_MAP_LOCATION_LABEL, sideListLocationNote } from './location';
import { emptyFilters } from '@/lib/map-explore';
import type { MapFeatureCollection } from '@/lib/posts';

const POINTS: MapFeatureCollection = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [-73.9, 44.2] },
      properties: { kind: 'photo', title: 'Summit shot', href: '/photos/a1', who: 'Jake' },
    },
    {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [-73.91, 44.21] },
      properties: { kind: 'pin', title: 'Lean-to', category: 'Campsite', href: '/pins/p1', who: 'Ana' },
    },
    {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [NaN, NaN] },
      properties: { kind: 'pin', title: 'Mystery link', href: '/pins/p2', linkOnly: 1, who: 'Ana' },
    },
  ],
};

const LINES: MapFeatureCollection = { type: 'FeatureCollection', features: [] };

test('link-only pins are list-only with a clear label', () => {
  const objects = communityMapObjectsFromGeoJson(POINTS, LINES);
  const mystery = objects.find((object) => object.id === 'p2');
  assert.ok(mystery);
  assert.equal(hasMapLocation(mystery!), false);
  assert.equal(sideListLocationNote(mystery!), NO_MAP_LOCATION_LABEL);
  const plotted = objects.find((object) => object.id === 'p1');
  assert.ok(plotted && hasMapLocation(plotted));
  assert.equal(sideListLocationNote(plotted!), null);
});

test('legend groups carry counts and respect filters', () => {
  const objects = communityMapObjectsFromGeoJson(POINTS, LINES);
  const all = communityLegendGroupsFromFilters(objects, emptyFilters);
  const photos = all.find((row) => row.id === 'photos');
  const pins = all.find((row) => row.id === 'pins');
  assert.equal(photos?.count, 1);
  assert.equal(pins?.count, 1);
  assert.equal(communityLegendId(objects[0]!), 'photos');
  const offPhotos = toggleCommunityLegendFilter(emptyFilters, 'photos');
  assert.deepEqual(offPhotos.kinds, ['photo']);
});

test('old adk pins get their own legend group and sub-types', () => {
  const points: MapFeatureCollection = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [-74, 44] },
        properties: {
          kind: 'pin',
          title: 'Lookout',
          category: 'View',
          href: '/pins/adk1',
          who: 'Jake',
          importSource: 'adk-import',
          importType: 'viewpoints',
          adkTypeLabel: 'Viewpoint',
        },
      },
    ],
  };
  const objects = communityMapObjectsFromGeoJson(points, LINES);
  assert.equal(communityLegendId(objects[0]!), 'adk-pin:Viewpoint');
  const legend = communityLegendGroupsFromFilters(objects, emptyFilters);
  const adk = legend.find((row) => row.id === 'adk-pins');
  assert.equal(adk?.count, 1);
  assert.equal(adk?.label, 'Old adk pins');
});