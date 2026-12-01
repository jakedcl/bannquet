import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { FishingGisLoadResult, FishingGisProperties, FishingGisSourceId } from './fishing-gis-types';
import { loadFishingViewport } from './fishing-viewport-load';

function load(source: FishingGisSourceId, id: string, lon: number): FishingGisLoadResult {
  const state = source === 'vt' ? 'VT' : source === 'nh' ? 'NH' : 'NY';
  const properties: FishingGisProperties = { kind: 'trout_stream', name: id, source, state, href: '', objectId: id };
  return {
    type: 'FeatureCollection',
    features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: [lon, 44] }, properties }],
    counts: { trout_stream: 1 },
  };
}

describe('loadFishingViewport', () => {
  test('a throwing source does not blank the others', async () => {
    const out = await loadFishingViewport(
      ['vt', 'nh'],
      async (source) => {
        if (source === 'vt') throw new Error('down');
        return load('nh', 'nh-1', -71.5);
      },
      new Map(),
    );
    assert.deepEqual(out.failed, ['vt']);
    assert.equal(out.merged.features.length, 1);
    assert.equal(out.merged.features[0]!.properties.source, 'nh');
  });

  test('a failed source keeps its last good data; degraded counts as failed', async () => {
    const lastGood = new Map<FishingGisSourceId, FishingGisLoadResult>([['vt', load('vt', 'vt-old', -73)]]);
    const out = await loadFishingViewport(
      ['vt', 'nh'],
      async (source) =>
        source === 'vt'
          ? { type: 'FeatureCollection', features: [], counts: {}, degraded: true }
          : load('nh', 'nh-1', -71.5),
      lastGood,
    );
    assert.deepEqual(out.failed, ['vt']);
    assert.deepEqual(out.merged.features.map((f) => f.properties.name).sort(), ['nh-1', 'vt-old']);
    assert.ok(!out.good.has('vt') && out.good.has('nh'));
  });
});
