import assert from 'node:assert/strict';
import test from 'node:test';
import { dedupeMapPopupHits, type PopupHit } from './map-popup-hit-dedupe';

function hit(id: string, kind: string): PopupHit {
  return {
    layerId: 'layer-a',
    feature: {
      id,
      properties: { kind, name: `Name ${id}` },
      layer: { id: 'layer-a' },
    },
  };
}

test('dedupeMapPopupHits keeps order and drops duplicates', () => {
  const out = dedupeMapPopupHits([
    hit('1', 'parking'),
    hit('1', 'parking'),
    hit('2', 'trailhead'),
  ]);
  assert.equal(out.length, 2);
  assert.equal(out[0]!.feature.id, '1');
  assert.equal(out[1]!.feature.id, '2');
});

test('dedupeMapPopupHits merges visible and hit layers for the same feature', () => {
  const props = { kind: 'forecast', name: 'Stowe', href: '/forecast' };
  const out = dedupeMapPopupHits([
    {
      layerId: 'wm-point-hit',
      feature: { id: 'forecast:stowe', properties: props, layer: { id: 'wm-point-hit' } },
    },
    {
      layerId: 'wm-point',
      feature: { id: 'forecast:stowe', properties: props, layer: { id: 'wm-point' } },
    },
  ]);
  assert.equal(out.length, 1);
  assert.equal(out[0]!.layerId, 'wm-point-hit');
});

test('dedupeMapPopupHits keeps two different features without ids when names differ', () => {
  const out = dedupeMapPopupHits([
    {
      layerId: 'a-hit',
      feature: {
        properties: { kind: 'parking', name: 'Lot A' },
        layer: { id: 'a-hit' },
      },
    },
    {
      layerId: 'b-hit',
      feature: {
        properties: { kind: 'trailhead', name: 'Lot B' },
        layer: { id: 'b-hit' },
      },
    },
  ]);
  assert.equal(out.length, 2);
});

test('overlapping click stack yields one popup model list', () => {
  const models = dedupeMapPopupHits([hit('a', 'pin'), hit('b', 'pin')]).map((row) => ({
    title: String(row.feature.properties?.name ?? 'x'),
    kindLabel: String(row.feature.properties?.kind ?? 'x'),
    links: [] as { kind: 'page'; label: string; href: string }[],
  }));
  assert.equal(models.length, 2);
  assert.notEqual(models[0]!.title, models[1]!.title);
});