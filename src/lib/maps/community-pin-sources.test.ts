import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { defaultUnifiedCheckedIds, deriveMapStatesFromUnifiedChecked } from '@/lib/maps/unified-map-legend';
import { buildUnifiedMapLegendTopics } from '@/lib/maps/unified-map-legend';
import { emptyFilters } from '@/lib/maps/map-explore';
import { defaultBackcountryLegendEnabled } from '@/lib/maps/layers/backcountry-legend-controls';
import { weatherControlsFromSavedIds } from '@/lib/maps/objects/weather-controls';
import type { MapObject } from '@/lib/maps/objects/types';
import { communityPinPopupModel } from '@/lib/maps/objects/community-popup';
import type { MapItem } from '@/lib/maps/map-explore';

const ROOT = new URL('../../', import.meta.url).pathname;

describe('community member vs imported pins', () => {
  test('Hike and Fish community SQL keep imported pins only', () => {
    const backcountry = readFileSync(`${ROOT}lib/backcountry/community.ts`, 'utf8');
    const fishing = readFileSync(`${ROOT}lib/fishing/community-put-ins.ts`, 'utf8');
    const mapData = readFileSync(`${ROOT}lib/posts.ts`, 'utf8');
    assert.match(backcountry, /source is not null/);
    assert.match(fishing, /source is not null/);
    assert.match(mapData, /source is null/);
  });

  test('unified legend defaults include Pins', () => {
    assert.ok(defaultUnifiedCheckedIds().has('pins'));
  });

  test('unified Pins row appears when community payload has pins', () => {
    const pinObject: MapObject = {
      id: 'p1',
      type: 'pin',
      name: 'Falls',
      locationKind: 'point',
      geometry: { kind: 'point', lng: -74, lat: 44 },
      parentPlaceId: null,
      source: 'community',
      link: '/pins/p1',
      status: 'view',
      linkOnly: false,
      updatedAt: null,
      owner: { id: 'u1', label: 'Tom' },
    };
    const topics = buildUnifiedMapLegendTopics({
      checked: defaultUnifiedCheckedIds(),
      backcountryCounts: {},
      backcountryEnabled: defaultBackcountryLegendEnabled(),
      fishingCounts: {},
      weatherObjects: [],
      weatherControls: weatherControlsFromSavedIds([]),
      weatherLoading: new Set(),
      communityObjects: [pinObject],
      communityFilters: emptyFilters,
      communityTotalCounts: { pins: 1 },
    });
    const community = topics.find((t) => t.id === 'Community');
    assert.ok(community);
    const pins = community.rows.find((r) => r.id === 'pins');
    assert.ok(pins);
    assert.equal(pins.label, 'Pins');
    assert.equal(pins.detail, 'Member-added spots');
    assert.equal(pins.checked, true);
  });

  test('turning Pins off hides pin items from community filters', () => {
    const checked = new Set(defaultUnifiedCheckedIds());
    checked.delete('pins');
    for (const id of [...checked].filter((x) => x.startsWith('pin:'))) checked.delete(id);
    const { communityFilters } = deriveMapStatesFromUnifiedChecked(checked, []);
    assert.notEqual(communityFilters.excludeAll, true);
    assert.equal(communityFilters.kinds.includes('pin'), false);
  });

  test('community pin popup shows handle and note', () => {
    const item: MapItem = {
      kind: 'pin',
      id: 'p1',
      title: 'Roaring Brook Falls',
      who: 'Tom',
      handle: 'tomvans',
      note: 'Short bushwhack from the trail.',
      date: null,
      activity: null,
      category: 'Waterfall',
      color: '#6b5040',
      href: '/pins/p1',
      lng: -74,
      lat: 44,
      image: null,
      thumb: null,
      width: null,
      height: null,
      distanceM: null,
      elevGainM: null,
      linkedTrackId: null,
      linkedRouteTitle: null,
      plottable: true,
      listLocationNote: null,
    };
    const model = communityPinPopupModel(item);
    assert.equal(model.subtitle, '@tomvans');
    assert.deepEqual(model.details, ['Short bushwhack from the trail.']);
    assert.equal(model.kindLabel, 'Waterfall');
  });
});